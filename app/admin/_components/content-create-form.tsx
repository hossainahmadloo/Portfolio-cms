import Link from "next/link";
import {createClient} from "@/lib/supabase/server";
import {saveContent} from "../actions";

export default async function ContentCreateForm({contentType}:{contentType:"CASE_STUDY"|"ARTICLE"}) {
 const s=await createClient();
 let query=s.from("template_versions").select("id,version_number,templates!inner(name,template_type)").eq("is_active",true);
 query=contentType==="ARTICLE"?query.eq("templates.template_type","ARTICLE"):query.in("templates.template_type",["PRODUCT_DESIGN","AI_PRODUCT_DESIGN","PRODUCT_STRATEGY"]);
 const {data:templates}=await query;
 const isArticle=contentType==="ARTICLE";
 const base=isArticle?"/admin/articles":"/admin/case-studies";
 return <>
  <header className="topbar"><div><div className="eyebrow">{isArticle?"مقاله":"کیس‌استادی"} / ایجاد</div><h1>ایجاد {isArticle?"مقاله":"کیس‌استادی"} جدید</h1><p className="muted">{isArticle?"شروع نوشتن یک مقاله مستقل":"انتخاب تمپلیت و ساختار اولیه روایت پروژه"}</p></div><Link className="btn" href={base}>بازگشت به فهرست</Link></header>
  <form action={saveContent}><input type="hidden" name="content_type" value={contentType}/><input type="hidden" name="publication_status" value="DRAFT"/>
   <div className="grid-editor"><section className="panel editor-panel"><div className="field"><label>عنوان</label><input name="title" required maxLength={180} placeholder={isArticle?"عنوان مقاله":"عنوان کیس‌استادی"}/></div><div className="field"><label>نام داخلی</label><input name="internal_name" required maxLength={180} placeholder="نام برای مدیریت داخلی"/></div><div className="field"><label>Slug</label><input name="slug" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" placeholder="english-lowercase-slug" dir="ltr"/></div><div className="field"><label>خلاصه</label><textarea name="excerpt" placeholder="خلاصه‌ای که در فهرست و پیش‌نمایش استفاده می‌شود."/></div>{isArticle&&<div className="field"><label>توضیحات</label><textarea name="description" placeholder="توضیح کوتاه یا مقدمه مقاله"/></div>}</section>
   <aside className="panel settings-panel"><div className="settings-title">تنظیمات انتشار</div><div className="field"><label>نوع محتوا</label><input value={isArticle?"مقاله":"کیس‌استادی"} disabled/></div><div className="field"><label>{isArticle?"الگوی مقاله":"تمپلیت کیس‌استادی"}</label><select name="template_version_id" defaultValue=""><option value="">بدون تمپلیت</option>{(templates??[]).map((t:any)=><option key={t.id} value={t.id}>{t.templates?.name} · نسخه {t.version_number}</option>)}</select></div><div className="settings-note">{isArticle?"ساختار مقاله با بلوک‌های محتوایی مدیریت می‌شود.":"سکشن‌های تمپلیت پس از ایجاد قابل ویرایش، افزودن و حذف خواهند بود."}</div><button className="btn primary block-btn">ایجاد پیش‌نویس</button></aside></div>
  </form>
 </>;
}
