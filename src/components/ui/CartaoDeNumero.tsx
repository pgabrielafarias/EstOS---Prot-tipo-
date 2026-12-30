import React from 'react';
import { ArrowRight, type LucideIcon } from 'lucide-react';
import { TomDoSelo } from './Selo';

// Cartão de número (o Indicador do estOS-base, blocos/cartao.tsx): o rótulo em cima, o
// número grande, o apoio embaixo e o ícone à direita, num ladrilho no tom, que cresce com o
// cartão. O zero fica apagado. Clicável quando leva à lista que o compõe: o cartão inteiro é
// o botão, sobe um fio e mostra a seta.
const LADRILHO: Record<TomDoSelo, string> = {
  marca: 'bg-primary/10 text-primary',
  urgente: 'bg-urgente/10 text-urgente-forte',
  atencao: 'bg-atencao/10 text-atencao-forte',
  bom: 'bg-bom/10 text-bom-forte',
  neutro: 'bg-muted text-muted-foreground',
};

const VALOR: Record<TomDoSelo | 'padrao', string> = {
  padrao: 'text-foreground',
  marca: 'text-primary',
  urgente: 'text-urgente-forte',
  atencao: 'text-atencao-forte',
  bom: 'text-bom-forte',
  neutro: 'text-foreground',
};

const ATIVO: Record<TomDoSelo, string> = {
  marca: 'border-primary ring-4 ring-primary/15',
  urgente: 'border-urgente ring-4 ring-urgente/20',
  atencao: 'border-atencao ring-4 ring-atencao/25',
  bom: 'border-bom ring-4 ring-bom/20',
  neutro: 'border-primary ring-4 ring-primary/15',
};

interface CartaoDeNumeroProps {
  rotulo: React.ReactNode;
  valor: number | string;
  detalhe?: React.ReactNode;
  icone?: LucideIcon;
  /** Tom do ladrilho do ícone (e da borda quando ativo). */
  tom?: TomDoSelo;
  /** Cor do número: a forte de um tom, ou a padrão. */
  corDoValor?: TomDoSelo | 'padrao';
  onClick?: () => void;
  /** Quando o cartão é um filtro ligado. */
  ativo?: boolean;
  /** Marca escrita ao lado do rótulo quando ativo (ex.: "Ativo"). */
  marcaDeAtivo?: string;
  /** Mostra a seta ao passar o mouse (o cartão leva a outra lista). */
  seta?: boolean;
  /** Indicador principal da tela: o rótulo na largura toda e, embaixo, o número maior com o apoio e o ícone (Minhas Atividades, D-142). */
  destaque?: boolean;
  /** Explicação que aparece ao parar o mouse. */
  dica?: string;
  className?: string;
}

export const CartaoDeNumero: React.FC<CartaoDeNumeroProps> = ({
  rotulo,
  valor,
  detalhe,
  icone: Icone,
  tom = 'marca',
  corDoValor = 'padrao',
  onClick,
  ativo = false,
  marcaDeAtivo,
  seta = false,
  destaque = false,
  dica,
  className = '',
}) => {
  const zero = valor === 0 || valor === '0';
  const conteudo = destaque ? (
    <div className="flex h-full min-w-0 flex-1 flex-col justify-between gap-2">
      <p className="text-xs font-medium text-foreground @[9.75rem]:text-sm">{rotulo}</p>
      <div className="flex min-w-0 items-end gap-2">
        <span
          className={`text-4xl leading-none font-semibold tracking-tight tabular-nums ${zero ? 'text-muted-foreground' : VALOR[corDoValor]}`}
        >
          {valor}
        </span>
        {detalhe && <span className="min-w-0 text-xs leading-4 text-muted-foreground">{detalhe}</span>}
        {Icone && (
          <span aria-hidden="true" className={`ml-auto grid size-8 shrink-0 place-items-center rounded-xl ${LADRILHO[tom]}`}>
            <Icone className="size-4" />
          </span>
        )}
      </div>
    </div>
  ) : (
    <>
      <div className="flex min-w-0 flex-1 flex-col pr-3">
        <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground @[11rem]:text-sm">
          <span>{rotulo}</span>
          {ativo && marcaDeAtivo && <span className="text-xs font-semibold text-primary">{marcaDeAtivo}</span>}
        </p>
        <p
          className={`mt-2 text-xl leading-tight font-semibold tracking-tight break-words tabular-nums @[11rem]:text-2xl ${
            zero ? 'text-muted-foreground' : VALOR[corDoValor]
          }`}
        >
          {valor}
        </p>
        {(detalhe || seta) && (
          <div className="mt-1 flex min-w-0 items-center gap-1.5 text-xs leading-4 text-muted-foreground">
            {detalhe && <span className="min-w-0">{detalhe}</span>}
            {seta && (
              <ArrowRight
                className="ml-auto size-4 shrink-0 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100"
                aria-hidden="true"
              />
            )}
          </div>
        )}
      </div>
      {Icone && (
        <span
          aria-hidden="true"
          className={`hidden size-8 shrink-0 place-items-center rounded-xl transition-transform group-hover:scale-105 motion-reduce:transition-none @[11rem]:grid @[11rem]:size-10 @[17rem]:size-12 @[17rem]:rounded-2xl ${LADRILHO[tom]}`}
        >
          <Icone className="size-4 @[11rem]:size-5 @[17rem]:size-6" />
        </span>
      )}
    </>
  );

  const base = `group @container relative isolate flex h-full items-center overflow-hidden rounded-3xl border bg-card px-4 ${destaque ? 'py-4' : 'py-3.5'} text-left text-card-foreground shadow-cartao ${
    ativo ? ATIVO[tom] : 'border-border'
  } ${className}`;

  if (!onClick)
    return (
      <div className={base} title={dica}>
        {conteudo}
      </div>
    );

  return (
    <button
      type="button"
      onClick={onClick}
      title={dica}
      aria-pressed={marcaDeAtivo || destaque ? ativo : undefined}
      className={`${base} transition duration-200 outline-none hover:-translate-y-0.5 hover:shadow-cartao-alta focus-visible:ring-4 focus-visible:ring-primary/25 motion-reduce:hover:translate-y-0`}
    >
      {conteudo}
    </button>
  );
};
