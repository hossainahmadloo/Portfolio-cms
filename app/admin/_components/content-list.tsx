import Link from "next/link";
import {createClient} from "@/lib/supabase/server";

const statusLabels:Record<string,string>={DRAFT:"پیش‌نویس",REVIEW:"در بررسی",SCHEDULED:"زمان‌بندی‌شده",PUBLISHED:"منتشرشده",ARCHIVED:"بایگانی"};
const typeLabels:Record<string,string>={CASE_STUDY:"کیس‌استادی",ARTICLE:"مقاله"};

export default async function ContentList({contentType}:{contentType:"CASE_STUDY"|"ARTICLE"}) {
 const s=await createClient();
 const {data}=await s.from("contents").select("id,title,slug,publication_status,updated_at,created_at").eq("content_type",contentType).is("deleted_at",null).order("updated_at",{ascending:false}).limit(100);
 const rows=data??[];
 const counts=(status:string)=>rows.filter(x=>x.publication_status===status).length;
 const base=contentType==="CASE_STUDY"?"/admin/case-studies":"/admin/articles";
 return <>
  <header className="topbar"><div><div className="eyebrow">مدیریت محتوا / {typeLabels[contentType]}</div><h1>{typeLabels[contentType]}‌ها</h1><p className="muted">مدیریت مستقل {typeLabels[contentType]}‌ها با الگوی بصری مشترک.</p></div><Link className="btn primary" href={base+"/new"}>＋ ایجاد {typeLabels[contentType]} جدید</Link></header>
  <section className="stats">{[["همه",rows.length],["پیش‌نویس",counts("DRAFT")],["منتشرشده",counts("PUBLISHED")],["زمان‌بندی‌شده",counts("SCHEDULED")]].map(([label,value])=><div className="panel stat" key={String(label)}><span>{label}</span><strong>{value}</strong></div>)}</section>
  <section className="panel"><div className="section-heading"><div><h2>فهرست {typeLabels[contentType]}‌ها</h2><p className="muted">این فهرست فقط محتوای همین مسیر را نمایش می‌دهد.</p></div><span className="pill">{rows.length} مورد</span></div>
  <div className="table-wrap"><table><thead><tr><th>عنوان</th><th>وضعیت</th><th>آخرین تغییر</th><th/></tr></thead><tbody>{rows.map(x=><tr key={x.id}><td><b>{x.title}</b><div className="muted">{x.slug}</div></td><td><span className={"pill "+(x.publication_status==="PUBLISHED"?"published":"")}>{statusLabels[x.publication_status]??x.publication_status}</span></td><td>{new Date(x.updated_at).toLocaleDateString("fa-IR")}</td><td><Link className="btn" href={base+"/"+x.id}>ویرایش</Link></td></tr>)}</tbody></table>{!rows.length&&<div className="empty">هنوز {typeLabels[contentType]}ی ثبت نشده است.</div>}</div></section>
 </>;
}
