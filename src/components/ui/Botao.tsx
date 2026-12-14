import React from 'react';

// Botão do estOS-base (components/ui/button.tsx de lá): 40px, raio de 12px, ícone de 16px.
// Um principal por tela, com ícone. O LARANJA é a ação que a tela existe para fazer (só um
// por tela); o azul é o passo normal; o resto é contorno ou fantasma. Excluir é o vermelho
// claro, e o vermelho cheio (`urgente`) só confirma o que não se desfaz.
export type VarianteDoBotao =
  | 'principal'
  | 'laranja'
  | 'contorno'
  | 'secundario'
  | 'fantasma'
  | 'excluir'
  | 'urgente'
  | 'link';
export type TamanhoDoBotao = 'padrao' | 'grande' | 'pequeno';

const BASE =
  "inline-flex shrink-0 items-center justify-center rounded-xl border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition outline-none select-none focus-visible:ring-4 focus-visible:ring-ring/25 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-55 disabled:shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

const TAMANHOS: Record<TamanhoDoBotao, string> = {
  padrao: 'h-10 gap-1.5 px-4',
  grande: 'h-10 gap-2 px-4 font-semibold',
  pequeno: "h-8 gap-1 px-3 text-[13px] [&_svg:not([class*='size-'])]:size-3.5",
};

const VARIANTES: Record<VarianteDoBotao, string> = {
  principal: 'bg-primary font-semibold text-primary-foreground shadow-[0_8px_18px_-10px_var(--primary)] hover:brightness-110',
  laranja:
    'bg-atencao font-semibold text-white shadow-[0_8px_20px_-8px_var(--atencao)] hover:brightness-110 focus-visible:ring-atencao/30',
  contorno:
    'border-border bg-card text-foreground shadow-[0_1px_2px_rgb(15_30_60/0.05)] hover:bg-muted hover:text-foreground focus-visible:border-ring',
  secundario: 'bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)]',
  fantasma: 'text-foreground hover:bg-muted hover:text-foreground',
  excluir:
    'bg-urgente-suave font-semibold text-urgente-forte ring-1 ring-urgente/25 ring-inset hover:bg-urgente/15 focus-visible:ring-destructive/25',
  urgente:
    'bg-destructive font-semibold text-white shadow-[0_8px_20px_-10px_var(--destructive)] hover:brightness-110 focus-visible:ring-destructive/25',
  link: 'text-primary underline-offset-4 hover:underline active:scale-100 !h-auto !px-0',
};

export const classesDoBotao = (
  variante: VarianteDoBotao = 'principal',
  tamanho: TamanhoDoBotao = 'padrao',
  extra = ''
) => `${BASE} ${TAMANHOS[tamanho]} ${VARIANTES[variante]} ${extra}`.trim();

interface BotaoProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteDoBotao;
  tamanho?: TamanhoDoBotao;
}

export const Botao = React.forwardRef<HTMLButtonElement, BotaoProps>(
  ({ variante = 'principal', tamanho = 'padrao', className = '', type = 'button', ...props }, ref) => (
    <button ref={ref} type={type} className={classesDoBotao(variante, tamanho, className)} {...props} />
  )
);
Botao.displayName = 'Botao';
