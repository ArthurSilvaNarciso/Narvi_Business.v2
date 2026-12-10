import { Bell, BellRing, PhoneCall, Sparkles, HeartHandshake, KeyRound, LifeBuoy, Clock3, CreditCard, Heart, LogOut, Pill, Shield, UserRound, Users } from "lucide-react";
import Link from "next/link";
import { Group, LargeTitle, Row, SectionLabel } from "@/components/ui";
import { sair } from "@/app/(auth)/actions";
import { exigirSessao } from "@/lib/auth/session";
import { fmtHora } from "@/lib/datas";
import { vapid } from "@/lib/push/enviar";
import { PLANOS } from "@/lib/types";
import { AlertasNesteCelular } from "./alertas";

export const metadata = { title: "Ajustes" };

export default async function Ajustes() {
  const { store, usuario } = await exigirSessao();
  const [perfil, idoso, remedios, contatos, assinatura, aparelhos] = await Promise.all([store.perfil(), store.idoso(), store.remedios(), store.contatos(), store.assinatura(), store.aparelhos()]);
  const chave = (await vapid()).publicKey;
  const ativos = aparelhos.filter((a) => a.push).length;
  return (
    <div className="enter">
      <LargeTitle title="Ajustes" />
      <Group>
        <div className="flex items-center gap-3 px-4 py-4">
          <span className="grid size-12 place-items-center rounded-full bg-brand-deep text-[18px] font-semibold text-white">{(perfil?.nome || usuario.email).charAt(0).toUpperCase()}</span>
          <div className="flex-1">
            <p className="text-[17px] font-semibold">{perfil?.nome || "Sua conta"}</p>
            <p className="truncate text-[14px] text-label-2">{usuario.email}</p>
          </div>
        </div>
      </Group>

      <SectionLabel>Pessoa acompanhada</SectionLabel>
      <Group>
        <Row href="/app/ajustes/pessoa" icon={<UserRound className="size-[18px]" />} title={idoso?.apelido || idoso?.nome || "Cadastrar"} detail={[idoso?.nome, idoso?.idade ? `${idoso.idade} anos` : "", idoso?.cidade].filter(Boolean).join(" · ")} />
        <Row href="/app/ajustes/pessoa" cor="sol" icon={<Clock3 className="size-[18px]" />} title={assinatura?.plano === "cuidado" && idoso?.horario2 ? "Horários das ligações" : "Horário da ligação"} value={idoso ? [idoso.horario, assinatura?.plano === "cuidado" ? idoso.horario2 : null].filter(Boolean).map((h) => fmtHora(h as string)).join(" e ") : "—"} />
        <Row href="/app/ajustes/telefone" cor="brand" icon={<PhoneCall className="size-[18px]" />} title="Como a Clara liga" value={idoso?.canal === "telefone" ? "Telefone" : "App"} />
        {idoso?.canal !== "telefone" && <Row href="/app/ajustes/aparelho" cor="ceu" icon={<BellRing className="size-[18px]" />} title="Ligação no celular" value={ativos ? "Ativa" : "Ativar"} />}
        <Row href="/app/memoria" cor="sol" icon={<Sparkles className="size-[18px]" />} title="O que a Clara sabe" />
        <Row href="/app/ajustes/remedios" cor="lilas" icon={<Pill className="size-[18px]" />} title="Remédios" value={String(remedios.length)} />
        <Row href="/app/ajustes/pessoa" cor="terra" icon={<Heart className="size-[18px]" />} title="Assuntos de que gosta" detail={idoso?.gostos || "Nenhum"} />
      </Group>

      <SectionLabel>Família</SectionLabel>
      <Group>
        <Row href="/app/ajustes/contatos" cor="ceu" icon={<Users className="size-[18px]" />} title="Quem recebe os avisos" detail={contatos.map((c) => c.nome).join(", ") || "Nenhum contato"} />
        <Row href="/app/ajustes/familia" cor="terra" icon={<HeartHandshake className="size-[18px]" />} title="Família que acompanha" detail="Irmãos e netos, sem criar conta" />
        <Row href="/app/ajustes/privacidade" cor="sol" icon={<Bell className="size-[18px]" />} title="Resumos no WhatsApp" />
      </Group>
      <Group className="mt-3">
        <AlertasNesteCelular chavePublica={chave} />
      </Group>

      <SectionLabel>Conta</SectionLabel>
      <Group>
        <Row href="/app/ajustes/plano" cor="lilas" icon={<CreditCard className="size-[18px]" />} title="Plano e pagamento" value={assinatura ? PLANOS[assinatura.plano].nome : "—"} />
        <Row href="/app/ajustes/privacidade" cor="brand" icon={<Shield className="size-[18px]" />} title="Privacidade e dados" />
        <Row href="/app/ajustes/senha" cor="neutro" icon={<KeyRound className="size-[18px]" />} title="Trocar senha" />
        <Row href="/ajuda" cor="ceu" icon={<LifeBuoy className="size-[18px]" />} title="Central de ajuda" />
      </Group>

      <Group className="mt-6">
        <form action={sair}>
          <button className="flex min-h-[52px] w-full items-center gap-3 px-4 text-left text-[16px] text-danger active:bg-surface-2">
            <LogOut className="size-5" /> Sair
          </button>
        </form>
      </Group>

      <p className="mt-6 px-8 text-center text-[13px] text-label-3">
        A Clara é companhia e acompanhamento. Não substitui médico nem serviço de emergência. Emergência: 192.
        <br />
        <Link href="/termos" className="underline">Termos</Link> · <Link href="/privacidade" className="underline">Privacidade</Link>
      </p>
    </div>
  );
}
