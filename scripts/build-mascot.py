"""
Reconstrói os assets do mascote a partir dos vídeos brutos em `reference/`.

Contexto: o mascote foi gerado por IA sobre fundo branco, e a mesma cena foi
processada por um removedor de fundo que a devolveu sobre preto — mas apagando o
celular da mão, por ser cinza claro. Ter o mesmo quadro sobre branco e sobre
preto permite calcular o alpha exato por diferença (difference matting), em vez
de chutar um limiar de cor:

    sobre_branco = C*a + 255*(1-a)
    sobre_preto  = C*a
    => a = 1 - (sobre_branco - sobre_preto) / 255

O celular é recuperado à parte: ele é o maior componente conectado onde o
recorte diz "fundo" mas o original diz "objeto".

Saídas em src/assets/:
    chameleon-stacked.mp4  cor em cima, máscara embaixo (H.264, tocado em tudo)
    chameleon-still.png    quadro único com transparência, usado como reserva

Uso:  python scripts/build-mascot.py
Requer: pip install numpy imageio-ffmpeg
"""

import subprocess
from collections import deque
from pathlib import Path

import imageio_ffmpeg
import numpy as np

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
ROOT = Path(__file__).resolve().parent.parent
SOBRE_BRANCO = ROOT / "reference/chameleon-source-white.mp4"
SOBRE_PRETO = ROOT / "reference/cutout-raw.mp4"
SAIDA_DIR = ROOT / "src/assets"
LADO = 1440
PISO_ALPHA = 0.06  # descarta o resíduo da sombra do chão sem endurecer a borda


def decodificar(caminho: Path) -> subprocess.Popen:
    return subprocess.Popen(
        [FFMPEG, "-loglevel", "error", "-i", str(caminho),
         "-vf", f"scale={LADO}:{LADO}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
        stdout=subprocess.PIPE,
    )


def ler_quadro(processo: subprocess.Popen) -> np.ndarray | None:
    bruto = processo.stdout.read(LADO * LADO * 3)
    if len(bruto) < LADO * LADO * 3:
        return None
    return np.frombuffer(bruto, np.uint8).reshape(LADO, LADO, 3).astype(np.float32)


def caixa_do_celular(branco: np.ndarray, preto: np.ndarray, margem: int = 40):
    """Maior componente conectado que o removedor apagou e não é a sombra."""
    apagado = (preto.max(axis=2) <= 16) & (branco.min(axis=2) < 235)
    ys, xs = np.nonzero(apagado)
    visto = np.zeros((LADO, LADO), bool)
    melhor = (0, None)

    for i in range(len(ys)):
        y0, x0 = ys[i], xs[i]
        if visto[y0, x0]:
            continue
        fila = deque([(y0, x0)])
        visto[y0, x0] = True
        n = 0
        y_min = y_max = y0
        x_min = x_max = x0
        while fila:
            y, x = fila.popleft()
            n += 1
            y_min, y_max = min(y_min, y), max(y_max, y)
            x_min, x_max = min(x_min, x), max(x_max, x)
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ny, nx = y + dy, x + dx
                if 0 <= ny < LADO and 0 <= nx < LADO and apagado[ny, nx] and not visto[ny, nx]:
                    visto[ny, nx] = True
                    fila.append((ny, nx))
        # a sombra do chão é larga e achatada; o celular é alto
        alto = (y_max - y_min) >= 0.6 * max(1, x_max - x_min)
        if alto and n > melhor[0]:
            melhor = (n, (x_min, y_min, x_max, y_max))

    n, caixa = melhor
    if caixa is None:
        raise SystemExit("celular não localizado — confira os vídeos de entrada")
    x0, y0, x1, y1 = caixa
    print(f"celular: {n}px  caixa=({x0},{y0})-({x1},{y1})")
    return (max(0, x0 - margem), max(0, y0 - margem),
            min(LADO - 1, x1 + margem), min(LADO - 1, y1 + margem))


def main() -> None:
    for arquivo in (SOBRE_BRANCO, SOBRE_PRETO):
        if not arquivo.exists():
            raise SystemExit(f"faltando: {arquivo}")

    pb, pp = decodificar(SOBRE_BRANCO), decodificar(SOBRE_PRETO)
    for _ in range(24):  # um segundo adiante, com a pose já estabilizada
        branco, preto = ler_quadro(pb), ler_quadro(pp)
    pb.kill()
    pp.kill()
    x0, y0, x1, y1 = caixa_do_celular(branco, preto)
    caixa = np.zeros((LADO, LADO), bool)
    caixa[y0:y1 + 1, x0:x1 + 1] = True

    SAIDA_DIR.mkdir(parents=True, exist_ok=True)
    empilhado = SAIDA_DIR / "chameleon-stacked.mp4"
    pb, pp = decodificar(SOBRE_BRANCO), decodificar(SOBRE_PRETO)
    codificador = subprocess.Popen(
        [FFMPEG, "-y", "-loglevel", "error",
         "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{LADO}x{LADO * 2}", "-r", "24", "-i", "-",
         "-vf", "scale=720:1440", "-c:v", "libx264", "-profile:v", "main", "-level", "4.0",
         "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "slow",
         "-movflags", "+faststart", "-an", str(empilhado)],
        stdin=subprocess.PIPE,
    )

    quadros = 0
    while True:
        branco, preto = ler_quadro(pb), ler_quadro(pp)
        if branco is None or preto is None:
            break
        alpha = 1.0 - (branco - preto).max(axis=2) / 255.0
        alpha = np.clip((alpha - PISO_ALPHA) / (1.0 - PISO_ALPHA), 0, 1)
        alpha = np.maximum(alpha, (caixa & (branco.min(axis=2) < 235)).astype(np.float32))
        a3 = alpha[..., None]
        cor = np.clip(np.where(a3 > 0.004, (branco - 255.0 * (1.0 - a3)) / np.maximum(a3, 1e-4), 0.0), 0, 255)
        mascara = np.repeat(a3 * 255.0, 3, axis=2)
        codificador.stdin.write(np.concatenate([cor, mascara], axis=0).astype(np.uint8).tobytes())
        quadros += 1

    codificador.stdin.close()
    codificador.wait()
    pb.kill()
    pp.kill()
    print(f"{empilhado.name}: {quadros} quadros, {empilhado.stat().st_size / 1024:.0f} KB")

    reserva = SAIDA_DIR / "chameleon-still.png"
    subprocess.run(
        [FFMPEG, "-y", "-loglevel", "error", "-ss", "1.0", "-i", str(empilhado),
         "-frames:v", "1",
         "-filter_complex", "[0:v]crop=720:720:0:0[c];[0:v]crop=720:720:0:720,format=gray[a];"
                            "[c][a]alphamerge,scale=860:860",
         "-pix_fmt", "rgba", str(reserva)],
        check=True,
    )
    print(f"{reserva.name}: {reserva.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
