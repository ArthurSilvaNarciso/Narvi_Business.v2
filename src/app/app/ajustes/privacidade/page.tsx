import { Download } from "lucide-react";
import Link from "next/link";
import { Group, NavBar, Row, SectionLabel } from "@/components/ui";
import { exigirSessao } from "@/lib/auth/session";
import { ExcluirForm, WhatsToggle } from "../../forms";

export const metadata = { title: "Privacidade e dados" };
const NOMES = { termos: "Termos de Uso", privacidade: "Política de Privacidade", dados_saude: "Uso de dados de saúde", whatsapp: "Resumos no WhatsApp", consentimento_idoso: "Concordância da pessoa acompanhada" };

export default async function Page() {
  const { store } = await exigirSessao();
  const [consents, mensagens] = await Promise.all([store.consentimentos(), store.mensagens(10)]);
  const whats = consents.find((c) => c.tipo === "whatsapp");
  return (
    <>
      <NavBar back="/app/ajustes" title="Privacidade e dados" />
      <div className="enter">
        <Group>
          <Row title="Resumos no WhatsApp" detail="Enviar resumo e alertas aos contatos">
            <WhatsToggle ativo={whats ? whats.aceito : true} />
          </Row>
        </Group>

        <SectionLabel>Seus dados (LGPD)</SectionLabel>
        <Group>
          <a href="/api/conta/exportar" className="flex min-h-[52px] items-center gap-3 px-4 text-[16px] text-brand active:bg-surface-2">
            <Download className="size-5" /> Baixar todos os meus dados
          </a>
        </Group>
        <p className="px-5 pt-2 text-[13px] text-label-3">Arquivo com tudo o que guardamos: cadastro, ligações, consentimentos e mensagens.</p>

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
          <p className="mb-4 text-[15px] text-label-2">Apaga para sempre sua conta, a pessoa acompanhada, as ligações e os consentimentos. Assinaturas ativas no Mercado Pago devem ser canceladas antes.</p>
          <ExcluirForm />
        </div>
        <p className="mt-4 px-5 text-center text-[13px] text-label-3">
          Leia a <Link href="/privacidade" className="underline">Política de Privacidade</Link>.
        </p>
      </div>
    </>
  );
}
