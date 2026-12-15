import { GroupCompany } from '../types/estos';

/** Data local do computador, no formato AAAA-MM-DD. */
export function hojeLocal(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/**
 * Data de hoje quando a página foi aberta: valor padrão de formulários e registros.
 * Os cálculos de prazo usam `daysUntil`, que lê a data do computador a cada chamada.
 */
export const REFERENCE_TODAY = hojeLocal();

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatDateBR(isoDate?: string): string {
  if (!isoDate) return '—';
  const clean = isoDate.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatDateTimeBR(isoDateTime?: string): string {
  if (!isoDateTime) return '—';
  if (isoDateTime.includes(' ')) {
    const [d, t] = isoDateTime.split(' ');
    return `${formatDateBR(d)} ${t}`;
  }
  return formatDateBR(isoDateTime);
}

export function hasValidDate(isoDate?: string): boolean {
  return Boolean(isoDate && /^\d{4}-\d{2}-\d{2}/.test(isoDate.trim()));
}

export function getContractDisplayCode(contract: {
  numero?: string;
  numeroSolicitacao?: string;
}): string {
  if (contract.numero && contract.numero.trim()) return contract.numero;
  if (contract.numeroSolicitacao && contract.numeroSolicitacao.trim()) {
    return contract.numeroSolicitacao;
  }
  return 'A definir';
}

export function daysUntil(targetDate: string, fromDate: string = hojeLocal()): number {
  if (!hasValidDate(targetDate)) return Number.POSITIVE_INFINITY;
  const start = new Date(fromDate + 'T00:00:00');
  const end = new Date(targetDate.slice(0, 10) + 'T00:00:00');
  const diffMs = end.getTime() - start.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function calculateProposalItemsTotal(
  itens: Array<{ quantidade: number; valorUnitario: number; descontoPercentual: number }>,
  descontoGeralPercentual = 0
): number {
  const subtotal = itens.reduce((acc, item) => {
    const bruto = item.quantidade * item.valorUnitario;
    const liquido = bruto * (1 - (item.descontoPercentual || 0) / 100);
    return acc + liquido;
  }, 0);
  return subtotal * (1 - (descontoGeralPercentual || 0) / 100);
}

export const GROUP_COMPANIES: Record<GroupCompany, { razaoSocial: string; cnpj: string }> = {
  EBCO: {
    razaoSocial: 'EBCO Engenharia e Sistemas Corporativos Ltda.',
    cnpj: '12.480.320/0001-45',
  },
  Techscan: {
    razaoSocial: 'Techscan Inspeção e Segurança Industrial S.A.',
    cnpj: '27.914.650/0001-18',
  },
  Seabox: {
    razaoSocial: 'Seabox Soluções Portuárias e Logística Ltda.',
    cnpj: '34.112.890/0001-92',
  },
};
