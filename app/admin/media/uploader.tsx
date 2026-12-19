"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {createClient} from "@/lib/supabase/client";
import * as tus from "tus-js-client";

const MAX_BYTES=50*1024*1024;
const ALLOWED=["image/jpeg","image/png","image/webp","image/gif","video/mp4","video/webm","application/pdf"];

export default function MediaUploader(){
 const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");const [progress,setProgress]=useState(0);const router=useRouter();
 async function upload(form:FormData){
  const file=form.get("file");const alt=String(form.get("alt_text")||"");
  if(!(file instanceof File)||!file.size){setMessage("یک فایل انتخاب کن.");return;}
  if(file.size>MAX_BYTES){setMessage("حداکثر حجم هر فایل ۵۰ مگابایت است.");return;}
  if(!ALLOWED.includes(file.type)){setMessage("فرمت مجاز: JPG، PNG، WebP، GIF، MP4، WebM و PDF.");return;}
  setBusy(true);setMessage("");
  try{
   const supabase=createClient();const {data:{user}}=await supabase.auth.getUser();const {data:{session}}=await supabase.auth.getSession();
   if(!user||!session)throw new Error("نشست ورود معتبر نیست.");
   const fingerprintKey="portfolio-upload:"+user.id+":"+file.name+":"+file.size+":"+file.lastModified;const path=window.localStorage.getItem(fingerprintKey)??(user.id+"/"+crypto.randomUUID()+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"-"));window.localStorage.setItem(fingerprintKey,path);
   await new Promise<void>((resolve,reject)=>{
    const task=new tus.Upload(file,{endpoint:"https://cmqgbrzhgizpamzudyxr.storage.supabase.co/storage/v1/upload/resumable",retryDelays:[0,3000,5000,10000,20000],headers:{authorization:"Bearer "+session.access_token,apikey:process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY??""},metadata:{bucketName:"portfolio-media-preview",objectName:path,contentType:file.type,cacheControl:"3600"},chunkSize:6*1024*1024,uploadDataDuringCreation:true,removeFingerprintOnSuccess:true,onError:reject,onProgress:(sent,total)=>setProgress(Math.round(sent/total*100)),onSuccess:()=>{window.localStorage.removeItem(fingerprintKey);resolve()}});
    task.findPreviousUploads().then(previous=>{if(previous.length)task.resumeFromPreviousUpload(previous[0]);task.start();}).catch(reject);
   });
   const {error}=await supabase.from("media_assets").insert({bucket_id:"portfolio-media-preview",storage_path:path,file_name:file.name,mime_type:file.type,file_size:file.size,alt_text:alt,uploaded_by:user.id,metadata:{source:"media-library"}});
   if(error)throw error;
   setMessage("فایل با موفقیت بارگذاری شد.");router.refresh();
  }catch(error){setMessage(error instanceof Error?error.message:"بارگذاری فایل ناموفق بود.");}
  finally{setBusy(false);setProgress(0);}
 }
 return <form action={upload} style={{display:"grid",gridTemplateColumns:"minmax(180px,1fr) minmax(150px,1fr) auto",gap:10,alignItems:"end",marginBottom:20}}>
  <div className="field"><label>انتخاب فایل (تصویر، ویدئو یا PDF؛ حداکثر ۵۰ مگابایت)</label><input name="file" type="file" accept=".jpg,.jpeg,.png,.webp,.gif,.mp4,.webm,.pdf" required disabled={busy}/></div>
  <div className="field"><label>متن جایگزین تصویر</label><input name="alt_text" placeholder="توضیح دسترس‌پذیر تصویر"/></div>
  <button className="btn primary" disabled={busy}>{busy?"در حال بارگذاری…":"بارگذاری فایل"}</button>
  {busy&&<div style={{gridColumn:"1/-1",height:6,background:"#e8eaf0",borderRadius:8,overflow:"hidden"}}><span style={{display:"block",height:"100%",width:progress+"%",background:"var(--accent)"}}/></div>}
  {message&&<p className="muted" role="status" style={{gridColumn:"1/-1"}}>{message}</p>}
 </form>;
}
