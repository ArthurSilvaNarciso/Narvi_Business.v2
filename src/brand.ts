export const BRAND = {
  mint: '#00FFA9',
  green: '#00C97F',
  deep: '#007A4D',
  ink: '#00402A',
  navy: '#0A1220',
  wash: '#F2FBF7',
} as const;

export const HERO_GRADIENT = `linear-gradient(to bottom, ${BRAND.mint} 0%, ${BRAND.deep} 100%)`;

export const NAV_ITEMS = [
  { label: 'Sobre', href: '#sobre' },
  { label: 'Soluções', href: '#solucoes' },
  { label: 'Depoimentos', href: '#depoimentos' },
  { label: 'FAQ', href: '#faq' },
  { label: 'Contato', href: '#contato' },
] as const;
