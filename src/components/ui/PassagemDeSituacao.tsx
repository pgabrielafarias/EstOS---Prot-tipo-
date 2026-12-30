import React from 'react';
import { ArrowRight } from 'lucide-react';
import { StatusBadge } from './StatusBadge';

/** De qual situação para qual, nas janelas que confirmam uma mudança sem volta. */
export const PassagemDeSituacao: React.FC<{ de: string; para: string }> = ({ de, para }) => (
  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
    <StatusBadge status={de} />
    <ArrowRight className="size-3.5" aria-label="passa para" />
    <StatusBadge status={para} />
    <span>Depois de confirmar, não é possível voltar.</span>
  </div>
);
