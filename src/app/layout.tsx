import "./globals.css";

// The <html> element is rendered by app/[locale]/layout.tsx and app/admin/layout.tsx.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
