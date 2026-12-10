/**
 * Testes de banco: aplica a migração num Postgres real (tests/db/pg.sh)
 * e confirma que as regras RLS isolam cada família.
 * Rodar: npm run test:db
 */
import { readFileSync } from "node:fs";
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const A = "11111111-1111-1111-1111-111111111111";
const B = "22222222-2222-2222-2222-222222222222";
const admin = new Client({ host: "/tmp", port: 54329, user: "postgres", database: "postgres" });

async function como(user: string | null, fn: (c: Client) => Promise<unknown>) {
  await admin.query("begin");
  try {
    await admin.query(`set local role ${user ? "authenticated" : "anon"}`);
    await admin.query(`select set_config('request.jwt.claim.sub', $1, true)`, [user ?? ""]);
    return await fn(admin);
  } finally {
    await admin.query("rollback");
  }
}

beforeAll(async () => {
  await admin.connect();
  await admin.query("drop schema if exists public cascade; create schema public; drop schema if exists auth cascade;");
  for (const r of ["anon", "authenticated", "service_role"]) await admin.query(`drop role if exists ${r}`).catch(() => {});
  await admin.query(readFileSync("tests/db/supabase-stub.sql", "utf8"));
  await admin.query(readFileSync("supabase/migrations/0001_init.sql", "utf8"));
  await admin.query(
    `insert into auth.users (id,email,raw_user_meta_data) values ($1,'a@x.com','{"nome":"Ana","whatsapp":"5524999990000"}'),($2,'b@x.com','{"nome":"Bia","whatsapp":"<script>"}')`,
    [A, B],
  );
  await admin.query(`insert into public.ligacoes (owner_id,status,nivel,resumo) values ($1,'atendida','ok','ligação da Ana'),($2,'atendida','warn','ligação da Bia')`, [A, B]);
  await admin.query(`insert into public.consentimentos (owner_id,tipo,versao,aceito) values ($1,'termos','2026-12',true)`, [A]);
});
afterAll(async () => {
  await admin.end();
});

describe("cadastro (gatilho)", () => {
  it("cria perfil e assinatura de teste de 7 dias", async () => {
    const r = await admin.query("select p.nome, p.whatsapp, a.status, a.plano, a.teste_ate > now() + interval '6 days' as sete from perfis p join assinaturas a on a.owner_id=p.id where p.id=$1", [A]);
    expect(r.rows[0]).toEqual({ nome: "Ana", whatsapp: "5524999990000", status: "teste", plano: "familia", sete: true });
  });
  it("descarta WhatsApp inválido vindo do cadastro", async () => {
    const r = await admin.query("select whatsapp from perfis where id=$1", [B]);
    expect(r.rows[0].whatsapp).toBe("");
  });
});

describe("isolamento entre famílias (RLS)", () => {
  it("cada usuário só vê as próprias ligações", async () => {
    const r = (await como(A, (c) => c.query("select resumo from ligacoes"))) as { rows: { resumo: string }[] };
    expect(r.rows.map((x) => x.resumo)).toEqual(["ligação da Ana"]);
  });
  it("visitante sem login não vê nada", async () => {
    await expect(como(null, (c) => c.query("select * from ligacoes"))).rejects.toThrow(/permission denied/);
  });
  it("não consegue gravar dado em nome de outra pessoa", async () => {
    await expect(
      como(A, (c) => c.query(`insert into ligacoes (owner_id,status,nivel) values ($1,'atendida','ok')`, [B])),
    ).rejects.toThrow(/row-level security/);
  });
  it("não consegue alterar nem apagar ligação de outra pessoa", async () => {
    const up = (await como(A, (c) => c.query(`update ligacoes set resumo='hack' where owner_id=$1`, [B]))) as { rowCount: number };
    expect(up.rowCount).toBe(0);
    const del = (await como(A, (c) => c.query(`delete from ligacoes where owner_id=$1`, [B]))) as { rowCount: number };
    expect(del.rowCount).toBe(0);
  });
  it("consentimento registrado não pode ser alterado nem apagado", async () => {
    const up = (await como(A, (c) => c.query(`update consentimentos set aceito=false`))) as { rowCount: number };
    expect(up.rowCount).toBe(0);
    const del = (await como(A, (c) => c.query(`delete from consentimentos`))) as { rowCount: number };
    expect(del.rowCount).toBe(0);
  });
  it("usuário não consegue se dar assinatura ativa", async () => {
    const up = (await como(A, (c) => c.query(`update assinaturas set status='ativa'`))) as { rowCount: number };
    expect(up.rowCount).toBe(0);
    const C = "33333333-3333-3333-3333-333333333333";
    await admin.query(`insert into auth.users (id,email) values ($1,'c@x.com')`, [C]);
    await admin.query(`delete from assinaturas where owner_id=$1`, [C]);
    await expect(
      como(C, (c) => c.query(`insert into assinaturas (owner_id,status) values ($1,'ativa')`, [C])),
    ).rejects.toThrow(/row-level security/);
    await admin.query(`delete from auth.users where id=$1`, [C]);
  });
  it("regras de formato barram dados inválidos", async () => {
    await expect(
      como(A, (c) => c.query(`insert into contatos (owner_id,nome,whatsapp) values ($1,'Marta','123')`, [A])),
    ).rejects.toThrow(/check constraint/);
    await expect(
      como(A, (c) => c.query(`insert into ligacoes (owner_id,status,nivel) values ($1,'atendida','grave')`, [A])),
    ).rejects.toThrow(/check constraint/);
  });
});

describe("exclusão de conta (LGPD)", () => {
  it("apagar o usuário apaga todos os dados dele", async () => {
    await admin.query("delete from auth.users where id=$1", [B]);
    for (const t of ["perfis", "ligacoes", "assinaturas"]) {
      const col = t === "perfis" ? "id" : "owner_id";
      const r = await admin.query(`select count(*)::int n from ${t} where ${col}=$1`, [B]);
      expect(r.rows[0].n).toBe(0);
    }
  });
});
