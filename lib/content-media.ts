import { createClient } from "@/lib/supabase/server";
import type { RenderMedia } from "@/components/content-renderer";

export async function getContentMedia(contentId: string): Promise<RenderMedia[]> {
  const supabase = await createClient();
  const { data: links, error } = await supabase
    .from("content_media")
    .select("usage_type,media_assets(id,file_name,mime_type,alt_text,caption,storage_path,bucket_id)")
    .eq("content_id", contentId);

  if (error) {
    console.error("Failed to load content media references:", error);
    throw new Error("Unable to load media references for this content.");
  }
  if (!links) return [];

  const result: RenderMedia[] = [];
  for (const link of links as any[]) {
    const asset = Array.isArray(link.media_assets) ? link.media_assets[0] : link.media_assets;
    if (!asset) continue;

    const { data, error: signedUrlError } = await supabase.storage
      .from(asset.bucket_id ?? "portfolio-media")
      .createSignedUrl(asset.storage_path, 3600);

    if (signedUrlError || !data?.signedUrl) {
      console.error("Failed to create a signed URL for media asset:", asset.id, signedUrlError);
      throw new Error("Unable to create a secure media URL.");
    }

    result.push({
      id: asset.id,
      file_name: asset.file_name,
      mime_type: asset.mime_type,
      alt_text: asset.alt_text,
      caption: asset.caption,
      usage_type: link.usage_type,
      url: data.signedUrl,
    });
  }
  
  const { data: sectionLinks, error: sectionError } = await supabase
    .from("content_section_media")
    .select("id,section_id,media_id,media_role,sort_order,caption,description,alt_text,source_url,media_assets(id,file_name,mime_type,alt_text,caption,storage_path,bucket_id)")
    .in("section_id", (await supabase.from("content_sections").select("id").eq("content_id", contentId)).data?.map((x:any)=>x.id) ?? [])
    .order("sort_order");
  if (sectionError) {
    console.error("Failed to load section media:", sectionError);
    throw new Error("Unable to load section media.");
  }
  for (const link of (sectionLinks ?? []) as any[]) {
    const asset = Array.isArray(link.media_assets) ? link.media_assets[0] : link.media_assets;
    let url: string | null = null;
    if (asset?.storage_path) {
      const { data, error: signedError } = await supabase.storage.from(asset.bucket_id ?? "portfolio-media").createSignedUrl(asset.storage_path, 3600);
      if (signedError || !data?.signedUrl) throw new Error("Unable to sign section media URL.");
      url = data.signedUrl;
    }
    result.push({
      id: link.id,
      section_id: link.section_id,
      media_role: link.media_role,
      source_url: link.source_url,
      description: link.description,
      sort_order: link.sort_order,
      file_name: asset?.file_name ?? "ویدئو",
      mime_type: asset?.mime_type ?? "video/link",
      alt_text: link.alt_text ?? asset?.alt_text ?? null,
      caption: link.caption ?? asset?.caption ?? null,
      url,
    } as any);
  }
  return result;
}
