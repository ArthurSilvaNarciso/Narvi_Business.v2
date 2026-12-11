import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseServico } from "@/lib/supabase/server";
import { novoProtocolo } from "@/lib/security/crypto";
import { PLANOS, type LigacaoVoz, type Memoria, type Novidade, type Aparelho, type Assinatura, type Atendimento, type Chamada, type Familiar, type Ligacao, type PushSub, type Recado, type Tomada } from "@/lib/types";
import type { AdminStore, PainelResumo, Store } from "./types";

const hm = (t: string | null | undefined) => (t ? String(t).slice(0, 5) : "");

function falhou(error: { message: string } | null) {
  if (error) throw new Error("Erro no banco: " + error.message);
}

export function supabaseStore(sb: SupabaseClient, uid: string): Store {
  return {
    async perfil() {
      const { data, error } = await sb.from("perfis").select("id,nome,whatsapp").eq("id", uid).maybeSingle();
      falhou(error);
      return data;
    },
    async salvarPerfil(p) {
      const { error } = await sb.from("perfis").update(p).eq("id", uid);
      falhou(error);
    },
    async idoso() {
      const { data, error } = await sb.from("idosos").select("*").eq("owner_id", uid).maybeSingle();
      falhou(error);
      return data ? { ...data, horario: hm(data.horario), horario2: data.horario2 ? hm(data.horario2) : null } : null;
    },
    async salvarIdoso(i) {
      const { data, error } = await sb.from("idosos").upsert({ ...i, owner_id: uid }, { onConflict: "owner_id" }).select("*").single();
      falhou(error);
      return { ...data, horario: hm(data.horario), horario2: data.horario2 ? hm(data.horario2) : null };
    },
    async remedios() {
      const { data, error } = await sb.from("remedios").select("id,nome,horario").eq("owner_id", uid).order("horario");
      falhou(error);
      return (data ?? []).map((r) => ({ ...r, horario: hm(r.horario) }));
    },
    async salvarRemedios(r) {
      const del = await sb.from("remedios").delete().eq("owner_id", uid);
      falhou(del.error);
      if (r.length) falhou((await sb.from("remedios").insert(r.map((x) => ({ ...x, owner_id: uid })))).error);
    },
    async contatos() {
      const { data, error } = await sb.from("contatos").select("id,nome,parentesco,whatsapp,ordem,recebe_whatsapp").eq("owner_id", uid).order("ordem");
      falhou(error);
      return data ?? [];
    },
    async salvarContatos(c) {
      falhou((await sb.from("contatos").delete().eq("owner_id", uid)).error);
      if (c.length) falhou((await sb.from("contatos").insert(c.map((x) => ({ ...x, owner_id: uid })))).error);
    },
    async ligacoes(limite = 60) {
      const { data, error } = await sb.from("ligacoes").select("*").eq("owner_id", uid).order("inicio", { ascending: false }).limit(limite);
      falhou(error);
      return (data ?? []) as Ligacao[];
    },
    async ligacao(id) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
      const { data, error } = await sb.from("ligacoes").select("*").eq("owner_id", uid).eq("id", id).maybeSingle();
      falhou(error);
      return (data as Ligacao) ?? null;
    },
    async novaLigacao(l) {
      const { data, error } = await sb.from("ligacoes").insert({ ...l, owner_id: uid }).select("*").single();
      falhou(error);
      return data as Ligacao;
    },
    async consentimentos() {
      const { data, error } = await sb.from("consentimentos").select("id,tipo,versao,aceito,criado_em").eq("owner_id", uid).order("criado_em", { ascending: false });
      falhou(error);
      return data ?? [];
    },
    async registrarConsentimento(c, ipHash) {
      falhou((await sb.from("consentimentos").insert({ ...c, owner_id: uid, ip_hash: ipHash })).error);
    },
    async assinatura() {
      const { data, error } = await sb.from("assinaturas").select("plano,status,mp_preapproval_id,teste_ate,atualizado_em").eq("owner_id", uid).maybeSingle();
      falhou(error);
      return data;
    },
    async mensagens(limite = 30) {
      const { data, error } = await sb.from("mensagens").select("id,canal,destino,conteudo,status,criado_em").eq("owner_id", uid).order("criado_em", { ascending: false }).limit(limite);
      falhou(error);
      return data ?? [];
    },
    async registrarMensagem(m) {
      falhou((await sb.from("mensagens").insert({ ...m, owner_id: uid })).error);
    },
    async auditar(acao, detalhe = {}) {
      await sb.from("auditoria").insert({ owner_id: uid, acao, detalhe });
    },
    async aparelhos() {
      const { data, error } = await sb.from("aparelhos").select("id,nome,push,criado_em,ativado_em,visto_em,aceite_em").eq("owner_id", uid).order("criado_em");
      falhou(error);
      return (data ?? []) as Aparelho[];
    },
    async criarAparelho(nome, tokenHash) {
      const { data, error } = await sb.from("aparelhos").insert({ owner_id: uid, nome, token_hash: tokenHash }).select("id,nome,push,criado_em,ativado_em,visto_em,aceite_em").single();
      falhou(error);
      return data as Aparelho;
    },
    async removerAparelho(id) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return;
      falhou((await sb.from("aparelhos").delete().eq("owner_id", uid).eq("id", id)).error);
    },
    async chamadas(dia) {
      const { data, error } = await sb.from("chamadas").select("dia,turno,tentativas,ultima_em,atendida,aviso_enviado").eq("owner_id", uid).eq("dia", dia);
      falhou(error);
      return (data ?? []) as Chamada[];
    },
    async tomadas(dia) {
      const { data, error } = await sb.from("tomadas").select("dia,horario,nome,status,atualizado_em").eq("owner_id", uid).eq("dia", dia).order("horario");
      falhou(error);
      return (data ?? []).map((t) => ({ ...t, horario: hm(t.horario) })) as Tomada[];
    },
    async tomadasPeriodo(desde, ate) {
      const { data, error } = await sb.from("tomadas").select("dia,horario,nome,status,atualizado_em").eq("owner_id", uid).gte("dia", desde).lte("dia", ate).order("dia").limit(2000);
      falhou(error);
      return (data ?? []).map((t) => ({ ...t, horario: hm(t.horario) })) as Tomada[];
    },
    async pushesFamilia() {
      const { data, error } = await sb.from("familia_push").select("id,push").eq("owner_id", uid);
      falhou(error);
      return (data ?? []) as { id: string; push: PushSub }[];
    },
    async salvarPushFamilia(push) {
      await sb.from("familia_push").delete().eq("owner_id", uid).eq("endpoint", push.endpoint);
      falhou((await sb.from("familia_push").insert({ owner_id: uid, endpoint: push.endpoint, push })).error);
    },
    async removerPushFamilia(endpoint) {
      falhou((await sb.from("familia_push").delete().eq("owner_id", uid).eq("endpoint", endpoint)).error);
    },
    async atendimentos() {
      const { data, error } = await sb.from("atendimentos").select("id,protocolo,tipo,mensagem,status,resposta,criado_em").eq("owner_id", uid).order("criado_em", { ascending: false }).limit(50);
      falhou(error);
      return (data ?? []) as Atendimento[];
    },
    async familiares() {
      const { data, error } = await sb.from("familiares").select("id,nome,push,criado_em,visto_em").eq("owner_id", uid).order("criado_em");
      falhou(error);
      return (data ?? []) as Familiar[];
    },
    async criarFamiliar(nome, tokenHash) {
      const { data, error } = await sb.from("familiares").insert({ owner_id: uid, nome, token_hash: tokenHash }).select("id,nome,push,criado_em,visto_em").single();
      falhou(error);
      return data as Familiar;
    },
    async removerFamiliar(id) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return;
      falhou((await sb.from("familiares").delete().eq("owner_id", uid).eq("id", id)).error);
    },
    async recados(limite = 20) {
      const { data, error } = await sb.from("recados").select("id,autor,texto,criado_em,lido_em,resposta,respondido_em").eq("owner_id", uid).order("criado_em", { ascending: false }).limit(limite);
      falhou(error);
      return (data ?? []) as Recado[];
    },
    async criarRecado(autor, texto) {
      const { data, error } = await sb.from("recados").insert({ owner_id: uid, autor, texto }).select("id,autor,texto,criado_em,lido_em,resposta,respondido_em").single();
      falhou(error);
      return data as Recado;
    },
    async removerRecado(id) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return;
      falhou((await sb.from("recados").delete().eq("owner_id", uid).eq("id", id)).error);
    },
    async marcarRecadoLido(id) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return;
      falhou((await sb.from("recados").update({ lido_em: new Date().toISOString() }).eq("owner_id", uid).eq("id", id).is("lido_em", null)).error);
    },
    async responderRecado(id, resposta) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
      const agora = new Date().toISOString();
      const { data, error } = await sb.from("recados").update({ resposta, respondido_em: agora }).eq("owner_id", uid).eq("id", id).is("respondido_em", null).select("id,autor,texto,criado_em,lido_em,resposta,respondido_em").maybeSingle();
      falhou(error);
      return (data ?? null) as Recado | null;
    },
    async memorias() {
      const { data, error } = await sb.from("memorias").select("id,tipo,texto,busca,fonte,criado_em").eq("owner_id", uid).order("criado_em", { ascending: false }).limit(200);
      falhou(error);
      return (data ?? []) as Memoria[];
    },
    async criarMemoria(m) {
      const { data, error } = await sb.from("memorias").insert({ owner_id: uid, tipo: m.tipo, texto: m.texto, busca: m.busca ?? null, fonte: m.fonte }).select("id,tipo,texto,busca,fonte,criado_em").single();
      falhou(error);
      return data as Memoria;
    },
    async removerMemoria(id) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return;
      falhou((await sb.from("memorias").delete().eq("owner_id", uid).eq("id", id)).error);
    },
    async novidades(limite = 20) {
      const { data, error } = await sb.from("novidades").select("id,memoria_id,texto,fonte_nome,fonte_url,ligar,criado_em,contada_em").eq("owner_id", uid).order("criado_em", { ascending: false }).limit(limite);
      falhou(error);
      return (data ?? []) as Novidade[];
    },
    async criarNovidade(n) {
      const { data, error } = await sb.from("novidades").insert({ owner_id: uid, ...n }).select("id,memoria_id,texto,fonte_nome,fonte_url,ligar,criado_em,contada_em").single();
      falhou(error);
      return data as Novidade;
    },
    async marcarNovidadeContada(id) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return;
      falhou((await sb.from("novidades").update({ contada_em: new Date().toISOString() }).eq("owner_id", uid).eq("id", id).is("contada_em", null)).error);
    },
    async definirCanal(canal) {
      falhou((await sb.from("idosos").update({ canal }).eq("owner_id", uid)).error);
    },
    async ligacoesVoz(limite = 50) {
      const { data, error } = await sb.from("ligacoes_voz").select("*").eq("owner_id", uid).order("criado_em", { ascending: false }).limit(limite);
      falhou(error);
      return (data ?? []) as LigacaoVoz[];
    },
  };
}

