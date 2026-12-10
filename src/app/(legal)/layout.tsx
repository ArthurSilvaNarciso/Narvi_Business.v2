import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-surface">
      <header className="border-b border-sep safe-t">
        <div className="mx-auto flex h-16 max-w-[760px] items-center px-5">
          <Link href="/"><Logo /></Link>
        </div>
      </header>
      <article className="mx-auto max-w-[760px] px-5 py-10 text-[16px] leading-relaxed text-label-2 [&_h1]:mb-2 [&_h1]:text-[32px] [&_h1]:font-bold [&_h1]:text-label [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-[20px] [&_h2]:font-semibold [&_h2]:text-label [&_li]:ml-5 [&_li]:list-disc [&_p]:mb-3 [&_ul]:mb-3">
        {children}
      </article>
    </div>
  );
}
