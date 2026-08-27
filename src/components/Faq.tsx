import { useState } from 'react';
import { Plus } from 'lucide-react';
import { BRAND } from '../brand';

const QUESTIONS = [
  {
    q: 'Vocês atendem empresas de qualquer porte?',
    a: 'Sim. Trabalhamos desde negócios com uma pessoa até operações com centenas de funcionários. O que muda é o escopo e o ritmo — o diagnóstico inicial define isso junto com você.',
  },
  {
    q: 'Quanto tempo leva até eu ver алguma coisa funcionando?',
    a: 'O primeiro entregável costuma sair em cerca de 15 dias. Não é um protótipo descartável: é uma parte real do sistema, já rodando, para você validar a direção antes de seguir.',
  },
  {
    q: 'Como funciona a cobrança?',
    a: 'Projetos fechados têm escopo e valor definidos antes de começar. Para evoluções contínuas trabalhamos com mensalidade, com horas acordadas e relatório do que foi entregue.',
  },
  {
    q: 'O código fica com vocês ou comigo?',
    a: 'Com você. Todo o código, a documentação e os acessos de infraestrutura são seus desde o primeiro dia, em repositório da sua empresa. Não prendemos ninguém por dependência técnica.',
  },
  {
    q: 'E se eu já tiver um sistema legado?',
    a: 'É o cenário mais comum. Avaliamos o que vale manter, o que vale integrar e o que vale reescrever, e fazemos a migração em etapas para a operação não parar.',
  },
];

export default function Faq() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" className="bg-white py-20 sm:py-28 px-4 sm:px-6 md:px-12">
      <div className="max-w-3xl mx-auto">
        <div className="mb-12 sm:mb-16">
          <span
            className="inline-block text-xs font-semibold tracking-[0.2em] uppercase mb-4"
            style={{ color: BRAND.deep }}
          >
            FAQ
          </span>
          <h2
            className="font-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight"
            style={{ color: BRAND.navy }}
          >
            Perguntas frequentes
          </h2>
        </div>

        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {QUESTIONS.map((item, i) => {
            const isOpen = open === i;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : i)}
                  aria-expanded={isOpen}
                  className="w-full flex items-start justify-between gap-6 py-6 text-left group"
                >
                  <span
                    className="font-semibold text-base sm:text-lg transition-colors"
                    style={{ color: isOpen ? BRAND.deep : BRAND.navy }}
                  >
                    {item.q}
                  </span>
                  <Plus
                    className={`w-5 h-5 shrink-0 mt-1 transition-transform duration-300 ${
                      isOpen ? 'rotate-45' : ''
                    }`}
                    style={{ color: BRAND.deep }}
                  />
                </button>
                <div
                  className="grid transition-all duration-300 ease-out"
                  style={{ gridTemplateRows: isOpen ? '1fr' : '0fr' }}
                >
                  <div className="overflow-hidden">
                    <p className="pb-6 pr-10 text-sm sm:text-base text-slate-600 leading-relaxed">
                      {item.a}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
