/**
 * Jardim da semana: uma plantinha que ganha uma folha a cada dia de conversa com a Clara
 * e dá flor quando a semana fica completa. Incentivo carinhoso, sem cobrança.
 */
export function Jardim({ dias }: { dias: number }) {
  const n = Math.max(0, Math.min(7, dias));
  const caule = 22 + n * 13;
  const base = 150;
  const folhas = Array.from({ length: n }, (_, i) => ({ y: base - 18 - i * 13, lado: i % 2 === 0 ? -1 : 1 }));
  const frase =
    n === 0 ? "Converse com a Clara para a plantinha brotar." : n === 7 ? "Semana completa! Sua plantinha deu flor." : `${n} ${n === 1 ? "dia" : "dias"} de conversa esta semana. Ela está crescendo!`;
  return (
    <section aria-label="Seu jardim" className="mt-6 flex items-center gap-4 rounded-[26px] bg-surface p-5">
      <svg viewBox="0 0 120 190" width="96" height="152" role="img" aria-label={`Plantinha com ${n} folhas`} className="shrink-0">
        <path d={`M60 ${base} V${base - caule}`} stroke="#2f8f5b" strokeWidth="5" strokeLinecap="round" />
        {folhas.map((f, i) => (
          <g key={i} transform={`translate(${60 + f.lado * 15} ${f.y}) rotate(${f.lado * -28})`}>
            <ellipse rx="16" ry="7.5" fill={i % 2 ? "#13b06d" : "#2fcf8a"} />
            <path d="M-13 0H13" stroke="#0e7a4e" strokeWidth="1.2" strokeOpacity=".5" />
          </g>
        ))}
        {n === 7 && (
          <g transform={`translate(60 ${base - caule - 6})`}>
            {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-11" rx="7" ry="11" fill="#ff8f7a" transform={`rotate(${a})`} />)}
            <circle r="7" fill="#ffb938" />
          </g>
        )}
        <path d="M30 150 h60 l-8 36 h-44z" fill="#c96f4a" />
        <rect x="26" y="144" width="68" height="12" rx="4" fill="#b35d3b" />
      </svg>
      <div>
        <p className="font-display text-[24px] leading-tight font-[760]">Seu jardim</p>
        <p className="mt-1 text-[18px] leading-snug text-label-2">{frase}</p>
      </div>
    </section>
  );
}
