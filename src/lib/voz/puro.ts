import { createHmac } from "node:crypto";

/** Funções puras da ligação telefônica (testadas em tests/unit). */

/** Assinatura que a Twilio manda em X-Twilio-Signature: HMAC-SHA1 da URL + parâmetros em ordem alfabética. */
export function assinaturaTwilio(url: string, params: Record<string, string>, token: string) {
  const dados = url + Object.keys(params).sort().map((k) => k + params[k]).join("");
  return createHmac("sha1", token).update(dados, "utf8").digest("base64");
}

/** "5524999998888" ou "(24) 99999-8888" → "+5524999998888". Só números brasileiros. */
export function e164(tel: string | null | undefined): string | null {
  const bruto = String(tel ?? "").trim();
  let d = bruto.replace(/\D/g, "");
  // com "+" na frente já vem o país: só aceita +55
  if (!bruto.startsWith("+") && (d.length === 10 || d.length === 11)) d = "55" + d;
  return /^55\d{10,11}$/.test(d) ? "+" + d : null;
}
/** "+5524999998888" → "5524999998888" (formato guardado no banco). */
export const semMais = (tel: string) => tel.replace(/^\+/, "");


/** "5524999998888" → "(24) 99999-8888" */
export const telFmt = (t: string) => {
  const d = t.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
  return d.length >= 10 ? `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}` : t;
};
