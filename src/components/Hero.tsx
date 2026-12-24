import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import Mascot from './Mascot';
import { BRAND, HERO_GRADIENT } from '../brand';

export default function Hero() {
  const wordRef = useRef<HTMLDivElement>(null);
  const [scaleY, setScaleY] = useState(1);

  useLayoutEffect(() => {
    const el = wordRef.current;
    if (!el) return;

    const measure = () => {
      const height = el.offsetHeight;
      // Both can read 0 before the webfont swaps in or while the tab is hidden.
      if (height > 0 && window.innerHeight > 0) {
        setScaleY(Math.min((window.innerHeight / height) * 0.92, 6));
      }
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  useEffect(() => {
    if (!document.fonts) return;
    document.fonts.ready.then(() => window.dispatchEvent(new Event('resize')));
  }, []);

  return (
    <section
      id="topo"
      className="relative w-full h-screen overflow-hidden flex flex-col"
      style={{ background: HERO_GRADIENT }}
    >
      <div
        className="absolute inset-0 flex items-center justify-center pointer-events-none select-none"
        style={{
          WebkitMaskImage: 'linear-gradient(to bottom, black 42%, transparent 90%)',
          maskImage: 'linear-gradient(to bottom, black 42%, transparent 90%)',
        }}
      >
        <div
          ref={wordRef}
          className="font-display font-bold leading-none whitespace-nowrap"
          style={{
            color: '#FFFFFF',
            opacity: 0.17,
            fontSize: 'clamp(64px, 25vw, 420px)',
            letterSpacing: '0.01em',
            transform: `scale(1.04, ${scaleY})`,
          }}
        >
          NARVI
        </div>
      </div>

      <div
        className="absolute inset-0 flex items-center justify-center pointer-events-none"
        style={{ marginTop: 'calc(-11vh - 30px)' }}
      >
        <div className="w-[118vw] h-[80vh] sm:w-[68vw] sm:h-[68vh] md:w-[58vw] md:h-[74vh]">
          <Mascot />
        </div>
      </div>

      <div className="relative z-30 mt-auto pb-10 sm:pb-16 flex flex-col items-center text-center px-4">
        <h1 className="font-display text-white text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-3 max-w-3xl">
          Site para marcenaria e loja de móveis planejados
        </h1>
        <p className="text-white/85 text-sm sm:text-base md:text-lg mb-6 max-w-xl">
          Seus ambientes prontos, botão de WhatsApp e ligação com o Google Maps. A gente monta uma prévia grátis com as suas fotos antes de você decidir.
        </p>
        <a
          href="#contato"
          className="inline-flex items-center gap-2 px-7 py-3.5 sm:px-9 sm:py-4 rounded-full text-white font-semibold text-sm sm:text-base transition-all hover:scale-105 hover:shadow-lg"
          style={{ backgroundColor: BRAND.ink }}
        >
          Começar agora
          <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
        </a>
      </div>

      <a
        href="#sobre"
        aria-label="Ir para a próxima seção"
        className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 text-white/70 hover:text-white transition-colors"
      >
        <ChevronDown className="w-6 h-6 animate-bounce" />
      </a>
    </section>
  );
}
