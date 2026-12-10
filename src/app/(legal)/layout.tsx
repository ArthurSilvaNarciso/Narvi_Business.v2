import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-bg">
      <header className="border-b border-sep safe-t">
        <div className="mx-auto flex h-16 max-w-[760px] items-center px-5">
          <Link href="/"><Logo /></Link>
        </div>
      </header>
      <article className="mx-auto max-w-[760px] px-5 py-10 text-[16px] leading-relaxed text-label-2 [&_h1]:mb-2 [&_h1]:font-display [&_h1]:text-[42px] [&_h1]:leading-none [&_h1]:font-[780] [&_h1]:text-label [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:font-display [&_h2]:text-[22px] [&_h2]:font-[720] [&_h2]:text-label [&_li]:ml-5 [&_li]:list-disc [&_p]:mb-3 [&_ul]:mb-3">
        {children}
      </article>
    </div>
  );
}
