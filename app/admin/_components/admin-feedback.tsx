"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

type Toast = { kind: "success" | "error"; text: string };

function getRouteToast(params: ReturnType<typeof useSearchParams>): Toast | null {
  const published = params.get("published");
  const saved = params.get("saved");
  const msg = params.get("toast");
  const error = params.get("error");

  if (published) return { kind: "success", text: "محتوا منتشر شد؛ در حال مشاهده نسخه عمومی هستی." };
  if (saved || msg) {
    const text = msg === "media-added" ? "رسانه به سکشن اضافه شد."
      : msg === "media-removed" ? "رسانه حذف شد."
      : msg === "media-updated" ? "مشخصات رسانه ذخیره شد."
      : "تغییرات با موفقیت ذخیره شد.";
    return { kind: "success", text };
  }
  if (error === "legacy") return { kind: "error", text: "این نسخه قدیمی است و Snapshot کامل برای بازیابی ندارد." };
  if (error === "restore-not-ready") return { kind: "error", text: "Snapshot کامل است، اما مسیر بازیابی تراکنشی هنوز آماده نشده است." };
  if (error) return { kind: "error", text: "عملیات انجام نشد. اطلاعات و دسترسی‌ها را بررسی کن." };
  return null;
}

export default function AdminFeedback() {
  const params = useSearchParams();
  const routeToast = getRouteToast(params);
  const [customToast, setCustomToast] = useState<Toast | null>(null);

  useEffect(() => {
    const submit = (event: Event) => {
      const form = event.target as HTMLFormElement;
      if (!(form instanceof HTMLFormElement)) return;
      const button = (event as SubmitEvent).submitter as HTMLButtonElement | null;
      if (!button || (!button.classList.contains("primary") && button.type !== "submit")) return;
      if (button.dataset.busy === "1") {
        event.preventDefault();
        return;
      }
      button.dataset.busy = "1";
      button.disabled = true;
      button.setAttribute("aria-busy", "true");
      const original = button.dataset.originalLabel || button.textContent || "در حال انجام";
      button.dataset.originalLabel = original;
      button.innerHTML = '<span class="button-spinner" aria-hidden="true"></span> در حال انجام…';
    };

    const customToastListener = (event: Event) => {
      const detail = (event as CustomEvent<{ kind?: "success" | "error"; text: string }>).detail;
      if (detail?.text) setCustomToast({ kind: detail.kind === "error" ? "error" : "success", text: detail.text });
    };

    const click = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const link = target?.closest("a.btn") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (link.dataset.busy === "1") {
        event.preventDefault();
        return;
      }
      link.dataset.busy = "1";
      link.setAttribute("aria-busy", "true");
      link.innerHTML = '<span class="button-spinner" aria-hidden="true"></span> در حال انتقال…';
    };

    document.addEventListener("submit", submit, true);
    document.addEventListener("click", click, true);
    window.addEventListener("admin-toast", customToastListener);
    return () => {
      document.removeEventListener("submit", submit, true);
      document.removeEventListener("click", click, true);
      window.removeEventListener("admin-toast", customToastListener);
    };
  }, []);

  useEffect(() => {
    if (!routeToast) return;
    const timer = window.setTimeout(() => {
      const url = new URL(window.location.href);
      ["published", "saved", "toast", "error"].forEach((key) => url.searchParams.delete(key));
      window.history.replaceState({}, "", url.pathname + url.search);
    }, 4200);
    return () => window.clearTimeout(timer);
  }, [routeToast?.kind, routeToast?.text]);

  useEffect(() => {
    if (!customToast) return;
    const timer = window.setTimeout(() => setCustomToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [customToast]);

  const toast = customToast ?? routeToast;
  return toast ? (
    <div className={"admin-toast " + toast.kind} role="status" aria-live="polite">
      <span>{toast.kind === "success" ? "✓" : "!"}</span>
      {toast.text}
      <button type="button" aria-label="بستن پیام" onClick={() => setCustomToast(null)}>×</button>
    </div>
  ) : null;
}
