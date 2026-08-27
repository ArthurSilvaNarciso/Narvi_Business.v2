import { Quote } from 'lucide-react';
import { BRAND } from '../brand';

const REVIEWS = [
  {
    quote:
      'Trocamos três planilhas e um sistema legado por uma plataforma só. O time inteiro parou de perder meio dia por semana com retrabalho.',
    name: 'Marina Alves',
    role: 'Diretora de Operações, Logística Verde',
  },
  {
    quote:
      'O que mais me surpreendeu foi o diagnóstico. Eles chegaram apontando um problema de processo que a gente nem tinha mapeado ainda.',
    name: 'Rafael TeixeIra',
    role: 'CEO, Grupo Meridiano',
  },
  {
    quote:
      'Entregaram o primeiro módulo em duas semanas e seguiram ajustando com a gente. Sem sumir depois que o contrato fechou.',
    name: 'Juliana Costa',
    role: 'Head de Tecnologia, Rede Vitta',
  },
];

export default function Testimonials() {
  return (
    <section
      id="depoimentos"
      className="py-20 sm:py-28 px-4 sm:px-6 md:px-12"
      style={{ background: `linear-gradient(160deg, ${BRAND.deep} 0%, ${BRAND.ink} 100%)` }}
    >
      <div className="max-w-6xl mx-auto">
        <div className="max-w-2xl mb-12 sm:mb-16">
          <span className="inline-block text-xs font-semibold tracking-[0.2em] uppercase mb-4 text-white/60">
            Depoimentos
          </span>
          <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white">
            Quem já trabalhou com a gente
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {REVIEWS.map((r) => (
            <figure
              key={r.name}
              className="flex flex-col p-7 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm"
            >
              <Quote className="w-8 h-8 mb-4 shrink-0" style={{ color: BRAND.mint }} />
              <blockquote className="text-white/90 text-sm sm:text-base leading-relaxed flex-1">
                {r.quote}
              </blockquote>
              <figcaption className="mt-6 pt-5 border-t border-white/15">
                <div className="font-semibold text-white">{r.name}</div>
                <div className="text-xs sm:text-sm text-white/60 mt-0.5">{r.role}</div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
