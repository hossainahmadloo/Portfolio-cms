import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getPublishedContentCards } from "@/lib/content-publications";

export const revalidate = 60;

type PublicCard = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  subtitle: string | null;
  published_at: string | null;
  coverUrl?: string | null;
  coverAlt?: string | null;
};

async function getPublishedContent(contentType: "ARTICLE" | "CASE_STUDY", limit: number) {
  if (process.env.CMS_PUBLISHED_SNAPSHOT_READS === "true") {
    return getPublishedContentCards(contentType, limit);
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contents")
    .select("id,title,slug,excerpt,subtitle,published_at,content_media(usage_type,media_assets(bucket_id,storage_path,mime_type,alt_text))")
    .eq("content_type", contentType)
    .eq("publication_status", "PUBLISHED")
    .is("deleted_at", null)
    .order("published_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error(`Failed to load ${contentType} content:`, error);
    return [] as PublicCard[];
  }
  const cards: PublicCard[] = [];
  for (const row of data ?? []) {
    const coverLink = (row as any).content_media?.find((link: any) => link.usage_type === "COVER");
    const asset = Array.isArray(coverLink?.media_assets) ? coverLink.media_assets[0] : coverLink?.media_assets;
    let coverUrl: string | null = null;
    const coverAlt: string | null = asset?.alt_text ?? null;
    if (asset?.storage_path && asset?.bucket_id) {
      const { data: signed } = await supabase.storage.from(asset.bucket_id).createSignedUrl(asset.storage_path, 3600);
      coverUrl = signed?.signedUrl ?? null;
    }
    cards.push({ ...(row as any), coverUrl, coverAlt });
  }
  return cards;
}

function ContentCard({ item, kind, index = 0 }: { item: PublicCard; kind: "article" | "case-study"; index?: number }) {
  const date = item.published_at
    ? new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "long", day: "numeric" }).format(new Date(item.published_at))
    : null;

  return (
    <article className={`home-content-card ${kind}-card ${kind === "article" && index === 0 ? "is-featured" : ""}`}>
      {item.coverUrl && <Link className="home-card-cover" href={`/content/${item.slug}`} aria-label={`مشاهده ${item.title}`}><img src={item.coverUrl} alt={item.coverAlt || item.title} loading="lazy" /></Link>}
      <div className="home-card-topline">
        <span className="home-card-type">{kind === "article" ? "یادداشت" : "مطالعه موردی"}</span>
        <span className="home-card-index">{String(index + 1).padStart(2, "0")}</span>
      </div>
      <h3><Link href={`/content/${item.slug}`}>{item.title}</Link></h3>
      {(item.excerpt || item.subtitle) && <p>{item.excerpt || item.subtitle}</p>}
      <div className="home-card-bottom">
        {date && <time dateTime={item.published_at ?? undefined}>{date}</time>}
        <Link className="home-card-link" href={`/content/${item.slug}`}>
          {kind === "article" ? "ادامه خواندن" : "مطالعه پروژه"} <span aria-hidden="true">↗</span>
        </Link>
      </div>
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
        <div className="home-intro-copy">
          <p className="eyebrow">PORTFOLIO / FIELD NOTES</p>
          <h1>فکر کردن، طراحی کردن،<br /><span>و ساختن محصول.</span></h1>
          <p>اینجا درباره مسئله‌هایی می‌نویسم که در طراحی محصول با آن‌ها روبه‌رو می‌شوم؛ از تجربه کاربری و تصمیم‌گیری تا تعامل انسان و هوش مصنوعی.</p>
          <a className="home-intro-link" href="#writing">رفتن به نوشته‌ها <span aria-hidden="true">↓</span></a>
        </div>
        <div className="home-intro-aside" aria-hidden="true">
          <span className="intro-aside-label">DESIGN NOTES</span>
          <span className="intro-aside-mark">H.</span>
          <span className="intro-aside-caption">USER × BUSINESS × TECHNOLOGY</span>
        </div>
      </header>

      <section className="home-content-section" aria-labelledby="case-studies-heading">
        <div className="home-section-heading">
          <div>
            <p className="eyebrow">01 / SELECTED WORK</p>
            <h2 id="case-studies-heading">مطالعات موردی</h2>
            <p className="muted">از تعریف مسئله تا تصمیم‌های طراحی و نتیجه</p>
          </div>
          <span className="home-section-side-note">CASE STUDIES</span>
        </div>
        {caseStudies.length ? (
          <div className="home-content-grid case-study-grid">
            {caseStudies.slice(0, 6).map((item, index) => <ContentCard key={item.id} item={item} kind="case-study" index={index} />)}
          </div>
        ) : (
          <p className="home-empty">هنوز کیس‌استادی منتشرشده‌ای وجود ندارد.</p>
        )}
      </section>

      <section className="home-content-section articles-section" id="writing" aria-labelledby="articles-heading">
        <div className="home-section-heading">
          <div>
            <p className="eyebrow">02 / WRITING & INSIGHTS</p>
            <h2 id="articles-heading">یادداشت‌ها و مقاله‌ها</h2>
            <p className="muted">ایده‌ها، تجربه‌ها و پرسش‌هایی درباره طراحی محصول</p>
          </div>
          <span className="home-section-side-note">THOUGHTS IN PROGRESS</span>
        </div>
        {articles.length ? (
          <div className="home-content-grid article-grid">
            {articles.map((item, index) => <ContentCard key={item.id} item={item} kind="article" index={index} />)}
          </div>
        ) : (
          <p className="home-empty">مقاله‌ای برای نمایش منتشر نشده است. نوشته‌های منتشرشده از CMS در این بخش قرار می‌گیرند.</p>
        )}
      </section>

      <footer className="home-footer">
        <span>PRODUCT DESIGN · AI · SYSTEMS THINKING</span>
        <span>© {new Date().getFullYear()} — PORTFOLIO</span>
      </footer>
    </main>
  );
}
