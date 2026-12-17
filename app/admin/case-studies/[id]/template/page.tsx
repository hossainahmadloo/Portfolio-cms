import {notFound,redirect} from "next/navigation";
import Link from "next/link";
import {createClient} from "@/lib/supabase/server";
import {applyCaseStudyTemplate} from "../../../actions";
export default async function ChooseCaseStudyTemplate({params,searchParams}:{params:Promise<{id:string}>,searchParams:Promise<{error?:string}>}){
 const {id}=await params;const {error}=await searchParams;const s=await createClient();
 const {data:content}=await s.from("contents").select("id,title,content_type,template_version_id").eq("id",id).eq("content_type","CASE_STUDY").is("deleted_at",null).maybeSingle();
 if(!content)notFound();if(content.template_version_id)redirect("/admin/case-studies/"+id);
 const {data:templates}=await s.from("template_versions").select("id,version_number,templates!inner(name,description,template_type)").eq("is_active",true).in("templates.template_type",["PRODUCT_DESIGN","AI_PRODUCT_DESIGN","PRODUCT_STRATEGY"]);
 const descriptions:Record<string,string>={
  PRODUCT_DESIGN:"برای روایت مسئله، تحقیق کاربر، فرضیه‌ها، فرایند طراحی، تصمیم‌ها و نتایج.",
  AI_PRODUCT_DESIGN:"برای مستندسازی فرصت AI، قابلیت‌ها، مرزهای دانش، رفتار سیستم، تعامل انسان و AI و ارزیابی.",
  PRODUCT_STRATEGY:"برای شرح زمینه کسب‌وکار، مسئله استراتژیک، تحلیل بازار، فرصت‌ها، گزینه‌ها و نقشه راه."
 };
 return <><header className="topbar"><div><div className="eyebrow">کیس‌استادی / مرحله دوم</div><h1>انتخاب ساختار کیس‌استادی</h1><p className="muted">برای «{content.title}» یکی از تمپلیت‌ها را انتخاب کن. تمپلیت، سکشن‌های اولیه و ترتیب آن‌ها را می‌سازد.</p></div></header>
 {error&&<div className="notice error">انتخاب تمپلیت انجام نشد. دوباره تلاش کن.</div>}
 <form action={applyCaseStudyTemplate} className="template-choice-grid"><input type="hidden" name="content_id" value={id}/>
 {(templates??[]).map((v:any)=><label className="template-choice" key={v.id}><input type="radio" name="template_version_id" value={v.id} required/><span className="template-choice-body"><strong>{v.templates.name}</strong><span>{descriptions[v.templates.template_type]??v.templates.description}</span><small>نسخه {v.version_number}</small></span></label>)}
 <div className="template-choice-footer"><Link className="btn" href="/admin/case-studies">انصراف</Link><button className="btn primary">تأیید تمپلیت و ورود به ویرایشگر</button></div>
 </form></>;
}
