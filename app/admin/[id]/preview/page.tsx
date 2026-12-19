import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getContentMedia } from "@/lib/content-media";
import ContentRenderer from "@/components/content-renderer";

export default async function AdminPreview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: content } = await supabase
    .from("contents")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (!content) notFound();

  const { data: sections, error } = await supabase
    .from("content_sections")
    .select("*,content_blocks(*)")
    .eq("content_id", id)
    .eq("is_visible", true)
    .order("sort_order");

  if (error) throw new Error("Unable to load preview sections.");

  const media = await getContentMedia(id);
  return (
    <main className="public">
      <div className="topbar">
        <span className="pill">پیش‌نمایش خصوصی · {content.publication_status}</span>
        <Link className="btn" href={"/admin/" + id}>بازگشت به ویرایش</Link>
      </div>
      <ContentRenderer content={content} sections={sections ?? []} media={media} />
    </main>
  );
}
