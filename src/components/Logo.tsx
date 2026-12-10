import { Clara } from "@/components/Clara";

/** Marca: o rosto da Clara + "tododia" em Archivo. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return <Clara size={size} />;
}

export function Logo() {
  return (
    <span className="font-display inline-flex items-center gap-2 text-[24px] leading-none font-[780]">
      <LogoMark size={30} />
      tododia
    </span>
  );
}
