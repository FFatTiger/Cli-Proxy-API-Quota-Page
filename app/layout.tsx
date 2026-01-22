import "./globals.css";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "配额管理",
  description: "CLI Proxy API 配额管理中心",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
