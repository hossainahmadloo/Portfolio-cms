"use client";

import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import * as tus from "tus-js-client";

const MAX_BYTES = 50 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "video/mp4", "video/webm", "application/pdf"]);

type Props = { contentId: string; sectionId?: string; usage?: "COVER" };

export default function ContextualMediaUploader({ contentId, sectionId, usage }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [kind, setKind] = useState<"image" | "video" | "file">("image");
  const [altText, setAltText] = useState("");
  const [caption, setCaption] = useState("");

  async function uploadFiles(files: FileList | null) {
    if (!files?.length) return;
    const selected = Array.from(files);
    if (selected.some((file) => file.size > MAX_BYTES)) {
      setMessage("حجم هر فایل باید حداکثر ۵۰ مگابایت باشد.");
      return;
    }
    if (selected.some((file) => !ALLOWED.has(file.type))) {
      setMessage("فرمت مجاز: JPG، PNG، WebP، GIF، MP4، WebM و PDF.");
      return;
    }
    if (usage === "COVER" && selected.some((file) => !file.type.startsWith("image/"))) {
      setMessage("کاور فقط می‌تواند تصویر باشد.");
      return;
    }
    if (sectionId && kind === "image" && selected.some((file) => !file.type.startsWith("image/"))) {
      setMessage("در حالت تصویر فقط فایل تصویری انتخاب کن.");
      return;
    }
    if (sectionId && kind === "video" && selected.some((file) => !file.type.startsWith("video/"))) {
      setMessage("در حالت ویدئو فقط MP4 یا WebM انتخاب کن.");
      return;
    }
    if (sectionId && kind === "file" && selected.some((file) => file.type !== "application/pdf")) {
      setMessage("در حالت پیوست فقط PDF انتخاب کن.");
      return;
    }

    setBusy(true);
    setMessage("");
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const { data: { session } } = await supabase.auth.getSession();
    if (!user || !session) {
      setMessage("نشست ورود معتبر نیست؛ دوباره وارد شو.");
      setBusy(false);
      return;
    }

    try {
      let nextSortOrder = 1;
      if (sectionId) {
        const { data: lastMedia } = await supabase.from("content_section_media").select("sort_order").eq("section_id", sectionId).order("sort_order", { ascending: false }).limit(1).maybeSingle();
        nextSortOrder = (lastMedia?.sort_order ?? 0) + 1;
      }
      for (let index = 0; index < selected.length; index++) {
        const file = selected[index];
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
        const fingerprintKey = "portfolio-upload:" + user.id + ":" + file.name + ":" + file.size + ":" + file.lastModified;
        const existingObjectName = window.localStorage.getItem(fingerprintKey);
        const objectName = existingObjectName || (user.id + "/" + crypto.randomUUID() + "-" + safeName);
        if (!existingObjectName) window.localStorage.setItem(fingerprintKey, objectName);
        await new Promise<void>((resolve, reject) => {
          const upload = new tus.Upload(file, {
            endpoint: "https://cmqgbrzhgizpamzudyxr.storage.supabase.co/storage/v1/upload/resumable",
            retryDelays: [0, 3000, 5000, 10000, 20000],
            headers: { authorization: "Bearer " + session.access_token, apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "" },
            metadata: { bucketName: "portfolio-media-preview", objectName, contentType: file.type, cacheControl: "3600" },
            chunkSize: 6 * 1024 * 1024,
            uploadDataDuringCreation: true,
            removeFingerprintOnSuccess: true,
            onError: reject,
            onProgress: (uploaded, total) => setProgress(Math.round((index + uploaded / total) / selected.length * 100)),
            onSuccess: () => { window.localStorage.removeItem(fingerprintKey); resolve(); },
          });
          upload.findPreviousUploads().then((previous) => {
            if (previous.length) upload.resumeFromPreviousUpload(previous[0]);
            upload.start();
          }).catch(reject);
        });

        const { data: asset, error: assetError } = await supabase.from("media_assets").insert({
          bucket_id: "portfolio-media-preview",
          storage_path: objectName,
          file_name: file.name,
          mime_type: file.type,
          file_size: file.size,
          alt_text: altText.trim(),
          caption: caption.trim() || null,
          uploaded_by: user.id,
          metadata: { source: "contextual-editor" },
        }).select("id").single();
        if (assetError || !asset) throw assetError ?? new Error("ثبت مشخصات فایل انجام نشد.");

        if (usage === "COVER") {
          const { error: clearError } = await supabase.from("content_media").delete().eq("content_id", contentId).eq("usage_type", "COVER");
          if (clearError) throw clearError;
          const { error } = await supabase.from("content_media").insert({ content_id: contentId, media_id: asset.id, usage_type: "COVER" });
          if (error) throw error;
        } else if (sectionId) {
          const role = file.type.startsWith("image/") ? (selected.length > 1 ? "GALLERY_IMAGE" : "SINGLE_IMAGE")
            : "ATTACHMENT";
          const { error } = await supabase.from("content_section_media").insert({
            section_id: sectionId,
            media_id: asset.id,
            media_role: role,
            sort_order: nextSortOrder + index,
            caption: caption.trim() || null,
            alt_text: altText.trim(),
          });
          if (error) throw error;
          if (selected.length > 1 && file.type.startsWith("image/")) {
            const { data: section } = await supabase.from("content_sections").select("content_data").eq("id", sectionId).single();
            await supabase.from("content_sections").update({
              content_data: { ...(section?.content_data ?? {}), gallery_layout: "SLIDESHOW" },
            }).eq("id", sectionId);
          }
        }
      }
      setMessage(usage === "COVER" ? "تصویر کاور ذخیره شد." : "رسانه در همین سکشن ذخیره شد.");
      if (inputRef.current) inputRef.current.value = "";
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "بارگذاری فایل ناموفق بود.");
    } finally {
      setBusy(false);
      setProgress(0);
    }
  }

  return (
    <div className="contextual-uploader">
      {!usage && <div className="contextual-uploader-tabs" role="group" aria-label="نوع رسانه">
        <button type="button" className={kind === "image" ? "active" : ""} onClick={() => setKind("image")}>تصویر</button>
        <button type="button" className={kind === "video" ? "active" : ""} onClick={() => setKind("video")}>ویدئو</button>
        <button type="button" className={kind === "file" ? "active" : ""} onClick={() => setKind("file")}>پیوست PDF</button>
      </div>}
      <div className="contextual-uploader-meta"><label>متن جایگزین تصویر<input value={altText} onChange={(event) => setAltText(event.target.value)} placeholder="توضیح برای دسترس‌پذیری" /></label><label>کپشن (اختیاری)<input value={caption} onChange={(event) => setCaption(event.target.value)} placeholder="توضیح کوتاه زیر رسانه" /></label></div>
      <div className="contextual-uploader-row">
        <input ref={inputRef} type="file" multiple={!usage} accept={usage ? "image/jpeg,image/png,image/webp,image/gif" : kind === "image" ? "image/jpeg,image/png,image/webp,image/gif" : kind === "video" ? "video/mp4,video/webm" : "application/pdf"} disabled={busy} onChange={(event) => uploadFiles(event.target.files)} />
        <span>حداکثر ۵۰ مگابایت برای هر فایل</span>
      </div>
      {busy && <div className="upload-progress"><span style={{ width: progress + "%" }} /></div>}
      {message && <p className="muted" role="status">{message}</p>}
    </div>
  );
}
