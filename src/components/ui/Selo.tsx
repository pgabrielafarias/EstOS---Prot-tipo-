import React from 'react';

// Selo de situação (blocos/selo.tsx e tons.ts do estOS-base): a bolinha diz o tom, a
// palavra diz a situação. 24px de altura, pílula com contorno interno, texto de 12px peso
// 500. O neutro não tem bolinha.
export type TomDoSelo = 'urgente' | 'atencao' | 'bom' | 'marca' | 'neutro';

const CLASSES_DO_TOM: Record<TomDoSelo, { selo: string; bolinha?: string }> = {
  urgente: { selo: 'bg-urgente-suave text-urgente-forte ring-urgente/25', bolinha: 'bg-urgente' },
  atencao: { selo: 'bg-atencao-suave text-atencao-forte ring-atencao/25', bolinha: 'bg-atencao' },
  bom: { selo: 'bg-bom-suave text-bom-forte ring-bom/25', bolinha: 'bg-bom' },
  marca: { selo: 'bg-primary/10 text-primary ring-primary/20', bolinha: 'bg-primary' },
  neutro: { selo: 'bg-muted text-muted-foreground ring-border' },
};

interface SeloProps {
  tom?: TomDoSelo;
  className?: string;
  title?: string;
  children: React.ReactNode;
}

export const Selo: React.FC<SeloProps> = ({ tom = 'neutro', className = '', title, children }) => {
  const classes = CLASSES_DO_TOM[tom];
  return (
    <span
      title={title}
      className={`inline-flex h-6 max-w-full shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${classes.selo} ${className}`}
    >
      {classes.bolinha && <span className={`size-1.5 shrink-0 rounded-full ${classes.bolinha}`} aria-hidden="true" />}
      <span className="truncate">{children}</span>
    </span>
  );
};
