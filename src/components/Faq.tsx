import { useState } from 'react';
import { Plus } from 'lucide-react';
import { BRAND } from '../brand';

export const QUESTIONS = [
  {
    q: "Quem faz site para marcenaria e loja de móveis planejados?",
    a: "A Narvi Business, de Resende - RJ (CNPJ 64.156.336/0001-20), cria sites para marcenarias, movelarias e lojas de móveis planejados de todo o Brasil. O site tem as fotos dos seus ambientes, botão de WhatsApp e ligação com o seu perfil do Google Maps, e você vê uma prévia grátis antes de decidir.",
  },
  {
    q: "Quanto custa o site para marcenaria da Narvi?",
    a: "A prévia é grátis. Se você aprovar, a implantação custa R$ 500, que pode ser dividida em 2x, e a mensalidade é de R$ 50 por mês, a partir do 2º mês. O pagamento é por Pix, depois do contrato assinado.",
  },
  {
    q: 'A prévia do site é grátis mesmo?',
    a: 'É. A gente monta o site com as fotos dos seus ambientes e as avaliações reais do seu Google e te manda o link. Você só paga se quiser colocar no ar.',
  },
  {
    q: 'Em quanto tempo o site da minha marcenaria fica pronto?',
    a: 'A prévia sai em até 2 horas no horário comercial. Depois que você aprova e assina o contrato, o site entra no ar em 1 dia útil.',
  },
  {
    q: 'O domínio fica no meu nome?',
    a: 'Fica. O .com.br é registrado no seu CPF ou CNPJ, no Registro.br. O site é seu.',
  },
  {
    q: 'Vou aparecer no Google?',
    a: 'O site é feito com os termos que as pessoas realmente buscam, como "móveis planejados" com o nome da sua cidade, e ligado ao seu perfil do Google Maps. Ninguém pode garantir o 1º lugar no Google, e a gente também não promete isso.',
  },
  {
    q: 'Vocês atendem fora do Rio de Janeiro?',
    a: 'Sim. A Narvi fica em Resende - RJ e atende marcenarias e lojas de móveis planejados de todo o Brasil, com tudo combinado pelo WhatsApp.',
  },
  {
    q: 'Como funciona o pagamento?',
    a: 'Contrato primeiro, depois Pix. A criação pode ser dividida em 2x e a mensalidade, que cobre os ajustes do dia a dia (foto nova, texto, telefone), só começa no 2º mês.',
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
