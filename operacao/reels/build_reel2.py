#!/usr/bin/env python3
"""Reel v2 da Narvi: narração pt-BR + legenda palavra por palavra + trilha com ducking + motion (reel2.html).

Uso:  python build_reel2.py roteiro.json saida.mp4 [--quadros 1.0,4.2]
Roteiro: {"voz":"tts/pt_BR-faber-medium.onnx","velocidade":0.84,"bpm":124,
          "cenas":[{"tipo":"queda|titulo|busca|site|zap|lista|cta", "fala":"texto narrado", ...campos da cena}]}
A duração de cada cena sai da própria fala (+ folga). Saída: MP4 1080x1920, 30 fps, AAC, -14 LUFS.
Requer: piper-tts, playwright (chromium), numpy, ffmpeg.
"""
import json, os, re, subprocess, sys, wave
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
FPS, W, H, SR = 30, 1080, 1920, 44100


def ler_wav(p):
    with wave.open(p) as w:
        sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    if sr != SR:  # reamostra simples
        x = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x)
    return x


def grava_wav(p, x):
    x = np.clip(x, -1, 1)
    with wave.open(p, "w") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())


def narrar(texto, modelo, vel, tmp):
    subprocess.run([sys.executable, "-m", "piper", "-m", modelo, "--length-scale", str(vel), "--noise-scale", "0.7",
                    "--noise-w-scale", "1.0", "-f", tmp], input=texto.encode(), check=True, capture_output=True)
    x = ler_wav(tmp)
    env = np.convolve(np.abs(x), np.ones(441) / 441, "same"); fala = np.where(env > 0.02)[0]
    a, b = (fala[0], fala[-1]) if len(fala) else (0, len(x))
    return x[a:b + 1]


def tempos_palavras(texto, ini, fim):
    ws = [w for w in re.split(r"\s+", texto.strip()) if w]
    peso = [len(re.sub(r"[^\wÀ-ú]", "", w)) + 1.6 + (2.5 if re.search(r"[.,!?:]$", w) else 0) for w in ws]
    tot = sum(peso); t = ini; out = []
    for w, p in zip(ws, peso):
        d = (fim - ini) * p / tot
        out.append({"w": re.sub(r"[,.:;]$", "", w).upper(), "ini": round(t, 3), "fim": round(t + d, 3)}); t += d
    return out


