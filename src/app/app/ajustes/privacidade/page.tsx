import { Download, MessageCircle, Pencil } from "lucide-react";
import { empresa, OPERADORES, RETENCAO } from "@/lib/lgpd";
import Link from "next/link";
import { Group, NavBar, Row, SectionLabel } from "@/components/ui";
import { exigirSessao } from "@/lib/auth/session";
import { ExcluirForm, WhatsToggle } from "../../forms";

export const metadata = { title: "Privacidade e dados" };
const NOMES = { termos: "Termos de Uso", privacidade: "Política de Privacidade", dados_saude: "Uso de dados de saúde", whatsapp: "Resumos no WhatsApp", consentimento_idoso: "Concordância da pessoa acompanhada", aceite_idoso: "Aceite feito no celular dela" };

export default async function Page() {
  const { store } = await exigirSessao();
  const [consents, mensagens] = await Promise.all([store.consentimentos(), store.mensagens(10)]);
  const whats = consents.find((c) => c.tipo === "whatsapp");
  const e = empresa();
  return (
    <>
      <NavBar back="/app/ajustes" title="Privacidade e dados" />
      <div className="enter">
        <Group>
          <Row title="Resumos no WhatsApp" detail="Enviar resumo e alertas aos contatos">
            <WhatsToggle ativo={whats ? whats.aceito : true} />
          </Row>
        </Group>

        <SectionLabel>Seus direitos</SectionLabel>
        <Group>
          <a href="/api/conta/exportar" className="flex min-h-[56px] items-center gap-3 px-4 active:bg-surface-2">
            <Download className="size-5 text-brand" />
            <span className="flex-1"><b className="block text-[16px] font-semibold">Ver e levar meus dados</b><span className="text-[13.5px] text-label-2">Arquivo com tudo o que guardamos</span></span>
          </a>
          <Row href="/app/ajustes/pessoa" icon={<Pencil className="size-[18px]" />} title="Corrigir dados" detail="Pessoa, remédios e contatos" />
          <Row href="/ajuda?tipo=lgpd" icon={<MessageCircle className="size-[18px]" />} title="Outro pedido sobre dados" detail={`Encarregado: ${e.dpoNome}`} />
        </Group>

        <SectionLabel>Com quem compartilhamos</SectionLabel>
        <Group>
          {OPERADORES.map((o) => <Row key={o.nome} title={o.nome} detail={`${o.faz} · ${o.onde}`} />)}
        </Group>

        <SectionLabel>Quanto tempo guardamos</SectionLabel>
        <Group>
          {RETENCAO.map((r) => <Row key={r.dado} title={r.dado} detail={r.prazo} />)}
        </Group>

        <SectionLabel>Registro de consentimentos</SectionLabel>
        <Group>
          {consents.length ? consents.map((c) => (
            <Row key={c.id} title={NOMES[c.tipo]} detail={`${c.aceito ? "Aceito" : "Recusado"} em ${new Date(c.criado_em).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" })} · versão ${c.versao}`} />
          )) : <Row title={<span className="text-label-2">Nenhum registro</span>} />}
        </Group>

        {mensagens.length > 0 && (
          <>
            <SectionLabel>Últimas mensagens enviadas</SectionLabel>
            <Group>
              {mensagens.map((m) => (
                <Row key={m.id} title={`WhatsApp para ···${m.destino.slice(-4)}`} detail={m.conteudo.replace(/\n+/g, " ")} value={{ enviada: "Enviada", simulada: "Teste", erro: "Falhou" }[m.status]} />
              ))}
            </Group>
          </>
        )}

        <SectionLabel>Excluir conta</SectionLabel>
        <div className="mx-4 rounded-[20px] bg-surface p-4">
          <p className="mb-4 text-[15px] text-label-2">Apaga para sempre sua conta, a pessoa acompanhada, as ligações e os consentimentos. Cancele a assinatura antes, em Plano e pagamento.</p>
          <ExcluirForm />
        </div>
        <p className="mt-4 px-5 text-center text-[13px] text-label-3">
          Leia a <Link href="/privacidade" className="underline">Política de Privacidade</Link>.
        </p>
      </div>
    </>
  );
}
