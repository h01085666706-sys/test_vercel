import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "오늘 배운 한 줄",
  description: "하루에 하나, 배운 것을 한 줄로 남기고 모두의 기록을 보는 TIL 보드",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
