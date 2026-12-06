// 全ページ共通の枠（言語・タイトル・文字の設定）
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "やることリスト",
  description: "やることを追加・完了・削除できる、シンプルな Todo リスト",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
