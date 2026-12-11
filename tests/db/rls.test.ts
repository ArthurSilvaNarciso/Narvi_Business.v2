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
const admin = new Client({ host: "/tmp", port: Number(process.env.PGTEST_PORT ?? 54329), user: "postgres", database: "postgres" });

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
  await admin.query(readFileSync("supabase/migrations/0002_chamadas.sql", "utf8"));
  await admin.query(readFileSync("supabase/migrations/0004_cuidado.sql", "utf8"));
  await admin.query(readFileSync("supabase/migrations/0005_regras.sql", "utf8"));
  await admin.query(readFileSync("supabase/migrations/0006_recados.sql", "utf8"));
  await admin.query(readFileSync("supabase/migrations/0007_voz.sql", "utf8"));
  await admin.query(readFileSync("supabase/migrations/0008_respostas.sql", "utf8"));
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

describe("ligação pelo app (celular do idoso)", () => {
  const H = "a".repeat(64);
  beforeAll(async () => {
    await admin.query(`insert into aparelhos (owner_id,nome,token_hash,push) values ($1,'Celular da Lúcia',$2,'{"endpoint":"https://fcm.googleapis.com/x"}')`, [B, H]);
    await admin.query(`insert into chamadas (owner_id,dia,tentativas) values ($1,current_date,1)`, [B]);
  });
  it("segredos internos (chaves e senha do agendador) ficam invisíveis para usuários", async () => {
    const segredo = await admin.query("select valor from app_config where chave='cron_secret'");
    expect(segredo.rows[0].valor).toMatch(/^[0-9a-f]{48}$/);
    await expect(como(A, (c) => c.query("select * from app_config"))).rejects.toThrow(/permission denied/);
    await expect(como(null, (c) => c.query("select * from app_config"))).rejects.toThrow(/permission denied/);
  });
  it("ninguém vê nem apaga o celular de outra família", async () => {
    const r = (await como(A, (c) => c.query("select * from aparelhos"))) as { rows: unknown[] };
    expect(r.rows).toHaveLength(0);
    const d = (await como(A, (c) => c.query("delete from aparelhos"))) as { rowCount: number };
    expect(d.rowCount).toBe(0);
    await expect(como(null, (c) => c.query("select * from aparelhos"))).rejects.toThrow(/permission denied/);
  });
  it("usuário não consegue apontar o celular para outro canal de notificação", async () => {
    await expect(
      como(A, (c) => c.query(`insert into aparelhos (owner_id,nome,token_hash,push) values ($1,'x',$2,'{"endpoint":"https://evil"}')`, [A, "b".repeat(64)])),
    ).rejects.toThrow(/row-level security/);
    const up = (await como(B, (c) => c.query(`update aparelhos set push='{"endpoint":"https://evil"}'`))) as { rowCount: number };
    expect(up.rowCount).toBe(0);
  });
  it("controle das tentativas só é gravado pelo servidor", async () => {
    const r = (await como(B, (c) => c.query("select tentativas from chamadas"))) as { rows: { tentativas: number }[] };
    expect(r.rows[0].tentativas).toBe(1);
    await expect(como(B, (c) => c.query(`insert into chamadas (owner_id,dia,atendida) values ($1,current_date+1,true)`, [B]))).rejects.toThrow(/row-level security/);
    const up = (await como(B, (c) => c.query(`update chamadas set atendida=true`))) as { rowCount: number };
    expect(up.rowCount).toBe(0);
  });
  it("token do celular tem formato de hash", async () => {
    await expect(admin.query(`insert into aparelhos (owner_id,nome,token_hash) values ($1,'x','token-cru')`, [A])).rejects.toThrow(/check constraint/);
  });
});

describe("remédios e alertas da família", () => {
  it("remédio confirmado só é gravado pelo servidor, e cada família vê só o seu", async () => {
    await admin.query(`insert into tomadas (owner_id,dia,horario,nome,status) values ($1,current_date,'08:00','Losartana','tomou')`, [B]);
    const a = (await como(A, (c) => c.query("select * from tomadas"))) as { rows: unknown[] };
    expect(a.rows).toHaveLength(0);
    const b = (await como(B, (c) => c.query("select status from tomadas"))) as { rows: { status: string }[] };
    expect(b.rows[0].status).toBe("tomou");
    await expect(como(B, (c) => c.query(`insert into tomadas (owner_id,dia,horario,nome,status) values ($1,current_date,'09:00','X','tomou')`, [B]))).rejects.toThrow(/row-level security/);
    const up = (await como(B, (c) => c.query(`update tomadas set status='pulou'`))) as { rowCount: number };
    expect(up.rowCount).toBe(0);
  });
  it("alertas no celular: cada um só cadastra para si e só https", async () => {
    await como(A, (c) => c.query(`insert into familia_push (owner_id,endpoint,push) values ($1,'https://fcm.googleapis.com/a','{}')`, [A]));
    await expect(como(A, (c) => c.query(`insert into familia_push (owner_id,endpoint,push) values ($1,'https://fcm.googleapis.com/b','{}')`, [B]))).rejects.toThrow(/row-level security/);
    await expect(como(A, (c) => c.query(`insert into familia_push (owner_id,endpoint,push) values ($1,'http://interno/x','{}')`, [A]))).rejects.toThrow(/check constraint/);
    await admin.query(`insert into familia_push (owner_id,endpoint,push) values ($1,'https://fcm.googleapis.com/b','{}')`, [B]);
    const r = (await como(A, (c) => c.query("select endpoint from familia_push"))) as { rows: unknown[] };
    expect(r.rows).toHaveLength(0);
  });
});

