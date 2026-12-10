import { admin, sessao } from "@/lib/auth/session";
import { erro } from "@/lib/http";
import { limitar } from "@/lib/security/ratelimit";

export const dynamic = "force-dynamic";

/** LGPD art. 18: portabilidade e acesso. Baixa todos os dados da conta em JSON. */
export async function GET() {
  const s = await sessao();
  if (!s) return erro("Faça login.", 401);
  if (!limitar("exportar:" + s.usuario.id, 5, 60 * 60 * 1000).ok) return erro("Muitas exportações. Tente mais tarde.", 429);
  const st = s.store;
  const [perfil, idoso, remedios, contatos, ligacoes, consentimentos, assinatura, mensagens, aparelhos, recados, familiares, atendimentos] = await Promise.all([
    st.perfil(), st.idoso(), st.remedios(), st.contatos(), st.ligacoes(1000), st.consentimentos(), st.assinatura(), st.mensagens(1000), st.aparelhos(), st.recados(1000), st.familiares(), st.atendimentos(),
  ]);
  const [memorias, novidades, voz] = await Promise.all([st.memorias(), st.novidades(1000), admin.storeDoDono(s.usuario.id).ligacoesVoz(1000)]);
  await st.auditar("dados_exportados");
  const dados = { gerado_em: new Date().toISOString(), conta: s.usuario, perfil, pessoa_acompanhada: idoso, remedios, contatos, ligacoes, consentimentos, assinatura, mensagens,
    celulares: aparelhos.map((a) => ({ nome: a.nome, criado_em: a.criado_em, ativado_em: a.ativado_em, visto_em: a.visto_em, notificacoes_ativas: Boolean(a.push) })),
    recados, familiares: familiares.map((f) => ({ nome: f.nome, criado_em: f.criado_em, visto_em: f.visto_em, alertas_ativos: Boolean(f.push) })), atendimentos,
    memorias, novidades, ligacoes_telefone: voz.map((v) => ({ id: v.id, tipo: v.tipo, status: v.status, criado_em: v.criado_em, atendida_em: v.atendida_em, duracao_seg: v.duracao_seg, falas: v.falas })) };
  return new Response(JSON.stringify(dados, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="tododia-meus-dados-${new Date().toISOString().slice(0, 10)}.json"`,
      "cache-control": "no-store",
    },
  });
}
