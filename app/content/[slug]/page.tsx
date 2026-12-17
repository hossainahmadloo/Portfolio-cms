import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getContentMedia } from "@/lib/content-media";
import { getPublishedSnapshotBySlug } from "@/lib/content-publications";
import ContentRenderer from "@/components/content-renderer";

export const revalidate = 60;

export default async function PublicContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  if (process.env.CMS_PUBLISHED_SNAPSHOT_READS === "true") {
    const publication = await getPublishedSnapshotBySlug(slug);
    if (!publication) notFound();

    return (
      <main className="public">
        <Link href="/" className="muted">← بازگشت</Link>
        <ContentRenderer
          content={publication.snapshot.content}
          sections={publication.snapshot.sections}
          media={publication.media}
        />
      </main>
    );
  }

  const supabase = await createClient();
  const { data: content } = await supabase
    .from("contents")
    .select("*")
    .eq("slug", slug)
    .eq("publication_status", "PUBLISHED")
    .is("deleted_at", null)
    .maybeSingle();

  if (!content) notFound();

  const { data: sections, error } = await supabase
    .from("content_sections")
    .select("*,content_blocks(*)")
    .eq("content_id", content.id)
    .eq("is_visible", true)
    .order("sort_order");

  if (error) throw new Error("Unable to load published content sections.");

  const media = await getContentMedia(content.id);
  return (
    <main className="public">
      <Link href="/" className="muted">← بازگشت</Link>
      <ContentRenderer content={content} sections={sections ?? []} media={media} />
    </main>
  );
}