def trilha(seg, cortes, impacto, bpm):
    n = int(seg * SR); t = np.arange(n) / SR; rng = np.random.default_rng(3)
    beat = 60 / bpm; mix = np.zeros(n)
    notas = [45, 45, 41, 43]  # A A F G (baixo)
    def put(a, sig, g=1.0):
        a = int(a * SR)
        if a >= n: return
        L = min(len(sig), n - a); mix[a:a + L] += g * sig[:L]
    tt = np.arange(int(0.5 * SR)) / SR
    kick = np.sin(2 * np.pi * (48 + 120 * np.exp(-tt * 28)) * tt) * np.exp(-tt * 7)
    clap = rng.normal(0, 1, len(tt)) * np.exp(-tt * 22) * 0.6
    hat = rng.normal(0, 1, 2200) * np.exp(-np.arange(2200) / 260) * 0.18
    inicio = impacto  # a batida entra no impacto (depois do gancho)
    k = 0
    while inicio + k * beat < seg:
        tb = inicio + k * beat
        put(tb, kick, 0.9 if k % 4 in (0, 2) else 0.0)
        if k % 4 in (1, 3): put(tb, clap, 0.55)
        put(tb + beat / 2, hat); put(tb, hat, 0.5)
        f = 440 * 2 ** ((notas[(k // 8) % 4] - 69) / 12)
        L = int(beat * SR * 0.95); ts = np.arange(L) / SR
        sub = np.tanh(2.2 * np.sin(2 * np.pi * f * ts)) * np.exp(-ts * 2.2) * 0.38
        put(tb, sub)
        if k % 2 == 0:  # arpejo
            fa = f * 4 * [1, 1.5, 2, 1.2][(k // 2) % 4]; La = int(0.18 * SR); ta = np.arange(La) / SR
            put(tb + beat / 4, np.sign(np.sin(2 * np.pi * fa * ta)) * np.exp(-ta * 18) * 0.07)
        k += 1
    # gancho: drone grave + riser até o impacto, depois boom
    a = int(impacto * SR); tr = t[:a]
    drone = (np.sin(2 * np.pi * 55 * tr) + 0.5 * np.sin(2 * np.pi * 82.4 * tr + np.sin(tr * 3))) * 0.22
    riser = rng.normal(0, 1, a) * np.linspace(0, 0.35, a) ** 2
    mix[:a] += drone + np.convolve(riser, np.ones(30) / 30, "same")
    tb = np.arange(int(1.6 * SR)) / SR
    put(impacto, np.sin(2 * np.pi * (35 + 60 * np.exp(-tb * 6)) * tb) * np.exp(-tb * 2.5) * 1.1 + rng.normal(0, 1, len(tb)) * np.exp(-tb * 9) * 0.4)
    # whoosh em cada troca de cena
    tw = np.arange(int(0.45 * SR)) / SR
    wh = np.convolve(rng.normal(0, 1, len(tw)), np.ones(60) / 60, "same") * np.sin(np.pi * tw / tw[-1]) ** 2 * 1.4
    for c in cortes: put(max(0, c - 0.22), wh, 0.8)
    fade = np.minimum(1, (seg - t) / 1.2); mix *= np.clip(fade, 0, 1)
    return mix / (np.abs(mix).max() + 1e-9) * 0.8


def main():
    rot, saida = sys.argv[1], sys.argv[2]
    spec = json.load(open(rot, encoding="utf-8"))
    modelo = os.path.join(AQUI, spec.get("voz", "tts/pt_BR-cadu-medium.onnx"))
    if not os.path.exists(modelo):  # baixa a voz pt-BR (Piper, licença aberta) na primeira vez
        os.makedirs(os.path.dirname(modelo), exist_ok=True)
        nome = os.path.basename(modelo).replace(".onnx", ""); voz = nome.split("-")[1]
        base = f"https://huggingface.co/rhasspy/piper-voices/resolve/main/pt/pt_BR/{voz}/medium/"
        for f in (nome + ".onnx", nome + ".onnx.json"):
            subprocess.run(["curl", "-sSL", "-m", "300", "-o", os.path.join(os.path.dirname(modelo), f), base + f], check=True)
    vel = spec.get("velocidade", 0.84); tmpd = saida + "_tmp"; os.makedirs(tmpd, exist_ok=True)
    tl, voz_partes, t = [], [], 0.0
    for i, c in enumerate(spec["cenas"]):
        x = narrar(c["fala"], modelo, c.get("velocidade", vel), f"{tmpd}/c{i}.wav") if c.get("fala") else np.zeros(0)
        lead = c.get("respiro", 0.12 if i else 0.25); d = max(c.get("min", 1.6), lead + len(x) / SR + c.get("folga", 0.28))
        voz_partes.append((t + lead, x))
        tl.append({"ini": round(t, 3), "fim": round(t + d, 3), "cena": c,
                   "palavras": tempos_palavras(c.get("legenda", c.get("fala", "")), t + lead, t + lead + len(x) / SR) if len(x) else []})
        t += d
    dur = t; n = int(dur * SR) + SR
    voz = np.zeros(n)
    for a, x in voz_partes: voz[int(a * SR):int(a * SR) + len(x)] += x
    grava_wav(f"{tmpd}/voz_crua.wav", voz / (np.abs(voz).max() + 1e-9) * 0.9)
    # voz de locutor de reel: tom um pouco mais alto e brilhante, compressão forte (mais "na cara"), presença e excitação
    fx = spec.get("voz_fx", "rubberband=pitch=1.07:formant=preserved,highpass=f=90,equalizer=f=200:t=q:w=1:g=2,"
                  "equalizer=f=3200:t=q:w=1.2:g=5,aexciter=amount=2:drive=6:freq=4500,"
                  "acompressor=threshold=-22dB:ratio=5:attack=4:release=80:makeup=7,alimiter=limit=0.95")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{tmpd}/voz_crua.wav", "-af", fx, "-ar", str(SR), "-ac", "1",
                    f"{tmpd}/voz.wav"], check=True)
    cortes = [c["ini"] for c in tl[1:]]
    grava_wav(f"{tmpd}/musica.wav", trilha(dur + 1, cortes, tl[0]["fim"], spec.get("bpm", 124)))
    json.dump(tl, open(f"{tmpd}/tl.json", "w"), ensure_ascii=False)

    from playwright.sync_api import sync_playwright
    quadros = None
    if "--quadros" in sys.argv:
        quadros = [float(q) for q in sys.argv[sys.argv.index("--quadros") + 1].split(",")]
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={"width": W, "height": H})
        pg.add_init_script(f"window.TL = {json.dumps(tl, ensure_ascii=False)};")
        pg.goto("file://" + os.path.join(AQUI, "reel2.html"))
        pg.wait_for_function("document.fonts.ready.then(()=>true)"); pg.wait_for_timeout(600)
        if quadros:
            for q in quadros:
                pg.evaluate(f"render({q})"); nome = f"{os.path.splitext(saida)[0]}_{q:05.1f}s.jpg"
                pg.screenshot(path=nome, type="jpeg", quality=90); print(nome)
            b.close(); return
        tv = f"{tmpd}/video.mp4"
        ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg",
                               "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", tv], stdin=subprocess.PIPE)
        for i in range(int(dur * FPS)):
            pg.evaluate(f"render({i / FPS})"); ff.stdin.write(pg.screenshot(type="jpeg", quality=90))
        ff.stdin.close(); ff.wait(); b.close()
        if ff.returncode: sys.exit("ffmpeg falhou no vídeo")
    # mixagem: música abaixa quando a voz entra (sidechain) e master em -14 LUFS / -1 dBTP
    fc = ("[1:a]volume=1.0,asplit=2[v1][v2];[2:a]volume=0.85[m];[m][v1]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=250[md];"
          "[md][v2]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1:LRA=9[a]")
    tmp = saida + ".tmp.mp4"
    r = subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tv, "-i", f"{tmpd}/voz.wav", "-i", f"{tmpd}/musica.wav",
                        "-filter_complex", fc, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
                        "-t", f"{dur:.2f}", "-movflags", "+faststart", tmp])
    if r.returncode: sys.exit("ffmpeg falhou no áudio")
    os.replace(tmp, saida); print(f"OK {saida} · {dur:.1f}s · {os.path.getsize(saida) / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
