import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Trace It! | Workshop & Talkshow",
  description: "Hành trình truy vết chuỗi cung ứng — cùng khám phá, kết nối và bứt phá.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
