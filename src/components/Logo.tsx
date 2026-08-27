import mark from '../assets/narvi-mark.png';
import { BRAND } from '../brand';

type Props = { dark?: boolean; className?: string };

export default function Logo({ dark = false, className = '' }: Props) {
  return (
    <a href="#topo" className={`flex items-center gap-2.5 ${className}`}>
      <img src={mark} alt="" className="w-9 h-9 sm:w-10 sm:h-10 rounded-[22%] shrink-0" />
      <span className="leading-none" style={{ color: dark ? BRAND.navy : '#FFFFFF' }}>
        <span className="block font-display font-medium text-xl sm:text-2xl tracking-[0.02em]">
          NARVI
        </span>
        <span className="block font-display text-[9px] sm:text-[10px] tracking-[0.42em] mt-1">
          BUSINESS
        </span>
      </span>
      <span className="sr-only">narvi business — início</span>
    </a>
  );
}
