import { useEffect, useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import Logo from './Logo';
import { BRAND, NAV_ITEMS } from '../brand';

export default function Nav() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-colors duration-300 ${
          scrolled ? 'bg-white/95 backdrop-blur-md shadow-sm' : ''
        }`}
      >
        <nav className="flex items-center justify-between px-4 sm:px-6 md:px-12 py-4 sm:py-5">
          <Logo dark={scrolled} />

          <div className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={`px-4 py-1.5 text-sm font-medium rounded-full transition-colors ${
                  scrolled ? 'hover:bg-black/5' : 'bg-white hover:opacity-90'
                }`}
                style={{ color: scrolled ? BRAND.navy : BRAND.ink }}
              >
                {item.label}
              </a>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="flex items-center gap-2 px-4 py-2 sm:px-5 sm:py-2.5 rounded-full text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: BRAND.ink }}
            aria-label="Abrir menu"
          >
            <Menu className="w-4 h-4" />
            <span className="text-sm font-medium hidden sm:inline">Menu</span>
          </button>
        </nav>
      </header>

      <div
        className={`fixed inset-0 z-50 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          menuOpen ? 'visible' : 'invisible'
        }`}
      >
        <div
          onClick={() => setMenuOpen(false)}
          className={`absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-500 ${
            menuOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <div
          className={`absolute top-0 right-0 h-full w-full sm:w-[380px] bg-white transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            menuOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between px-6 py-5">
            <Logo dark />
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="flex items-center justify-center w-10 h-10 rounded-full text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: BRAND.ink }}
              aria-label="Fechar menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-col gap-2 px-6 pt-4">
            {NAV_ITEMS.map((item, i) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`px-6 py-4 text-lg font-semibold rounded-2xl transition-all duration-300 hover:brightness-95 ${
                  menuOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                }`}
                style={{
                  color: BRAND.ink,
                  backgroundColor: BRAND.wash,
                  border: '1px solid #CFF0E4',
                  transitionDelay: menuOpen ? `${150 + i * 60}ms` : '0ms',
                }}
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="absolute bottom-0 left-0 right-0 p-6">
            <a
              href="#contato"
              onClick={() => setMenuOpen(false)}
              className={`flex items-center justify-center gap-2 w-full py-4 rounded-full font-semibold text-base text-white transition-all duration-300 hover:scale-[1.02] ${
                menuOpen ? 'opacity-100' : 'opacity-0'
              }`}
              style={{ backgroundColor: BRAND.ink, transitionDelay: menuOpen ? '450ms' : '0ms' }}
            >
              Falar com a gente
              <ArrowRight className="w-5 h-5" />
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
