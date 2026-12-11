import { Check, CheckCheck, Trash2 } from "lucide-react";
import { Clara } from "@/components/Clara";
import { NavBar } from "@/components/ui";
import { apagarRecado, mandarRecado } from "@/app/app/actions";
import { exigirSessao } from "@/lib/auth/session";
import { nomeCurto } from "@/lib/clara/engine";
import { horaBR, rotuloDia } from "@/lib/datas";
import { NovoRecado } from "./form";

export const metadata = { title: "Recados" };

export default async function Recados() {
  const { store } = await exigirSessao();
  const [idoso, recados] = await Promise.all([store.idoso(), store.recados(30)]);
  const pessoa = idoso ? nomeCurto(idoso) : "ela";
  return (
    <>
      <NavBar back="/app" title="Recados" />
      <div className="enter px-4 pb-8">
        <div className="mb-4 flex items-center gap-3 px-1">
          <Clara size={44} />
          <p className="text-[15px] leading-snug text-label-2">O recado aparece grande no celular de {pessoa}, que pode responder com um toque. Eu também leio em voz alta na próxima ligação.</p>
        </div>
        <NovoRecado pessoa={pessoa} acao={mandarRecado} />

        {recados.length > 0 && (
          <ol className="mt-6 flex flex-col gap-3" aria-label="Recados enviados">
            {recados.map((r) => (
              <li key={r.id} className="flex flex-col items-end">
                <div className="max-w-[88%] rounded-[22px] rounded-br-[6px] bg-brand-deep px-4 py-3 text-[16px] leading-snug text-white">{r.texto}</div>
                <div className="mt-1 flex items-center gap-2 pr-1 text-[12.5px] text-label-3">
                  <span>{r.autor} · {rotuloDia(new Date(r.criado_em))}, {horaBR(new Date(r.criado_em))}</span>
                  {r.lido_em ? (
                    <span className="flex items-center gap-0.5 font-semibold text-brand"><CheckCheck className="size-4" /> Lido às {horaBR(new Date(r.lido_em))}</span>
                  ) : (
                    <span className="flex items-center gap-0.5"><Check className="size-4" /> Enviado</span>
                  )}
                  <form action={apagarRecado.bind(null, r.id)}>
                    <button aria-label="Apagar recado" className="grid size-8 place-items-center rounded-full text-label-3 hover:text-danger"><Trash2 className="size-4" /></button>
                  </form>
                </div>
                {r.resposta && (
                  <div className="mt-2 flex flex-col items-start self-start">
                    <div className="max-w-[88%] rounded-[22px] rounded-bl-[6px] bg-surface px-4 py-3 text-[16px] leading-snug shadow-[var(--shadow-card)]">
                      <span className="block text-[12.5px] font-semibold text-brand">{pessoa} respondeu</span>
                      {r.resposta}
                    </div>
                    {r.respondido_em && <span className="mt-1 pl-1 text-[12.5px] text-label-3">{rotuloDia(new Date(r.respondido_em))}, {horaBR(new Date(r.respondido_em))}</span>}
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </>
  );
}
