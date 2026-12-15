import { createClient } from "@/lib/supabase/server";
import type { RenderMedia } from "@/components/content-renderer";

export async function getContentMedia(contentId: string): Promise<RenderMedia[]> {
  const supabase = await createClient();
  const { data: links, error } = await supabase
    .from("content_media")
    .select("usage_type,media_assets(id,file_name,mime_type,alt_text,caption,storage_path)")
    .eq("content_id", contentId);

  if (error || !links) return [];

  return (await Promise.all(links.map(async (link: any) => {
    const asset = Array.isArray(link.media_assets) ? link.media_assets[0] : link.media_assets;
    if (!asset) return null;
    const { data } = await supabase.storage
      .from("portfolio-media")
      .createSignedUrl(asset.storage_path, 3600);
    return {
      id: asset.id,
      file_name: asset.file_name,
      mime_type: asset.mime_type,
      alt_text: asset.alt_text,
      caption: asset.caption,
      usage_type: link.usage_type,
      url: data?.signedUrl ?? null,
    } satisfies RenderMedia;
  }))).filter((item): item is RenderMedia => item !== null);
}
