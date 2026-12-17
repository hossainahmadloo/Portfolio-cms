import { createClient } from "@/lib/supabase/server";
import type { RenderMedia } from "@/components/content-renderer";

type SnapshotMediaObject = {
  bucket_id: string;
  storage_path: string;
  media_asset_id: string;
};

type SnapshotMedia = Omit<RenderMedia, "url"> & {
  asset_id: string | null;
  bucket_id: string | null;
  storage_path: string | null;
};

export type PublishedSnapshot = {
  schema_version: number;
  content: {
    id: string;
    content_type: string;
    title: string;
    slug: string;
    subtitle: string | null;
    description: string | null;
    excerpt: string | null;
    seo_title: string | null;
    seo_description: string | null;
    published_at: string | null;
    template_version_id: string | null;
  };
  sections: Array<{
    id: string;
    title: string | null;
    section_type: string;
    content_data: Record<string, unknown> | null;
    sort_order: number;
    is_visible: boolean;
    is_required: boolean;
    source_definition_id: string | null;
    content_blocks: Array<{
      id: string;
      block_type: string;
      block_data: Record<string, unknown> | null;
      sort_order: number;
    }>;
  }>;
  media: SnapshotMedia[];
  media_objects: SnapshotMediaObject[];
  taxonomies: unknown[];
  relations: unknown[];
};

async function signSnapshotMedia(snapshot: PublishedSnapshot): Promise<RenderMedia[]> {
  const supabase = await createClient();
  const signedUrls = new Map<string, string>();

  await Promise.all(
    snapshot.media_objects.map(async (object) => {
      const { data, error } = await supabase.storage
        .from(object.bucket_id)
        .createSignedUrl(object.storage_path, 3600);

      if (error || !data?.signedUrl) {
        console.error("Unable to sign published media object:", object.media_asset_id, error);
        throw new Error("Unable to load media referenced by the published snapshot.");
      }

      signedUrls.set(object.media_asset_id, data.signedUrl);
    }),
  );

  return snapshot.media.map((item) => ({
    id: item.id,
    file_name: item.file_name,
    mime_type: item.mime_type,
    alt_text: item.alt_text,
    caption: item.caption,
    usage_type: item.usage_type,
    section_id: item.section_id,
    media_role: item.media_role,
    source_url: item.source_url,
    description: item.description,
    sort_order: item.sort_order,
    url: item.asset_id ? signedUrls.get(item.asset_id) ?? null : null,
  }));
}

export async function getPublishedSnapshotBySlug(
  slug: string,
): Promise<{ snapshot: PublishedSnapshot; media: RenderMedia[] } | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("content_publications")
    .select("snapshot,published_at")
    .eq("is_public", true)
    .filter("snapshot->content->>slug", "eq", slug)
    .maybeSingle();

  if (error) {
    console.error("Failed to load published snapshot:", error);
    throw new Error("Unable to load the published content snapshot.");
  }
  if (!data?.snapshot) return null;

  const snapshot = data.snapshot as PublishedSnapshot;
  snapshot.content.published_at = data.published_at;
  const media = await signSnapshotMedia(snapshot);
  return { snapshot, media };
}

export async function getPublishedContentCards(
  contentType: "ARTICLE" | "CASE_STUDY",
  limit: number,
) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("content_publications")
    .select("snapshot,published_at")
    .eq("is_public", true)
    .filter("snapshot->content->>content_type", "eq", contentType)
    .order("published_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error(`Failed to load published ${contentType} snapshots:`, error);
    throw new Error("Unable to load published content cards.");
  }

  return Promise.all(
    (data ?? []).map(async (row) => {
      const snapshot = row.snapshot as PublishedSnapshot;
      const media = await signSnapshotMedia(snapshot);
      const cover = media.find((item) => item.usage_type === "COVER" && item.url);

      return {
        id: snapshot.content.id,
        title: snapshot.content.title,
        slug: snapshot.content.slug,
        excerpt: snapshot.content.excerpt,
        subtitle: snapshot.content.subtitle,
        published_at: row.published_at,
        coverUrl: cover?.url ?? null,
        coverAlt: cover?.alt_text ?? null,
      };
    }),
  );
}
