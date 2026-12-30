import type {
  AttachmentFile,
  Contract,
  ContractComplementaryPending,
  HistoryLog,
  ObligationDepartment,
  SituacaoDaPendenciaDoContrato,
} from '../types/estos';
import type { TomDoSelo } from '../components/ui/Selo';
import { daysUntil, hasValidDate } from './formatters';
import { contratoDeSuprimentos } from './validacaoDeMinuta';

// D-107: pendências do contrato direcionadas a qualquer departamento do EstOS, com prazo de resposta individual.

export const DEPARTAMENTOS_DO_ESTOS: ObligationDepartment[] = [
  'Jurídico',
  'Comercial',
  'Engenharia',
  'Operações',
  'Financeiro',
  'Suprimentos',
  'Controladoria',
  // D-130
  'Faturamento',
  'PCM',
  'Manutenção',
  'Segurança do Trabalho',
  'Qualidade',
  'DHO',
  'TI',
];

/**
 * D-128: no contrato de Suprimentos a pendência não vai ao Jurídico, que recebe o que precisa pelo encaminhamento da
 * minuta (a mesma regra das obrigações desses contratos).
 */
export const departamentosDaPendencia = (c: Pick<Contract, 'gestao'>): ObligationDepartment[] =>
  contratoDeSuprimentos(c) ? DEPARTAMENTOS_DO_ESTOS.filter((d) => d !== 'Jurídico') : DEPARTAMENTOS_DO_ESTOS;

// Janela própria das pendências: "Próxima do vencimento" a partir de 3 dias antes do prazo de resposta
export const JANELA_DA_PENDENCIA_DIAS = 3;

// Registros anteriores à D-107 não têm departamento: todos eram direcionados ao Comercial
export function departamentoDaPendencia(p: ContractComplementaryPending): ObligationDepartment {
  return p.departamento || 'Comercial';
}

/** D-135: documentos da resposta registrada num evento do histórico do contrato. */
export const anexosDoEvento = (c: Pick<Contract, 'pendenciasComercial'>, evento: HistoryLog): AttachmentFile[] =>
  evento.anexoIds
    ? (c.pendenciasComercial ?? []).flatMap((p) => p.anexos ?? []).filter((f) => evento.anexoIds!.includes(f.id))
    : [];

export function situacaoDaPendencia(p: ContractComplementaryPending): SituacaoDaPendenciaDoContrato {
  if (p.resolvida) return 'Concluída';
  if (!p.prazoResposta || !hasValidDate(p.prazoResposta)) return 'Pendente';
  const dias = daysUntil(p.prazoResposta);
  if (dias < 0) return 'Vencida';
  if (dias <= JANELA_DA_PENDENCIA_DIAS) return 'Próxima do vencimento';
  return 'Pendente'; // D-135: aguardando atendimento
}

export const TOM_DA_PENDENCIA: Record<SituacaoDaPendenciaDoContrato, TomDoSelo> = {
  Pendente: 'atencao',
  'Próxima do vencimento': 'atencao',
  Vencida: 'urgente',
  Concluída: 'bom',
};
