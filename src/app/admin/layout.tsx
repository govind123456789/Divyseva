import type { Metadata } from "next";
import "../fonts";

export const metadata: Metadata = { title: "Divya Seva Admin", robots: { index: false } };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
