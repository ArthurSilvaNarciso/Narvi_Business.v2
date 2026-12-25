import { Compass, Gauge, HeartHandshake } from 'lucide-react';
import { BRAND } from '../brand';

const PILLARS = [
  {
    icon: Compass,
    title: 'Feito só para marcenaria e móveis planejados',
    text: 'A Narvi cria sites para marcenarias, movelarias e lojas de móveis planejados. Cada site mostra as fotos dos ambientes do cliente, tem botão de WhatsApp e é ligado ao perfil do Google Maps.',
  },
  {
    icon: Gauge,
    title: 'Você vê o site antes de pagar',
    text: 'A prévia é grátis e sai em até 2 horas no horário comercial. Depois do contrato assinado, o site entra no ar em 1 dia útil, com o domínio .com.br no seu CPF ou CNPJ.',
  },
  {
    icon: HeartHandshake,
    title: 'Preço claro e ajuda depois',
    text: 'A implantação custa R$ 500 (pode ser em 2x) e a mensalidade é de R$ 50 a partir do 2º mês. A mensalidade cobre os ajustes do dia a dia, como foto nova, texto e telefone.',
  },
];

const STATS = [
  { value: 'Grátis', label: 'prévia com as suas fotos' },
  { value: '2 h', label: 'para a prévia sair (horário comercial)' },
  { value: '1 dia útil', label: 'para o site entrar no ar após o contrato' },
];

export default function About() {
  return (
    <section id="sobre" className="bg-white py-20 sm:py-28 px-4 sm:px-6 md:px-12">
      <div className="max-w-6xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-start">
          <div>
            <span
              className="inline-block text-xs font-semibold tracking-[0.2em] uppercase mb-4"
              style={{ color: BRAND.deep }}
            >
              Sobre a narvi
            </span>
            <h2
              className="font-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-6"
              style={{ color: BRAND.navy }}
            >
              Sites para marcenarias e lojas de móveis planejados
            </h2>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed mb-4">
              A Narvi Business é uma empresa de Resende - RJ (CNPJ 64.156.336/0001-20) que cria
              sites para marcenarias, movelarias e lojas de móveis planejados de todo o Brasil. O
              atendimento é todo pelo WhatsApp.
            </p>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              O camaleão é o nosso símbolo: cada marcenaria tem o seu estilo, e o site se adapta às
              fotos, às cores e à cidade de cada cliente.
            </p>

            <div className="grid grid-cols-3 gap-4 sm:gap-6 mt-10 pt-8 border-t border-slate-200">
              {STATS.map((s) => (
                <div key={s.label}>
                  <div
                    className="font-display text-2xl sm:text-3xl md:text-4xl font-bold"
                    style={{ color: BRAND.deep }}
                  >
                    {s.value}
                  </div>
                  <div className="text-xs sm:text-sm text-slate-500 mt-1 leading-snug">
                    {s.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-4">
            {PILLARS.map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="flex gap-4 p-6 rounded-2xl border border-slate-200 hover:border-transparent hover:shadow-lg transition-all"
                style={{ backgroundColor: BRAND.wash }}
              >
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 text-white"
                  style={{ backgroundColor: BRAND.deep }}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg mb-1" style={{ color: BRAND.navy }}>
                    {title}
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