describe("regras e leis", () => {
  it("registros de acesso (Marco Civil) ficam invisíveis para usuários", async () => {
    await admin.query(`insert into registros_acesso (owner_id,evento,ip) values ($1,'login','200.1.2.3')`, [A]);
    await expect(como(A, (c) => c.query("select * from registros_acesso"))).rejects.toThrow(/permission denied/);
    await expect(como(A, (c) => c.query(`insert into registros_acesso (owner_id,evento,ip) values ($1,'x','1')`, [A]))).rejects.toThrow(/permission denied/);
  });
  it("atendimento: dono lê o seu, não cria nem responde direto pelo banco", async () => {
    await admin.query(`insert into atendimentos (owner_id,protocolo,tipo,mensagem) values ($1,'TD-20261210-ABCDE','duvida','oi')`, [A]);
    const r = (await como(A, (c) => c.query("select protocolo from atendimentos"))) as { rows: { protocolo: string }[] };
    expect(r.rows.map((x) => x.protocolo)).toEqual(["TD-20261210-ABCDE"]);
    const b = (await como(B, (c) => c.query("select * from atendimentos"))) as { rows: unknown[] };
    expect(b.rows).toHaveLength(0);
    await expect(como(A, (c) => c.query(`insert into atendimentos (owner_id,protocolo,tipo,mensagem) values ($1,'TD-20261210-ZZZZZ','duvida','x')`, [A]))).rejects.toThrow(/row-level security/);
    const up = (await como(A, (c) => c.query(`update atendimentos set status='fechado', resposta='forjada'`))) as { rowCount: number };
    expect(up.rowCount).toBe(0);
    await expect(admin.query(`insert into atendimentos (owner_id,protocolo,tipo,mensagem) values ($1,'protocolo-ruim','duvida','x')`, [A])).rejects.toThrow(/check constraint/);
  });
  it("familiares: cada família só vê os seus e não liga notificação por conta própria", async () => {
    await admin.query(`insert into familiares (owner_id,nome,token_hash) values ($1,'Ricardo',$2)`, [B, "c".repeat(64)]);
    const a = (await como(A, (c) => c.query("select * from familiares"))) as { rows: unknown[] };
    expect(a.rows).toHaveLength(0);
    await expect(como(A, (c) => c.query(`insert into familiares (owner_id,nome,token_hash,push) values ($1,'x',$2,'{}')`, [A, "d".repeat(64)]))).rejects.toThrow(/row-level security/);
    const up = (await como(B, (c) => c.query(`update familiares set push='{"endpoint":"https://evil"}'`))) as { rowCount: number };
    expect(up.rowCount).toBe(0);
  });
  it("aceite da pessoa acompanhada é um tipo de consentimento válido e imutável", async () => {
    await como(A, (c) => c.query(`insert into consentimentos (owner_id,tipo,versao,aceito) values ($1,'aceite_idoso','2026-12',true)`, [A]));
    const up = (await como(A, (c) => c.query(`update consentimentos set aceito=false where tipo='aceite_idoso'`))) as { rowCount: number };
    expect(up.rowCount).toBe(0);
  });
});

