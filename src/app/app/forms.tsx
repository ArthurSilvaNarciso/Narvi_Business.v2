"use client";

import { Minus, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { SubmitButton, useAcao } from "@/components/client";
import { Field, FormMessage } from "@/components/ui";
import type { Contato, Idoso, Plano, Remedio } from "@/lib/types";
import { PLANOS } from "@/lib/types";
import { assinar, cancelarAssinatura, definirWhatsApp, excluirConta, salvarContatos, salvarIdoso, salvarRemedios, type Estado, type EstadoCancelamento } from "./actions";

const inputCls = "h-12 w-full rounded-[14px] border border-sep bg-surface px-4 text-[16px] outline-none focus:border-brand focus:ring-4 focus:ring-brand/15";
const telFmt = (t: string) => (t.startsWith("55") && t.length >= 12 ? `(${t.slice(2, 4)}) ${t.slice(4, t.length - 4)}-${t.slice(-4)}` : t);

export function IdosoForm({ idoso, proximo }: { idoso: Idoso | null; proximo?: string }) {
  const { estado, onSubmit, pending } = useAcao<Estado>(salvarIdoso);
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <FormMessage estado={estado} />
      <Field label="Nome completo" name="nome" required maxLength={60} defaultValue={idoso?.nome} autoComplete="off" />
      <div className="grid grid-cols-[1fr_96px] gap-3">
        <Field label="Como gosta de ser chamada" name="apelido" maxLength={30} defaultValue={idoso?.apelido} placeholder="Ex.: Dona Lúcia" />
        <Field label="Idade" name="idade" type="number" inputMode="numeric" min={40} max={120} defaultValue={idoso?.idade ?? ""} />
      </div>
      <Field label="Telefone dela" name="telefone" type="tel" inputMode="tel" placeholder="(24) 99999-8888" defaultValue={idoso?.telefone ? telFmt(idoso.telefone) : ""} hint="Para a família ter à mão. A Clara liga pelo app no celular dela." />
      <div className="grid grid-cols-[1fr_120px] gap-3">
        <Field label="Cidade" name="cidade" maxLength={50} defaultValue={idoso?.cidade} />
        <Field label="Horário" name="horario" type="time" required defaultValue={idoso?.horario ?? "09:00"} />
      </div>
      {idoso && (
        <Field label="Segunda ligação do dia (opcional)" name="horario2" type="time" defaultValue={idoso.horario2 ?? ""} hint="Só no plano Cuidado+. Deixe em branco para uma ligação por dia." />
      )}
      <label className="block">
        <span className="mb-1.5 block text-[14px] font-medium text-label-2">Assuntos de que ela gosta</span>
        <textarea name="gostos" maxLength={240} rows={2} defaultValue={idoso?.gostos} placeholder="Ex.: novela das seis, o neto Pedrinho, plantas" className={inputCls + " h-auto py-3"} />
        <span className="mt-1.5 block text-[13px] text-label-3">A Clara usa isso para puxar conversa.</span>
      </label>
      {!idoso && (
        <label className="flex items-start gap-3 rounded-[14px] bg-surface p-4 text-[14px] text-label-2">
          <input type="checkbox" name="consentimento" className="mt-0.5 size-5 shrink-0 accent-[var(--brand)]" />
          <span>
            <b className="font-semibold text-label">Ela sabe e concorda.</b> Conversei com a pessoa acompanhada, ela concorda em receber as ligações e em ter informações de saúde (como remédios e bem-estar) compartilhadas comigo.
          </span>
        </label>
      )}
      {proximo && <input type="hidden" name="proximo" value={proximo} />}
      <SubmitButton pending={pending}>{proximo ? "Continuar" : "Salvar"}</SubmitButton>
    </form>
  );
}

