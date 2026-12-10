"use client";

export function Imprimir() {
  return (
    <button onClick={() => window.print()} className="h-9 rounded-full px-3 text-[15px] font-semibold text-brand active:bg-brand-soft">
      Imprimir
    </button>
  );
}
