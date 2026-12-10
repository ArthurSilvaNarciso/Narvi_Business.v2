import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseServico } from "@/lib/supabase/server";
import type { Ligacao } from "@/lib/types";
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
      return data ? { ...data, horario: hm(data.horario) } : null;
    },
    async salvarIdoso(i) {
      const { data, error } = await sb.from("idosos").upsert({ ...i, owner_id: uid }, { onConflict: "owner_id" }).select("*").single();
      falhou(error);
      return { ...data, horario: hm(data.horario) };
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
};
