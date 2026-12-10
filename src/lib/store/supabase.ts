import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseServico } from "@/lib/supabase/server";
import type { Aparelho, Chamada, Ligacao, PushSub, Tomada } from "@/lib/types";
import type { AdminStore, Store } from "./types";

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
      const { data, error } = await sb.from("aparelhos").select("id,nome,push,criado_em,ativado_em,visto_em").eq("owner_id", uid).order("criado_em");
      falhou(error);
      return (data ?? []) as Aparelho[];
    },
    async criarAparelho(nome, tokenHash) {
      const { data, error } = await sb.from("aparelhos").insert({ owner_id: uid, nome, token_hash: tokenHash }).select("id,nome,push,criado_em,ativado_em,visto_em").single();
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
    const { data, error } = await supabaseServico().from("aparelhos").select("id,owner_id,nome").eq("token_hash", tokenHash).maybeSingle();
    falhou(error);
    return data;
  },
  async atualizarAparelho(id, campos) {
    falhou((await supabaseServico().from("aparelhos").update(campos).eq("id", id)).error);
  },
  async donosComAparelho() {
    const { data, error } = await supabaseServico().from("aparelhos").select("owner_id").not("push", "is", null);
    falhou(error);
    return [...new Set((data ?? []).map((d) => d.owner_id as string))];
  },
  async salvarChamada(ownerId, c) {
    falhou((await supabaseServico().from("chamadas").upsert({ owner_id: ownerId, ...c })).error);
  },
  async salvarTomada(ownerId, t) {
    falhou((await supabaseServico().from("tomadas").upsert({ owner_id: ownerId, ...t, atualizado_em: new Date().toISOString() })).error);
  },
  async config(chave) {
    const { data, error } = await supabaseServico().from("app_config").select("valor").eq("chave", chave).maybeSingle();
    falhou(error);
    return data?.valor ?? null;
  },
  async definirConfig(chave, valor) {
    falhou((await supabaseServico().from("app_config").upsert({ chave, valor, atualizado_em: new Date().toISOString() })).error);
  },
};
