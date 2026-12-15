"use client";
import {useEffect,useState} from "react";
export default function AdminFeedback(){
 const [toast,setToast]=useState<{kind:"success"|"error";text:string}|null>(null);
 useEffect(()=>{
  const params=new URLSearchParams(window.location.search);
  const published=params.get("published");
  const saved=params.get("saved");
  const msg=params.get("toast");
  const error=params.get("error");
  if(published)setToast({kind:"success",text:"محتوا منتشر شد؛ در حال مشاهده نسخه عمومی هستی."});
  else if(saved||msg)setToast({kind:"success",text:msg==="media-added"?"رسانه به سکشن اضافه شد.":msg==="media-removed"?"رسانه حذف شد.":msg==="media-updated"?"مشخصات رسانه ذخیره شد.":"تغییرات با موفقیت ذخیره شد."});
  else if(error)setToast({kind:"error",text:"عملیات انجام نشد. اطلاعات و دسترسی‌ها را بررسی کن."});
  if(published||saved||msg||error){params.delete("published");params.delete("saved");params.delete("toast");params.delete("error");const query=params.toString();window.history.replaceState({}, "", window.location.pathname+(query?"?"+query:""));}
  const submit=(event:Event)=>{
   const form=event.target as HTMLFormElement;if(!(form instanceof HTMLFormElement))return;
   const button=(event as SubmitEvent).submitter as HTMLButtonElement|null;
   if(!button||(!button.classList.contains("primary")&&button.type!=="submit"))return;
   if(button.dataset.busy==="1"){event.preventDefault();return;}
   button.dataset.busy="1";button.disabled=true;button.setAttribute("aria-busy","true");
   const original=button.dataset.originalLabel||button.textContent||"در حال انجام";
   button.dataset.originalLabel=original;button.innerHTML='<span class="button-spinner" aria-hidden="true"></span> در حال انجام…';
  };
  const customToast=(event:Event)=>{const detail=(event as CustomEvent<{kind?:"success"|"error";text:string}>).detail;if(detail?.text)setToast({kind:detail.kind==="error"?"error":"success",text:detail.text});};
  const click=(event:MouseEvent)=>{
   const target=event.target as HTMLElement|null;const link=target?.closest("a.btn") as HTMLAnchorElement|null;
   if(!link||link.target==="_blank"||event.ctrlKey||event.metaKey||event.shiftKey)return;
   if(link.dataset.busy==="1"){event.preventDefault();return;}
   link.dataset.busy="1";link.setAttribute("aria-busy","true");link.innerHTML='<span class="button-spinner" aria-hidden="true"></span> در حال انتقال…';
  };
  document.addEventListener("submit",submit,true);document.addEventListener("click",click,true);window.addEventListener("admin-toast",customToast);
  return()=>{document.removeEventListener("submit",submit,true);document.removeEventListener("click",click,true);window.removeEventListener("admin-toast",customToast)};
 },[]);
 useEffect(()=>{if(!toast)return;const timer=window.setTimeout(()=>setToast(null),4200);return()=>window.clearTimeout(timer)},[toast]);
 return toast?<div className={"admin-toast "+toast.kind} role="status" aria-live="polite"><span>{toast.kind==="success"?"✓":"!"}</span>{toast.text}<button type="button" aria-label="بستن پیام" onClick={()=>setToast(null)}>×</button></div>:null;
}