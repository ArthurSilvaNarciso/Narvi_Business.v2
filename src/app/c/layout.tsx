import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Clara",
  manifest: "/c/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Clara", statusBarStyle: "black-translucent" },
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-bg">{children}</div>;
}
