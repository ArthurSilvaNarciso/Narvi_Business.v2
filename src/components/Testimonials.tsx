import { ExternalLink } from 'lucide-react';
import { BRAND } from '../brand';

const CLIENTS = [
  {
    name: 'Independência Móveis Planejados',
    role: 'Site de móveis planejados · Valença - RJ',
    url: 'https://independenciaplanejados.com.br',
  },
  {
    name: 'Stay Móveis Artesanais',
    role: 'Site de móveis artesanais',
    url: 'https://staymoveisartesanais.com.br',
  },
  {
    name: 'Platore Movelaria',
    role: 'Catálogo virtual de movelaria',
    url: 'https://platoremovelaria.com.br',
  },
];

export default function Testimonials() {
  return (
    <section
      id="clientes"
      className="py-20 sm:py-28 px-4 sm:px-6 md:px-12"
      style={{ background: `linear-gradient(160deg, ${BRAND.deep} 0%, ${BRAND.ink} 100%)` }}
    >
      <div className="max-w-6xl mx-auto">
        <div className="max-w-2xl mb-12 sm:mb-16">
          <span className="inline-block text-xs font-semibold tracking-[0.2em] uppercase mb-4 text-white/60">
            Clientes
          </span>
          <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white">
            Sites que a gente colocou no ar
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {CLIENTS.map((c) => (
            <a
              key={c.name}
              href={c.url}
              target="_blank"
              rel="noopener"
              className="flex flex-col p-7 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm hover:bg-white/15 transition-colors"
            >
              <div className="font-semibold text-lg text-white">{c.name}</div>
              <div className="text-sm text-white/70 mt-1 flex-1">{c.role}</div>
              <div className="mt-6 pt-5 border-t border-white/15 flex items-center gap-2 text-sm" style={{ color: BRAND.mint }}>
                Ver o site no ar
                <ExternalLink className="w-4 h-4" />
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
