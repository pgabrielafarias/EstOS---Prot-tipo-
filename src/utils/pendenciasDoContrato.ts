import type {
  ContractComplementaryPending,
  ObligationDepartment,
  SituacaoDaPendenciaDoContrato,
} from '../types/estos';
import type { TomDoSelo } from '../components/ui/Selo';
import { daysUntil, hasValidDate } from './formatters';

// D-107: pendências do contrato direcionadas a qualquer departamento do EstOS, com prazo de resposta individual.

export const DEPARTAMENTOS_DO_ESTOS: ObligationDepartment[] = [
  'Jurídico',
  'Comercial',
  'Engenharia',
  'Operações',
  'Financeiro',
  'Suprimentos',
  'Controladoria',
];

// Janela própria das pendências: "Próxima do vencimento" a partir de 3 dias antes do prazo de resposta
export const JANELA_DA_PENDENCIA_DIAS = 3;

// Registros anteriores à D-107 não têm departamento: todos eram direcionados ao Comercial
export function departamentoDaPendencia(p: ContractComplementaryPending): ObligationDepartment {
  return p.departamento || 'Comercial';
}

export function situacaoDaPendencia(p: ContractComplementaryPending): SituacaoDaPendenciaDoContrato {
  if (p.resolvida) return 'Concluída';
  if (!p.prazoResposta || !hasValidDate(p.prazoResposta)) return 'Em andamento';
  const dias = daysUntil(p.prazoResposta);
  if (dias < 0) return 'Vencida';
  if (dias <= JANELA_DA_PENDENCIA_DIAS) return 'Próxima do vencimento';
  return 'Em andamento';
}

export const TOM_DA_PENDENCIA: Record<SituacaoDaPendenciaDoContrato, TomDoSelo> = {
  'Em andamento': 'marca',
  'Próxima do vencimento': 'atencao',
  Vencida: 'urgente',
  Concluída: 'bom',
};
