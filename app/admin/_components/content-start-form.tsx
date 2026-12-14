"use client";
import {useState} from "react";
import {createDraftFromStart} from "../actions";
export default function ContentStartForm({contentType}:{contentType:"CASE_STUDY"|"ARTICLE"}) {
 const [title,setTitle]=useState("");
 const [description,setDescription]=useState("");
 const isArticle=contentType==="ARTICLE";
 return <>
  <header className="topbar"><div><div className="eyebrow">{isArticle?"مقاله":"کیس‌استادی"} / ایجاد</div><h1>شروع {isArticle?"مقاله":"کیس‌استادی"} جدید</h1><p className="muted">ابتدا فقط اطلاعات اصلی را ثبت کن. بقیه تنظیمات بعداً در دسترس‌اند.</p></div></header>
  <form action={createDraftFromStart} className="content-start-form">
   <input type="hidden" name="content_type" value={contentType}/>
   <section className="panel start-panel">
    <div className="field"><label htmlFor="start-title">عنوان</label><input id="start-title" name="title" value={title} onChange={e=>setTitle(e.target.value)} required maxLength={180} autoFocus placeholder={isArticle?"عنوان مقاله را بنویس":"عنوان کیس‌استادی را بنویس"}/><small>عنوان اصلی که در صفحه محتوا نمایش داده می‌شود.</small></div>
    <div className="field"><label htmlFor="start-description">توضیحات مختصر</label><textarea id="start-description" name="description" value={description} onChange={e=>setDescription(e.target.value)} required maxLength={600} rows={4} placeholder="در چند جمله بگو این محتوا درباره چیست و چه چیزی را پوشش می‌دهد."/><small>یک معرفی کوتاه برای کمک به شناسایی و معرفی محتوا؛ بعداً قابل ویرایش است.</small></div>
    <div className="start-footer"><span className="muted">در این مرحله تنظیمات اضافی لازم نیست.</span><button className="btn primary" disabled={!title.trim()||!description.trim()}>ساخت پیش‌نویس و ادامه <span aria-hidden="true">←</span></button></div>
   </section>
  </form>
 </>;
}
