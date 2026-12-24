import { useState } from 'react';
import { ArrowRight, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { BRAND } from '../brand';

const CHANNELS = [
  { icon: Mail, label: 'contato@narvibusiness.com' },
  { icon: Phone, label: 'WhatsApp (24) 93618-1868' },
  { icon: MapPin, label: 'Resende - RJ — atendimento remoto para todo o Brasil' },
  { icon: Clock, label: 'Seg a sex, 9h às 18h' },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Errors = { name?: string; email?: string; message?: string };

const FIELD =
  'w-full px-4 py-3 rounded-xl border bg-white text-slate-800 placeholder-slate-400 outline-none transition-colors';

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState(false);

  const update = (field: keyof typeof form, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const next: Errors = {};
    if (!form.name.trim()) next.name = 'Informe seu nome.';
    if (!EMAIL_RE.test(form.email.trim())) next.email = 'Informe um e-mail válido.';
    if (form.message.trim().length < 10) next.message = 'Conte um pouco mais — mínimo 10 caracteres.';
    setErrors(next);
    if (Object.keys(next).length === 0) setSent(true);
  };

  return (
    <section
      id="contato"
      className="py-20 sm:py-28 px-4 sm:px-6 md:px-12"
      style={{ background: `linear-gradient(to bottom, ${BRAND.mint} 0%, ${BRAND.deep} 100%)` }}
    >
      <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-10 lg:gap-16 items-start">
        <div>
          <span className="inline-block text-xs font-semibold tracking-[0.2em] uppercase mb-4 text-white/70">
            Contato
          </span>
          <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white mb-4">
            Vamos conversar sobre o seu projeto
          </h2>
          <p className="text-white/85 text-base sm:text-lg leading-relaxed mb-8 max-w-md">
            Conte o que está travando hoje. Respondemos em até um dia útil com uma primeira leitura
            do problema, sem compromisso.
          </p>

          <ul className="flex flex-col gap-4">
            {CHANNELS.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-3 text-white/90">
                <span className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </span>
                <span className="text-sm sm:text-base">{label}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl">
          {sent ? (
            <div className="text-center py-10">
              <h3 className="font-display text-2xl font-bold mb-2" style={{ color: BRAND.navy }}>
                Mensagem registrada
              </h3>
              <p className="text-slate-600 mb-6">
                Obrigado, {form.name.trim().split(' ')[0]}. Retornamos em até um dia útil.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSent(false);
                  setForm({ name: '', email: '', message: '' });
                }}
                className="text-sm font-semibold underline"
                style={{ color: BRAND.deep }}
              >
                Enviar outra mensagem
              </button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="flex flex-col gap-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium mb-1.5 text-slate-700">
                  Nome
                </label>
                <input
                  id="name"
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                  className={FIELD}
                  style={{ borderColor: errors.name ? '#DC2626' : '#E2E8F0' }}
                  placeholder="Como podemos te chamar?"
                />
                {errors.name && <p className="text-[13px] text-red-600 mt-1.5">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium mb-1.5 text-slate-700">
                  E-mail
                </label>
                <input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(e) => update('email', e.target.value)}
                  className={FIELD}
                  style={{ borderColor: errors.email ? '#DC2626' : '#E2E8F0' }}
                  placeholder="voce@empresa.com.br"
                />
                {errors.email && <p className="text-[13px] text-red-600 mt-1.5">{errors.email}</p>}
              </div>

              <div>
                <label htmlFor="message" className="block text-sm font-medium mb-1.5 text-slate-700">
                  Como podemos ajudar?
                </label>
                <textarea
                  id="message"
                  rows={4}
                  value={form.message}
                  onChange={(e) => update('message', e.target.value)}
                  className={`${FIELD} resize-none`}
                  style={{ borderColor: errors.message ? '#DC2626' : '#E2E8F0' }}
                  placeholder="Descreva rapidamente o desafio do seu negócio."
                />
                {errors.message && (
                  <p className="text-[13px] text-red-600 mt-1.5">{errors.message}</p>
                )}
              </div>

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 w-full py-4 rounded-full text-white font-semibold transition-transform hover:scale-[1.02]"
                style={{ backgroundColor: BRAND.ink }}
              >
                Enviar mensagem
                <ArrowRight className="w-5 h-5" />
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
