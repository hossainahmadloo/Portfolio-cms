import { createClient } from "@/lib/supabase/server";
import type { RenderMedia } from "@/components/content-renderer";

export async function getContentMedia(contentId: string): Promise<RenderMedia[]> {
  const supabase = await createClient();
  const { data: links, error } = await supabase
    .from("content_media")
    .select("usage_type,media_assets(id,file_name,mime_type,alt_text,caption,storage_path)")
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
      .from("portfolio-media")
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
  return result;
}