describe("recados da família", () => {
  it("cada família só vê os seus recados e não marca como lido pelo banco", async () => {
    await admin.query(`insert into recados (owner_id,autor,texto) values ($1,'Bia','oi mãe')`, [B]);
    await como(A, (c) => c.query(`insert into recados (owner_id,autor,texto) values ($1,'Ana','bom dia')`, [A]));
    const a = (await como(A, (c) => c.query("select texto from recados"))) as { rows: { texto: string }[] };
    expect(a.rows.map((r) => r.texto)).toEqual([]); // transação desfeita: o recado da Ana não ficou
    await expect(como(A, (c) => c.query(`insert into recados (owner_id,autor,texto) values ($1,'Ana','x')`, [B]))).rejects.toThrow(/row-level security/);
    await expect(como(A, (c) => c.query(`insert into recados (owner_id,autor,texto,lido_em) values ($1,'Ana','x',now())`, [A]))).rejects.toThrow(/row-level security/);
    const up = (await como(B, (c) => c.query(`update recados set lido_em=now()`))) as { rowCount: number };
    expect(up.rowCount).toBe(0);
    const del = (await como(A, (c) => c.query(`delete from recados`))) as { rowCount: number };
    expect(del.rowCount).toBe(0);
    await expect(admin.query(`insert into recados (owner_id,autor,texto) values ($1,'Ana',$2)`, [A, "x".repeat(281)])).rejects.toThrow(/check constraint/);
  });

  it("a família não inventa a resposta da pessoa", async () => {
    await expect(como(A, (c) => c.query(`insert into recados (owner_id,autor,texto,resposta) values ($1,'Ana','x','Estou bem')`, [A]))).rejects.toThrow(/row-level security/);
    await expect(como(A, (c) => c.query(`insert into recados (owner_id,autor,texto,respondido_em) values ($1,'Ana','x',now())`, [A]))).rejects.toThrow(/row-level security/);
    await admin.query(`insert into recados (owner_id,autor,texto) values ($1,'Ana','oi pai')`, [A]);
    const up = (await como(A, (c) => c.query(`update recados set resposta='Estou bem'`))) as { rowCount: number };
    expect(up.rowCount).toBe(0);
    await expect(admin.query(`update recados set resposta=$1 where owner_id=$2`, ["x".repeat(81), A])).rejects.toThrow(/check constraint/);
  });
});

describe("ligação por telefone, memória e novidades", () => {
  it("estado das ligações telefônicas fica invisível para usuários", async () => {
    await admin.query(`insert into ligacoes_voz (owner_id,tipo) values ($1,'diaria')`, [B]);
    await expect(como(B, (c) => c.query("select * from ligacoes_voz"))).rejects.toThrow(/permission denied/);
    await expect(como(B, (c) => c.query(`insert into ligacoes_voz (owner_id,tipo) values ($1,'teste')`, [B]))).rejects.toThrow(/permission denied/);
    await expect(admin.query(`insert into ligacoes_voz (owner_id,tipo,call_sid) values ($1,'diaria','forjado')`, [B])).rejects.toThrow(/check constraint/);
  });
  it("memória: família anota, mas não finge que a Clara aprendeu; cada família só vê a sua", async () => {
    await admin.query(`insert into memorias (owner_id,tipo,texto,fonte) values ($1,'gosto','Gosta de sacolão','ligacao')`, [B]);
    const a = (await como(A, (c) => c.query("select * from memorias"))) as { rows: unknown[] };
    expect(a.rows).toHaveLength(0);
    await como(A, (c) => c.query(`insert into memorias (owner_id,tipo,texto,fonte) values ($1,'pessoa','Neto Pedrinho','familia')`, [A]));
    await expect(como(A, (c) => c.query(`insert into memorias (owner_id,tipo,texto,fonte) values ($1,'gosto','x y','ligacao')`, [A]))).rejects.toThrow(/row-level security/);
    await expect(como(A, (c) => c.query(`insert into memorias (owner_id,tipo,texto,fonte) values ($1,'gosto','x y','familia')`, [B]))).rejects.toThrow(/row-level security/);
    const up = (await como(B, (c) => c.query(`update memorias set texto='alterado'`))) as { rowCount: number };
    expect(up.rowCount).toBe(0);
  });
  it("novidades: só o servidor grava, sempre com fonte https", async () => {
    await expect(como(B, (c) => c.query(`insert into novidades (owner_id,texto,fonte_nome,fonte_url) values ($1,'Oferta inventada','x','https://x.com')`, [B]))).rejects.toThrow(/row-level security/);
    await expect(admin.query(`insert into novidades (owner_id,texto,fonte_nome,fonte_url) values ($1,'Oferta sem fonte segura','x','http://x.com')`, [B])).rejects.toThrow(/check constraint/);
    await admin.query(`insert into novidades (owner_id,texto,fonte_nome,fonte_url) values ($1,'Tomate em oferta no sacolão','Sacolão','https://sacolao.example')`, [B]);
    const b = (await como(B, (c) => c.query("select texto from novidades"))) as { rows: unknown[] };
    expect(b.rows).toHaveLength(1);
    const up = (await como(B, (c) => c.query(`update novidades set texto='forjada'`))) as { rowCount: number };
    expect(up.rowCount).toBe(0);
  });
});

describe("exclusão de conta (LGPD)", () => {
  it("apagar o usuário apaga todos os dados dele", async () => {
    await admin.query("delete from auth.users where id=$1", [B]);
    for (const t of ["perfis", "ligacoes", "assinaturas", "aparelhos", "chamadas", "tomadas", "familia_push", "atendimentos", "familiares", "recados", "memorias", "novidades", "ligacoes_voz"]) {
      const col = t === "perfis" ? "id" : "owner_id";
      const r = await admin.query(`select count(*)::int n from ${t} where ${col}=$1`, [B]);
      expect(r.rows[0].n).toBe(0);
    }
  });
});
