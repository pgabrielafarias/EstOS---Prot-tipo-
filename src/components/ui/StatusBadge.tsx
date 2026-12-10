import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileEdit,
  XCircle,
  Archive,
  Send,
} from 'lucide-react';

type Tone = 'green' | 'amber' | 'red' | 'blue' | 'slate';

const STATUS_TONE_MAP: Record<string, { tone: Tone; icon: React.ComponentType<{ className?: string }> }> = {
  // Entities
  Ativo: { tone: 'green', icon: CheckCircle2 },
  Inativo: { tone: 'slate', icon: Archive },
  'Em prospecção': { tone: 'blue', icon: Clock },

  // Proposals
  Rascunho: { tone: 'slate', icon: FileEdit },
  'Em elaboração': { tone: 'blue', icon: FileEdit },
  Enviada: { tone: 'blue', icon: Send },
  'Em negociação': { tone: 'amber', icon: Clock },
  Aprovada: { tone: 'green', icon: CheckCircle2 },
  Recusada: { tone: 'red', icon: XCircle },

  // Contracts
  'Solicitação pendente': { tone: 'amber', icon: Clock },
  'Pendente de assinatura': { tone: 'amber', icon: Clock },
  Vigente: { tone: 'green', icon: CheckCircle2 },
  'Em encerramento': { tone: 'amber', icon: AlertTriangle },
  Encerrado: { tone: 'slate', icon: Archive },

  // Adjustments & Obligations & Controlled Docs
  Programado: { tone: 'slate', icon: Clock },
  'Pendente de análise': { tone: 'amber', icon: Clock },
  'Em análise': { tone: 'blue', icon: Clock },
  'Em formalização': { tone: 'blue', icon: FileEdit },
  Concluído: { tone: 'green', icon: CheckCircle2 },
  Concluída: { tone: 'green', icon: CheckCircle2 },
  Pendente: { tone: 'amber', icon: Clock },
  'Em andamento': { tone: 'blue', icon: Clock },
  Atrasada: { tone: 'red', icon: AlertTriangle },
  'Próximo do vencimento': { tone: 'amber', icon: AlertTriangle },
  Vencido: { tone: 'red', icon: XCircle },
  'Pendente de atualização': { tone: 'amber', icon: AlertTriangle },
  Baixado: { tone: 'slate', icon: Archive },
  Cancelado: { tone: 'red', icon: XCircle },
  'Não aplicável': { tone: 'slate', icon: Archive },
  Formalizado: { tone: 'green', icon: CheckCircle2 },
  'Em assinatura': { tone: 'amber', icon: Clock },
  'Novo contrato': { tone: 'blue', icon: FileEdit },
  'Termo aditivo': { tone: 'blue', icon: FileEdit },
  Encerramento: { tone: 'amber', icon: AlertTriangle },
};

const TONE_CLASSES: Record<Tone, string> = {
  green: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  red: 'bg-red-50 text-red-800 border-red-200',
  blue: 'bg-blue-50 text-blue-800 border-blue-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

export const StatusBadge: React.FC<{ status: string; className?: string }> = ({ status, className = '' }) => {
  const config = STATUS_TONE_MAP[status] || { tone: 'slate' as Tone, icon: Clock };
  const Icon = config.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium rounded border whitespace-nowrap shrink-0 ${TONE_CLASSES[config.tone]} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{status}</span>
    </span>
  );
};
