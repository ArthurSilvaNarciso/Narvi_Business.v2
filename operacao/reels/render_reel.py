#!/usr/bin/env python3
"""Renderiza um reel da Narvi (1080x1920, 30 fps, MP4 H.264 + trilha própria gerada aqui).

Uso:  python render_reel.py roteiro.json saida.mp4 [--quadros 0,3.5,9]
  --quadros só salva JPGs desses segundos (para conferir antes do vídeo inteiro).
Roteiro: {"cenas":[{"tipo":"gancho|dor|virada|conversa|passos|cta","dur":segundos,...}], "bpm":100}
Requer: playwright (chromium), numpy, ffmpeg.
"""
import json, os, subprocess, sys, wave
import numpy as np
from playwright.sync_api import sync_playwright

AQUI = os.path.dirname(os.path.abspath(__file__))
FPS, W, H = 30, 1080, 1920


def trilha(seg, caminho, bpm=100, sr=44100):
    """Trilha original (sem direitos de terceiros): pad suave + batida leve."""
    n = int(seg * sr); t = np.arange(n) / sr
    acordes = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]]  # Am F G Em
    beat = 60 / bpm; compasso = beat * 4
    pad = np.zeros(n)
    for i, ac in enumerate(acordes * int(seg // (compasso * 4) + 2)):
        a, b = int(i * compasso * sr), int((i + 1) * compasso * sr)
        if a >= n: break
        b = min(b, n); tt = t[a:b] - t[a]
        env = np.minimum(1, tt / 0.6) * np.minimum(1, (compasso - tt) / 0.6)
        for m in ac:
            f = 440 * 2 ** ((m - 69) / 12)
            pad[a:b] += env * (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2 * f * tt + 0.3)) / 3
    bat = np.zeros(n)
    for k in range(int(seg / beat) + 1):
        a = int(k * beat * sr)
        if a >= n: break
        L = min(int(0.25 * sr), n - a); tt = np.arange(L) / sr
        bat[a:a + L] += np.sin(2 * np.pi * (55 + 90 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 9) * 0.9  # kick
        h = int(a + beat / 2 * sr)
        if h + 2000 < n:
            bat[h:h + 2000] += np.random.default_rng(k).normal(0, 1, 2000) * np.exp(-np.arange(2000) / 300) * 0.12  # hat
    mix = 0.55 * pad + 0.5 * bat
    fade = np.minimum(1, np.minimum(t / 1.0, (seg - t) / 1.5))
    mix = mix * fade; mix = mix / (np.abs(mix).max() + 1e-9) * 0.5
    with wave.open(caminho, "w") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())


def main():
    roteiro, saida = sys.argv[1], sys.argv[2]
    spec = json.load(open(roteiro, encoding="utf-8"))
    quadros = None
    if "--quadros" in sys.argv:
        quadros = [float(x) for x in sys.argv[sys.argv.index("--quadros") + 1].split(",")]
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": W, "height": H})
        pg.add_init_script(f"window.SPEC = {json.dumps(spec, ensure_ascii=False)};")
        pg.goto("file://" + os.path.join(AQUI, "reel.html"))
        pg.wait_for_function("document.fonts.ready.then(()=>true)")
        pg.wait_for_timeout(500)
        dur = pg.evaluate("window.DURACAO")
        if quadros:
            for q in quadros:
                pg.evaluate(f"render({q})")
                nome = f"{os.path.splitext(saida)[0]}_{q:05.1f}s.jpg"
                pg.screenshot(path=nome, type="jpeg", quality=92); print(nome)
            b.close(); return
        tmp_v = saida + ".video.tmp.mp4"; tmp_a = saida + ".wav"
        ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(FPS),
                               "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "21",
                               "-pix_fmt", "yuv420p", "-movflags", "+faststart", tmp_v], stdin=subprocess.PIPE)
        total = int(dur * FPS)
        for i in range(total):
            pg.evaluate(f"render({i / FPS})")
            ff.stdin.write(pg.screenshot(type="jpeg", quality=92))
        ff.stdin.close(); ff.wait(); b.close()
        if ff.returncode != 0: sys.exit("ffmpeg falhou no vídeo")
    trilha(dur, tmp_a, spec.get("bpm", 100))
    tmp = saida + ".tmp.mp4"
    r = subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp_v, "-i", tmp_a, "-map", "0:v", "-map", "1:a",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "128k", "-shortest", tmp])
    if r.returncode != 0: sys.exit("ffmpeg falhou no áudio")
    os.replace(tmp, saida); os.remove(tmp_v); os.remove(tmp_a)
    print(f"OK {saida} · {dur:.1f}s · {os.path.getsize(saida) / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
