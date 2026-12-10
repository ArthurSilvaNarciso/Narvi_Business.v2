import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export function hmacHex(secret: string, data: string) {
  return createHmac("sha256", secret).update(data).digest("hex");
}

export function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

export function hashSenha(senha: string, salt = randomBytes(16).toString("hex")) {
  const hash = scryptSync(senha, salt, 64).toString("hex");
  return { salt, hash };
}

export function confereSenha(senha: string, salt: string, hash: string) {
  const h = scryptSync(senha, salt, 64).toString("hex");
  return safeEqual(h, hash);
}

/** WhatsApp Cloud API: cabeçalho X-Hub-Signature-256 = "sha256=" + HMAC(app secret, corpo cru). */
export function verificaAssinaturaMeta(appSecret: string, corpo: string, cabecalho: string | null) {
  if (!appSecret || !cabecalho || !cabecalho.startsWith("sha256=")) return false;
  return safeEqual(cabecalho.slice(7), hmacHex(appSecret, corpo));
}

/**
 * Mercado Pago: cabeçalho x-signature = "ts=...,v1=..."
 * manifesto = "id:{data.id};request-id:{x-request-id};ts:{ts};"
 */
export function verificaAssinaturaMP(secret: string, xSignature: string | null, xRequestId: string | null, dataId: string) {
  if (!secret || !xSignature) return false;
  const partes = Object.fromEntries(
    xSignature.split(",").map((p) => {
      const [k, ...v] = p.trim().split("=");
      return [k, v.join("=")];
    }),
  );
  const ts = partes["ts"];
  const v1 = partes["v1"];
  if (!ts || !v1) return false;
  let manifesto = "";
  if (dataId) manifesto += `id:${dataId.toLowerCase()};`;
  if (xRequestId) manifesto += `request-id:${xRequestId};`;
  manifesto += `ts:${ts};`;
  return safeEqual(v1, hmacHex(secret, manifesto));
}

export function idAleatorio() {
  return randomBytes(12).toString("base64url");
}

export function hashIp(ip: string) {
  return createHmac("sha256", "tododia-ip").update(ip).digest("hex").slice(0, 24);
}

export function sha256Hex(texto: string) {
  return createHash("sha256").update(texto).digest("hex");
}

/** Token de 256 bits em base64url (43 caracteres), usado no link do celular do idoso. */
export function novoToken() {
  return randomBytes(32).toString("base64url");
}
export const tokenValido = (t: string) => /^[A-Za-z0-9_-]{43}$/.test(t);

/** Protocolo de atendimento legível: TD-AAAAMMDD-XXXXX */
export function novoProtocolo(agora = new Date()) {
  const alfa = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const b = randomBytes(5);
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(agora).replaceAll("-", "");
  return `TD-${ymd}-${[...b].map((x) => alfa[x % alfa.length]).join("")}`;
}
