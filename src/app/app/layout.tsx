import { TabBar } from "@/components/client";
import { exigirSessao } from "@/lib/auth/session";
import { isDemo } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await exigirSessao();
  return (
    <div className="mx-auto min-h-dvh max-w-[480px] bg-bg md:border-x md:border-sep">
      {isDemo && <div className="print:hidden bg-surface-2 px-4 py-1.5 text-center text-[12px] text-label-2 safe-t">Modo demonstração</div>}
      <div className="pb-28">{children}</div>
      <TabBar />
    </div>
  );
}