export const supabaseAdmin: AdminStore = {
  async definirAssinatura(ownerId, a) {
    const { error } = await supabaseServico().from("assinaturas").upsert({ owner_id: ownerId, ...a, atualizado_em: new Date().toISOString() });
    falhou(error);
  },
  async excluirUsuario(ownerId) {
    const { error } = await supabaseServico().auth.admin.deleteUser(ownerId);
    falhou(error);
  },
  storeDoDono(ownerId) {
    return supabaseStore(supabaseServico(), ownerId);
  },
  async aparelhoPorToken(tokenHash) {
    if (!/^[0-9a-f]{64}$/.test(tokenHash)) return null;
    const { data, error } = await supabaseServico().from("aparelhos").select("id,owner_id,nome,aceite_em").eq("token_hash", tokenHash).maybeSingle();
    falhou(error);
    return data;
  },
  async atualizarAparelho(id, campos) {
    falhou((await supabaseServico().from("aparelhos").update(campos).eq("id", id)).error);
  },
  async donosComAparelho() {
    const { data, error } = await supabaseServico().from("aparelhos").select("owner_id").not("push", "is", null).not("aceite_em", "is", null);
    falhou(error);
    return [...new Set((data ?? []).map((d) => d.owner_id as string))];
  },
  async salvarChamada(ownerId, c) {
    falhou((await supabaseServico().from("chamadas").upsert({ owner_id: ownerId, ...c })).error);
  },
  async salvarTomada(ownerId, t) {
    falhou((await supabaseServico().from("tomadas").upsert({ owner_id: ownerId, ...t, atualizado_em: new Date().toISOString() })).error);
  },
  async familiarPorToken(tokenHash) {
    if (!/^[0-9a-f]{64}$/.test(tokenHash)) return null;
    const { data, error } = await supabaseServico().from("familiares").select("id,owner_id,nome").eq("token_hash", tokenHash).maybeSingle();
    falhou(error);
    return data;
  },
  async atualizarFamiliar(id, campos) {
    falhou((await supabaseServico().from("familiares").update(campos).eq("id", id)).error);
  },
  async registrarAcesso(evento, ownerId, ip) {
    await supabaseServico().from("registros_acesso").insert({ evento: evento.slice(0, 40), owner_id: ownerId, ip: ip.slice(0, 64) });
  },
  async criarAtendimento(ownerId, a) {
    const { data, error } = await supabaseServico()
      .from("atendimentos")
      .insert({ owner_id: ownerId, protocolo: novoProtocolo(), tipo: a.tipo, mensagem: a.mensagem, email: a.email ?? null })
      .select("id,protocolo,tipo,mensagem,status,resposta,criado_em")
      .single();
    falhou(error);
    return data as Atendimento;
  },
  async listarAtendimentos(status) {
    let q = supabaseServico().from("atendimentos").select("id,protocolo,tipo,mensagem,status,resposta,criado_em,email").order("criado_em", { ascending: false }).limit(100);
    if (status) q = q.eq("status", status);
    const { data, error } = await q;
    falhou(error);
    return (data ?? []) as (Atendimento & { email: string | null })[];
  },
  async responderAtendimento(id, resposta) {
    falhou((await supabaseServico().from("atendimentos").update({ resposta, status: "respondido", respondido_em: new Date().toISOString() }).eq("id", id)).error);
  },
  async painel() {
    const sb = supabaseServico();
    const desde = new Date(Date.now() - 7 * 864e5).toISOString();
    const conta = async (t: string) => (await sb.from(t).select("*", { count: "exact", head: true })).count ?? 0;
    const [perfis, idosos, ass, celulares, lig, atend, alertas, abertos] = await Promise.all([
      conta("perfis"),
      conta("idosos"),
      sb.from("assinaturas").select("plano,status"),
      sb.from("aparelhos").select("id", { count: "exact", head: true }).not("push", "is", null),
      sb.from("ligacoes").select("id", { count: "exact", head: true }).eq("teste", false).gte("inicio", desde),
      sb.from("ligacoes").select("id", { count: "exact", head: true }).eq("teste", false).eq("status", "atendida").gte("inicio", desde),
      sb.from("ligacoes").select("id", { count: "exact", head: true }).eq("teste", false).neq("nivel", "ok").gte("inicio", desde),
      sb.from("atendimentos").select("id", { count: "exact", head: true }).eq("status", "aberto"),
    ]);
    const lista = (ass.data ?? []) as Pick<Assinatura, "plano" | "status">[];
    return resumoPainel(perfis, idosos, lista, celulares.count ?? 0, lig.count ?? 0, atend.count ?? 0, alertas.count ?? 0, abertos.count ?? 0);
  },
  async config(chave) {
    const { data, error } = await supabaseServico().from("app_config").select("valor").eq("chave", chave).maybeSingle();
    falhou(error);
    return data?.valor ?? null;
  },
  async definirConfig(chave, valor) {
    falhou((await supabaseServico().from("app_config").upsert({ chave, valor, atualizado_em: new Date().toISOString() })).error);
  },  async donosComTelefone() {
    const { data, error } = await supabaseServico().from("idosos").select("owner_id").eq("canal", "telefone").neq("telefone", "");
    falhou(error);
    return (data ?? []).map((d) => d.owner_id as string);
  },
  async donoPorTelefone(telefone) {
    if (!/^55\d{10,11}$/.test(telefone)) return null;
    const { data, error } = await supabaseServico().from("idosos").select("owner_id").eq("telefone", telefone).eq("canal", "telefone").limit(2);
    falhou(error);
    // número repetido em duas famílias: não adivinha de quem é
    return data && data.length === 1 ? (data[0].owner_id as string) : null;
  },
  async criarVoz(ownerId, v) {
    const { data, error } = await supabaseServico().from("ligacoes_voz").insert({ owner_id: ownerId, ...v }).select("*").single();
    falhou(error);
    return data as LigacaoVoz;
  },
  async voz(id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    const { data, error } = await supabaseServico().from("ligacoes_voz").select("*").eq("id", id).maybeSingle();
    falhou(error);
    return (data as LigacaoVoz) ?? null;
  },
  async atualizarVoz(id, campos) {
    falhou((await supabaseServico().from("ligacoes_voz").update(campos).eq("id", id)).error);
  },

};

export function resumoPainel(contas: number, comPessoa: number, ass: Pick<Assinatura, "plano" | "status">[], celulares: number, lig: number, atend: number, alertas: number, abertos: number): PainelResumo {
  const assinaturas = { teste: 0, pendente: 0, ativa: 0, pausada: 0, cancelada: 0 } as PainelResumo["assinaturas"];
  const planos = { essencial: 0, familia: 0, cuidado: 0 } as PainelResumo["planos"];
  let mrr = 0;
  for (const a of ass) {
    assinaturas[a.status]++;
    if (a.status === "ativa") { planos[a.plano]++; mrr += PLANOS[a.plano].preco; }
  }
  return { contas, comPessoa, assinaturas, planos, mrr, celularesAtivos: celulares, ligacoes7d: lig, atendidas7d: atend, alertas7d: alertas, atendimentosAbertos: abertos };
}
