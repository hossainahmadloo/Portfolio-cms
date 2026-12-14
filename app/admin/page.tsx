import Link from "next/link";
import {createClient} from "@/lib/supabase/server";

export default async function Dashboard(){
 const s=await createClient();
 const {data}=await s.from("contents").select("id,title,content_type,publication_status,updated_at").in("content_type",["CASE_STUDY","ARTICLE"]).is("deleted_at",null).order("updated_at",{ascending:false}).limit(100);
 const rows=data??[];
 const studies=rows.filter(x=>x.content_type==="CASE_STUDY");
 const articles=rows.filter(x=>x.content_type==="ARTICLE");
 const published=rows.filter(x=>x.publication_status==="PUBLISHED").length;
 const drafts=rows.filter(x=>x.publication_status==="DRAFT").length;
 const scheduled=rows.filter(x=>x.publication_status==="SCHEDULED").length;
 return <>
  <header className="topbar"><div><div className="eyebrow">مدیریت محتوا</div><h1>داشبورد</h1><p className="muted">از اینجا وارد مسیر مستقل هر نوع محتوا شو.</p></div></header>
  <section className="stats">{[["محتوای منتشرشده",published],["پیش‌نویس‌ها",drafts],["زمان‌بندی‌شده",scheduled],["کل محتوا",rows.length]].map(([label,value])=><div className="panel stat" key={String(label)}><span>{label}</span><strong>{value}</strong></div>)}</section>
  <section className="content-path-grid">
   <article className="path-card"><div className="path-card-top"><span className="path-icon">CS</span><span className="pill">مسیر اول</span></div><div><div className="eyebrow">PROJECT STORY</div><h2>Case Study</h2><p>روایت عمیق مسئله، شواهد، تصمیم‌ها، فرایند طراحی و نتایج پروژه.</p></div><div className="path-meta"><span>{studies.length} کیس‌استادی</span><span>{studies.filter(x=>x.publication_status==="DRAFT").length} پیش‌نویس</span><span>{studies.filter(x=>x.publication_status==="PUBLISHED").length} منتشرشده</span></div><div className="path-actions"><Link className="btn primary" href="/admin/case-studies">ورود به کیس‌استادی‌ها</Link><Link className="text-link" href="/admin/case-studies/new">＋ ایجاد کیس‌استادی</Link></div></article>
   <article className="path-card"><div className="path-card-top"><span className="path-icon article-icon">AR</span><span className="pill">مسیر دوم</span></div><div><div className="eyebrow">WRITING & INSIGHTS</div><h2>Article</h2><p>نوشتن و انتشار مقاله با ساختار مستقل و بلوک‌های محتوایی.</p></div><div className="path-meta"><span>{articles.length} مقاله</span><span>{articles.filter(x=>x.publication_status==="DRAFT").length} پیش‌نویس</span><span>{articles.filter(x=>x.publication_status==="PUBLISHED").length} منتشرشده</span></div><div className="path-actions"><Link className="btn primary" href="/admin/articles">ورود به مقاله‌ها</Link><Link className="text-link" href="/admin/articles/new">＋ نوشتن مقاله</Link></div></article>
  </section>
  <section className="panel recent-panel"><div className="section-heading"><div><h2>آخرین تغییرات</h2><p className="muted">فقط Case Study و Article در این نمای اصلی نمایش داده می‌شوند.</p></div></div>{rows.slice(0,6).map(x=><div className="recent-row" key={x.id}><div><b>{x.title}</b><div className="muted">{x.content_type==="CASE_STUDY"?"کیس‌استادی":"مقاله"}</div></div><span className="muted">{new Date(x.updated_at).toLocaleDateString("fa-IR")}</span><Link className="btn" href={x.content_type==="CASE_STUDY"?"/admin/case-studies/"+x.id:"/admin/articles/"+x.id}>ویرایش</Link></div>)}{!rows.length&&<div className="empty">هنوز محتوایی ایجاد نشده است.</div>}</section>
 </>;
}
