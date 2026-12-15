import type { Metadata } from "next";
import "./globals.css";\nimport AdminFeedback from "./admin/_components/admin-feedback";
export const metadata: Metadata = { title: "Portfolio CMS", description: "سیستم مدیریت محتوای اختصاصی پورتفولیو" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fa" dir="rtl"><body>{children}<AdminFeedback/></body></html>;
}