export function RemediosForm({ remedios, onboarding }: { remedios: Remedio[]; onboarding?: boolean }) {
  const { estado, onSubmit, pending } = useAcao<Estado>(salvarRemedios);
  const [lista, setLista] = useState(remedios.length ? remedios.map((r) => ({ k: r.id, nome: r.nome, horario: r.horario })) : [{ k: "n0", nome: "", horario: "08:00" }]);
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3" noValidate>
      <FormMessage estado={estado} />
      {lista.map((r, i) => (
        <div key={r.k} className="grid grid-cols-[1fr_112px_44px] items-center gap-2">
          <input name="nome" defaultValue={r.nome} maxLength={50} placeholder="Nome e dose, ex.: Losartana 50 mg" aria-label={`Remédio ${i + 1}`} className={inputCls} />
          <input name="horario" type="time" defaultValue={r.horario} aria-label={`Horário do remédio ${i + 1}`} className={inputCls + " px-3"} />
          <button type="button" onClick={() => setLista(lista.filter((x) => x.k !== r.k))} className="grid size-11 place-items-center rounded-full text-danger hover:bg-danger-soft" aria-label={`Remover remédio ${i + 1}`}>
            <Minus className="size-5" />
          </button>
        </div>
      ))}
      {lista.length < 12 && (
        <button type="button" onClick={() => setLista([...lista, { k: "n" + Date.now(), nome: "", horario: "08:00" }])} className="flex h-12 items-center justify-center gap-2 rounded-[14px] border border-dashed border-sep text-[15px] font-medium text-brand">
          <Plus className="size-5" /> Adicionar remédio
        </button>
      )}
      <p className="text-[13px] text-label-3">A Clara só lembra os remédios desta lista e nunca orienta dose.</p>
      {onboarding && <input type="hidden" name="proximo" value="1" />}
      <SubmitButton pending={pending}>{onboarding ? "Continuar" : "Salvar"}</SubmitButton>
    </form>
  );
}

export function ContatosForm({ contatos, padrao, onboarding }: { contatos: Contato[]; padrao?: { nome: string; whatsapp: string }; onboarding?: boolean }) {
  const { estado, onSubmit, pending } = useAcao<Estado>(salvarContatos);
  const ini = contatos.length ? contatos : [{ id: "c0", nome: padrao?.nome ?? "", parentesco: "", whatsapp: padrao?.whatsapp ?? "", ordem: 1, recebe_whatsapp: true }];
  const [lista, setLista] = useState(ini.map((c, i) => ({ ...c, k: c.id || "c" + i })));
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <FormMessage estado={estado} />
      {lista.map((c, i) => (
        <fieldset key={c.k} className="rounded-[18px] bg-surface p-4">
          <legend className="sr-only">Contato {i + 1}</legend>
          <div className="mb-3 flex items-center">
            <p className="flex-1 text-[13px] font-semibold uppercase tracking-[0.04em] text-label-2">{i === 0 ? "Contato principal" : `Contato ${i + 1}`}</p>
            {i > 0 && (
              <button type="button" onClick={() => setLista(lista.filter((x) => x.k !== c.k))} className="text-[14px] font-medium text-danger">
                Remover
              </button>
            )}
          </div>
          <div className="grid grid-cols-[1fr_120px] gap-3">
            <Field label="Nome" name="nome" defaultValue={c.nome} maxLength={40} />
            <Field label="Parentesco" name="parentesco" defaultValue={c.parentesco} maxLength={20} placeholder="Filha" />
          </div>
          <Field className="mt-3" label="WhatsApp" name="whatsapp" type="tel" inputMode="tel" defaultValue={telFmt(c.whatsapp)} placeholder="(24) 99999-9999" />
          <label className="mt-3 flex items-center gap-3 text-[15px]">
            <input type="checkbox" name="recebe" value={i} defaultChecked={c.recebe_whatsapp} className="size-5 accent-[var(--brand)]" />
            Recebe resumos e alertas no WhatsApp
          </label>
        </fieldset>
      ))}
      {lista.length < 3 && (
        <button type="button" onClick={() => setLista([...lista, { id: "", k: "n" + Date.now(), nome: "", parentesco: "", whatsapp: "", ordem: lista.length + 1, recebe_whatsapp: true }])} className="flex h-12 items-center justify-center gap-2 rounded-[14px] border border-dashed border-sep text-[15px] font-medium text-brand">
          <Plus className="size-5" /> Adicionar contato
        </button>
      )}
      <p className="text-[13px] text-label-3">Em um alerta urgente, a Clara avisa o principal e, sem resposta em 10 minutos, o próximo da lista.</p>
      {onboarding && <input type="hidden" name="proximo" value="1" />}
      <SubmitButton pending={pending}>{onboarding ? "Concluir" : "Salvar"}</SubmitButton>
    </form>
  );
}

