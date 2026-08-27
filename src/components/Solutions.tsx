import { BarChart3, Cloud, Code2, Cpu, ShieldCheck, Smartphone } from 'lucide-react';
import { BRAND } from '../brand';

const SOLUTIONS = [
  {
    icon: Code2,
    title: 'Sistemas sob medida',
    text: 'Plataformas web e portais internos construídos para o seu processo, não para um template genérico.',
  },
  {
    icon: Smartphone,
    title: 'Aplicativos móveis',
    text: 'Apps iOS e Android com a mesma base de código, publicação nas lojas e manutenção contínua.',
  },
  {
    icon: BarChart3,
    title: 'Dados e BI',
    text: 'Painéis que respondem perguntas de negócio, com dados integrados de todas as suas fontes.',
  },
  {
    icon: Cpu,
    title: 'Automação e IA',
    text: 'Tarefas repetitivas automatizadas e agentes de IA integrados ao que você já usa no dia a dia.',
  },
  {
    icon: Cloud,
    title: 'Nuvem e infraestrutura',
    text: 'Migração, escala e redução de custo em AWS, Azure ou GCP, com monitoramento de verdade.',
  },
  {
    icon: ShieldCheck,
    title: 'Segurança e LGPD',
    text: 'Diagnóstico de vulnerabilidades, controle de acesso e adequação à LGPD sem travar a operação.',
  },
];

export default function Solutions() {
  return (
    <section
      id="solucoes"
      className="py-20 sm:py-28 px-4 sm:px-6 md:px-12"
      style={{ backgroundColor: BRAND.wash }}
    >
      <div className="max-w-6xl mx-auto">
        <div className="max-w-2xl mb-12 sm:mb-16">
          <span
            className="inline-block text-xs font-semibold tracking-[0.2em] uppercase mb-4"
            style={{ color: BRAND.deep }}
          >
            Soluções
          </span>
          <h2
            className="font-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-4"
            style={{ color: BRAND.navy }}
          >
            O que a gente constrói
          </h2>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
            Seis frentes que cobrem o ciclo completo — da primeira linha de código à operação
            monitorada. Você contrata só o que precisa.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {SOLUTIONS.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="group p-7 rounded-2xl bg-white border border-slate-200 hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
            >
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center mb-5 text-white transition-transform group-hover:scale-110"
                style={{ background: `linear-gradient(135deg, ${BRAND.green}, ${BRAND.deep})` }}
              >
                <Icon className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-lg mb-2" style={{ color: BRAND.navy }}>
                {title}
              </h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
