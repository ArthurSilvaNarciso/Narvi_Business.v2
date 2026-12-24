import Logo from './Logo';
import { NAV_ITEMS } from '../brand';

export default function Footer() {
  return (
    <footer className="bg-[#0A1220] py-12 sm:py-14 px-4 sm:px-6 md:px-12">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-8">
          <Logo />
          <nav className="flex flex-wrap gap-x-6 gap-y-3">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm text-white/70 hover:text-white transition-colors"
              >
                {item.label}
              </a>
            ))}
            <a
              href="/site-para-marcenaria/"
              className="text-sm text-white/70 hover:text-white transition-colors"
            >
              Site para marcenaria: o que precisa ter
            </a>
          </nav>
        </div>
        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
          <p className="text-xs sm:text-sm text-white/50">
            © {new Date().getFullYear()} narvi business. Todos os direitos reservados.
          </p>
          <div className="flex items-center gap-5">
            <p className="text-xs sm:text-sm text-white/50">CNPJ 64.156.336/0001-20</p>
            <a href="/admin" className="text-xs sm:text-sm text-white/40 hover:text-white transition-colors">
              Área do administrador
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