export function PlanoForm({ atual }: { atual: Plano }) {
  const { estado, onSubmit, pending } = useAcao<Estado>(assinar);
  const [sel, setSel] = useState<Plano>(atual);
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <FormMessage estado={estado} />
      {(Object.keys(PLANOS) as Plano[]).map((k) => {
        const p = PLANOS[k];
        return (
          <label key={k} className={`flex cursor-pointer gap-3 rounded-[18px] border-2 bg-surface p-4 transition ${sel === k ? "border-brand" : "border-transparent"}`}>
            <input type="radio" name="plano" value={k} checked={sel === k} onChange={() => setSel(k)} className="mt-1 size-5 accent-[var(--brand)]" />
            <span className="flex-1">
              <span className="flex items-baseline justify-between gap-2">
                <b className="text-[17px] font-semibold">{p.nome}</b>
                <span className="num text-[17px] font-semibold">R$ {p.preco}<span className="text-[13px] font-normal text-label-2">/mês</span></span>
              </span>
              <span className="mt-0.5 block text-[14px] text-label-2">{p.resumo}</span>
              <ul className="mt-2 flex flex-col gap-1 text-[14px] text-label-2">
                {p.itens.map((i) => <li key={i}>· {i}</li>)}
              </ul>
            </span>
          </label>
        );
      })}
      <SubmitButton pending={pending}>Continuar para o pagamento</SubmitButton>
      <p className="text-center text-[13px] text-label-3">Pagamento seguro pelo Mercado Pago, com Pix ou cartão. Cancele quando quiser.</p>
    </form>
  );
}

export function WhatsToggle({ ativo }: { ativo: boolean }) {
  const [on, setOn] = useState(ativo);
  const [pend, start] = useTransition();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Enviar resumos pelo WhatsApp"
      disabled={pend}
      onClick={() => start(async () => { const n = !on; setOn(n); await definirWhatsApp(n); })}
      className={`relative h-[31px] w-[51px] shrink-0 rounded-full transition ${on ? "bg-brand" : "bg-surface-2 ring-1 ring-sep"}`}
    >
      <span className={`absolute top-[2px] left-[2px] size-[27px] rounded-full bg-white shadow transition ${on ? "translate-x-5" : ""}`} />
    </button>
  );
}

export function ExcluirForm() {
  const { estado, onSubmit, pending } = useAcao<Estado>(excluirConta);
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <FormMessage estado={estado} />
      <Field label='Para confirmar, digite EXCLUIR' name="confirma" autoComplete="off" autoCapitalize="characters" />
      <SubmitButton pending={pending} variant="danger">Excluir minha conta e todos os dados</SubmitButton>
    </form>
  );
}

/** Cancelar pelo mesmo canal em que contratou (Decreto 7.962/2013, art. 5º, §1º). */
export function CancelarForm({ jaCancelada = false }: { jaCancelada?: boolean }) {
  const { estado, onSubmit, pending } = useAcao<EstadoCancelamento>(cancelarAssinatura);
  const [aberto, setAberto] = useState(false);
  if (estado?.protocolo)
    return (
      <div role="status" className="rounded-[22px] bg-surface p-5">
        <p className="font-display text-[24px] leading-tight font-[760]">Pronto, cancelado.</p>
        <p className="mt-2 text-[15px] leading-relaxed text-label-2">{estado.ok}</p>
        <p className="mt-3 rounded-[14px] bg-surface-2 px-4 py-3 text-[14px]">
          Protocolo <b className="num font-semibold">{estado.protocolo}</b>
        </p>
      </div>
    );
  if (jaCancelada) return <p className="px-1 text-[14px] text-label-2">Assinatura cancelada. Para voltar, é só escolher um plano acima.</p>;
  if (!aberto)
    return (
      <button type="button" onClick={() => setAberto(true)} className="toque h-12 w-full rounded-full text-[15px] font-semibold text-danger ring-1 ring-sep">
        Cancelar assinatura
      </button>
    );
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3 rounded-[22px] bg-surface p-5">
      <p className="font-display text-[22px] leading-tight font-[760]">Cancelar assinatura</p>
      <p className="text-[14.5px] leading-relaxed text-label-2">Sem multa e sem ligar para ninguém. Se fizer menos de 7 dias que você pagou, devolvemos 100%.</p>
      <label className="block">
        <span className="mb-1.5 block text-[14px] font-medium text-label-2">Quer contar o motivo? (opcional)</span>
        <textarea name="motivo" maxLength={500} rows={2} className={inputCls + " h-auto py-3"} />
      </label>
      <label className="flex items-start gap-3 text-[14.5px]">
        <input type="checkbox" name="confirmo" className="mt-0.5 size-5 shrink-0 accent-[var(--danger)]" />
        <span>Entendo que a Clara vai parar de ligar quando o período pago acabar.</span>
      </label>
      <FormMessage estado={estado} />
      <SubmitButton variant="danger" pending={pending}>Confirmar cancelamento</SubmitButton>
      <button type="button" onClick={() => setAberto(false)} className="h-10 text-[15px] font-semibold text-label-2">Voltar</button>
    </form>
  );
}
