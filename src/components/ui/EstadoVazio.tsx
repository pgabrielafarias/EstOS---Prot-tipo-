import React from 'react';
import { type LucideIcon } from 'lucide-react';

// Estado vazio (blocos/estado-vazio.tsx do estOS-base). O grande: o ícone num ladrilho de
// 48px em `muted`, o título e a frase centrados, e a ação embaixo. O compacto: numa linha
// só, para o bloco vazio entre vários.
interface EstadoVazioProps {
  titulo: React.ReactNode;
  descricao?: React.ReactNode;
  icone: LucideIcon;
  acao?: React.ReactNode;
  compacto?: boolean;
  /** Dentro de um cartão que já tem moldura. */
  semMoldura?: boolean;
}

const MOLDURA = 'rounded-3xl border border-border bg-card text-card-foreground shadow-cartao';

export const EstadoVazio: React.FC<EstadoVazioProps> = ({
  titulo,
  descricao,
  icone: Icone,
  acao,
  compacto = false,
  semMoldura = false,
}) => {
  const moldura = semMoldura ? '' : MOLDURA;

  if (compacto) {
    return (
      <div className={`flex items-center gap-3 px-5 py-4 ${moldura}`}>
        <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground">
          <Icone className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 text-sm">
          <p className="font-medium text-foreground">{titulo}</p>
          {descricao && <div className="text-muted-foreground">{descricao}</div>}
        </div>
        {acao && <div className="ml-auto shrink-0">{acao}</div>}
      </div>
    );
  }

  return (
    <div className={`flex flex-col items-center justify-center gap-3 px-6 py-12 text-center ${moldura}`}>
      <span className="grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
        <Icone className="size-5" aria-hidden="true" />
      </span>
      <div className="flex max-w-sm flex-col gap-1">
        <p className="font-semibold tracking-tight text-foreground">{titulo}</p>
        {descricao && <div className="text-sm text-balance text-muted-foreground">{descricao}</div>}
      </div>
      {acao && <div className="mt-1 flex flex-wrap items-center justify-center gap-2">{acao}</div>}
    </div>
  );
};
