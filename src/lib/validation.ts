import { z } from "zod";

const texto = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use no máximo ${max} caracteres.`)
    // remove caracteres de controle (exceto quebra de linha)
    .transform((s) => s.replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, ""));

export const hora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Horário inválido.");

export const telefoneBR = z
  .string()
  .trim()
  .transform((s) => s.replace(/\D/g, ""))
  .transform((s) => (s.length === 10 || s.length === 11 ? "55" + s : s))
  .refine((s) => /^55\d{10,11}$/.test(s), "Informe um celular com DDD, ex.: (24) 99999-9999.");

export const email = z.string().trim().toLowerCase().email("E-mail inválido.").max(120);

export const senha = z
  .string()
  .min(8, "A senha precisa ter pelo menos 8 caracteres.")
  .max(72, "Senha longa demais.")
  .refine((s) => /[A-Za-z]/.test(s) && /\d/.test(s), "Use letras e números na senha.");

export const cadastroSchema = z.object({
  nome: texto(60).pipe(z.string().min(2, "Informe seu nome.")),
  email,
  whatsapp: telefoneBR,
  senha,
  termos: z.literal("on", { message: "É preciso aceitar os Termos e a Política de Privacidade." }),
});

export const loginSchema = z.object({ email, senha: z.string().min(1, "Informe a senha.").max(72) });

export const idosoSchema = z.object({
  nome: texto(60).pipe(z.string().min(2, "Informe o nome.")),
  apelido: texto(30),
  idade: z
    .union([z.literal(""), z.coerce.number().int().min(40, "Idade inválida.").max(120, "Idade inválida.")])
    .transform((v) => (v === "" ? null : v)),
  cidade: texto(50),
  telefone: z.union([z.literal(""), telefoneBR]),
  horario: hora,
  horario2: z.union([z.literal(""), hora]).optional().transform((v) => (v ? v : null)),
  gostos: texto(240),
});

export const remediosSchema = z
  .array(z.object({ nome: texto(50).pipe(z.string().min(1)), horario: hora }))
  .max(12, "Cadastre no máximo 12 remédios.");

export const contatoSchema = z.object({
  nome: texto(40).pipe(z.string().min(2, "Informe o nome.")),
  parentesco: texto(20),
  whatsapp: telefoneBR,
  recebe_whatsapp: z.boolean(),
});
export const contatosSchema = z.array(contatoSchema).min(1, "Cadastre pelo menos um contato.").max(3, "Até 3 contatos.");

export const falaSchema = z.object({ quem: z.enum(["clara", "idoso"]), texto: texto(600) });
export const conversaSchema = z.array(falaSchema).max(40, "Conversa longa demais.");

export const planoSchema = z.enum(["essencial", "familia", "cuidado"]);
