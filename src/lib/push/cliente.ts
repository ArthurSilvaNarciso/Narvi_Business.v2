/** Funções do navegador para ligar notificações (usadas no celular do idoso e no da família). */
export function chaveBytes(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const bin = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export type SuportePush = "ok" | "instalar-iphone" | "sem-suporte";

export function suportePush(): SuportePush {
  const nav = navigator as Navigator & { standalone?: boolean };
  const iphone = /iPhone|iPad|iPod/.test(nav.userAgent);
  const instalado = window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
  const suporta = "serviceWorker" in nav && "PushManager" in window && "Notification" in window;
  if (suporta) return "ok";
  return iphone && !instalado ? "instalar-iphone" : "sem-suporte";
}

export async function registroAtual() {
  const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  return { reg, sub: await reg.pushManager.getSubscription() };
}

export async function inscrever(chavePublica: string) {
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return { perm, sub: null };
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveBytes(chavePublica) }));
  return { perm, sub };
}

export async function enviarInscricao(url: string, sub: PushSubscription) {
  const j = sub.toJSON();
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ endpoint: j.endpoint, keys: j.keys }) });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erro ?? "Não foi possível ativar.");
}
