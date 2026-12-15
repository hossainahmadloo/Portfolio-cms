import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const revalidate = 60;

type PublicCard = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  subtitle: string | null;
  published_at: string | null;
};

async function getPublishedContent(contentType: "ARTICLE" | "CASE_STUDY", limit: number) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contents")
    .select("id,title,slug,excerpt,subtitle,published_at")
    .eq("content_type", contentType)
    .eq("publication_status", "PUBLISHED")
    .is("deleted_at", null)
    .order("published_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error(`Failed to load ${contentType} content:`, error);
    return [] as PublicCard[];
  }
  return (data ?? []) as PublicCard[];
}

function ContentCard({ item, kind }: { item: PublicCard; kind: "article" | "case-study" }) {
  return (
    <article className={`home-content-card ${kind}-card`}>
      <div className="home-card-type">{kind === "article" ? "مقاله" : "مطالعه موردی"}</div>
      <h3><Link href={`/content/${item.slug}`}>{item.title}</Link></h3>
      {(item.excerpt || item.subtitle) && <p>{item.excerpt || item.subtitle}</p>}
      <Link className="home-card-link" href={`/content/${item.slug}`}>
        {kind === "article" ? "خواندن مقاله" : "مشاهده کیس‌استادی"} <span aria-hidden="true">←</span>
      </Link>
    </article>
  );
}

export default async function Home() {
  const [articles, caseStudies] = await Promise.all([
    getPublishedContent("ARTICLE", 6),
    getPublishedContent("CASE_STUDY", 6),
  ]);

  return (
    <main className="public home-page">
      <header className="home-intro">
        <p className="eyebrow">PORTFOLIO / CONTENT</p>
        <h1>پورتفولیو و نوشته‌ها</h1>
        <p className="muted">مطالعات موردی و نوشته‌های تخصصی درباره طراحی محصول، تجربه کاربری و هوش مصنوعی.</p>
      </header>

      <section className="home-content-section" aria-labelledby="case-studies-heading">
        <div className="home-section-heading">
          <div>
            <p className="eyebrow">SELECTED WORK</p>
            <h2 id="case-studies-heading">مطالعات موردی</h2>
            <p className="muted">فرایند حل مسئله، تصمیم‌های طراحی و نتایج پروژه‌ها</p>
          </div>
          {caseStudies.length > 3 && <span className="home-section-count">{caseStudies.length} پروژه</span>}
        </div>
        {caseStudies.length ? (
          <div className="home-content-grid case-study-grid">
            {caseStudies.map((item) => <ContentCard key={item.id} item={item} kind="case-study" />)}
          </div>
        ) : (
          <p className="home-empty">هنوز کیس‌استادی منتشرشده‌ای وجود ندارد.</p>
        )}
      </section>

      <section className="home-content-section" aria-labelledby="articles-heading">
        <div className="home-section-heading">
          <div>
            <p className="eyebrow">WRITING & INSIGHTS</p>
            <h2 id="articles-heading">مقاله‌ها</h2>
            <p className="muted">یادداشت‌ها و دیدگاه‌ها درباره طراحی محصول و فناوری</p>
          </div>
          {articles.length > 0 && <span className="home-section-count">{articles.length} مقاله</span>}
        </div>
        {articles.length ? (
          <div className="home-content-grid article-grid">
            {articles.map((item) => <ContentCard key={item.id} item={item} kind="article" />)}
          </div>
        ) : (
          <p className="home-empty">هنوز مقاله منتشرشده‌ای وجود ندارد.</p>
        )}
      </section>
    </main>
  );
}
