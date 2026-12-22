import { GroupCompany, Moeda, TotalPorMoeda } from '../types/estos';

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

// Data de referência do protótipo com o horário atual (YYYY-MM-DD HH:mm), usada nos registros de histórico
export function nowTimestamp(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${REFERENCE_TODAY} ${hh}:${mm}`;
}

export function formatCurrency(value: number, moeda: Moeda = 'BRL'): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: moeda,
  }).format(value);
}

// Moedas disponíveis para os itens da proposta. Não há conversão entre elas.
export const MOEDAS: Array<{ codigo: Moeda; nome: string; simbolo: string }> = [
  { codigo: 'BRL', nome: 'Real brasileiro', simbolo: 'R$' },
  { codigo: 'USD', nome: 'Dólar americano', simbolo: 'US$' },
  { codigo: 'EUR', nome: 'Euro', simbolo: '€' },
  { codigo: 'GBP', nome: 'Libra esterlina', simbolo: '£' },
];

/** Moeda do item; itens antigos, sem moeda, estão em reais. */
export const moedaDoItem = (item: { moeda?: Moeda }): Moeda => item.moeda ?? 'BRL';

export const simboloDaMoeda = (moeda: Moeda): string =>
  MOEDAS.find((m) => m.codigo === moeda)?.simbolo ?? moeda;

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

/** Lê uma data AAAA-MM-DD; devolve null se estiver vazia ou não existir no calendário. */
function lerDataISO(isoDate?: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((isoDate || '').trim());
  if (!m) return null;
  const [ano, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(ano, mes - 1, dia);
  if (d.getFullYear() !== ano || d.getMonth() !== mes - 1 || d.getDate() !== dia) return null;
  return d;
}

/**
 * Prazo da vigência em meses de calendário completos (sem divisão fixa por 30 dias).
 * A data de término é o último dia da vigência: 09/12/2026 a 08/11/2027 = 11 meses.
 * Devolve null se uma das datas estiver vazia/inválida ou se o término for anterior ao início.
 */
export function mesesDeVigencia(dataInicio?: string, dataTermino?: string): number | null {
  const inicio = lerDataISO(dataInicio);
  const termino = lerDataISO(dataTermino);
  if (!inicio || !termino || termino < inicio) return null;
  const limite = new Date(termino.getFullYear(), termino.getMonth(), termino.getDate() + 1);
  const aniversario = (meses: number) => {
    const alvo = new Date(inicio.getFullYear(), inicio.getMonth() + meses, 1);
    const ultimoDia = new Date(alvo.getFullYear(), alvo.getMonth() + 1, 0).getDate();
    return new Date(alvo.getFullYear(), alvo.getMonth(), Math.min(inicio.getDate(), ultimoDia));
  };
  let meses =
    (limite.getFullYear() - inicio.getFullYear()) * 12 + (limite.getMonth() - inicio.getMonth());
  if (aniversario(meses) > limite) meses -= 1;
  return Math.max(0, meses);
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

// D-92: empresas e coligadas oferecidas nos cadastros, na ordem definida pelo pedido.
export const EMPRESAS_DO_GRUPO: GroupCompany[] = [
  'Techscan Distribuidora',
  'Techscan Importadora',
  'Techscan Comércio',
  'Seabox',
  'EBCO',
  'LEDI',
];

// Nome exibido nas listas de escolha: a antiga "Techscan" aparece como anterior.
export const rotuloDaEmpresa = (e: GroupCompany): string => (e === 'Techscan' ? 'Techscan (anterior)' : e);

// Opções de um campo de empresa: a lista do grupo e, num registro antigo, o valor que ele já tem.
export const opcoesDeEmpresa = (atual?: GroupCompany | ''): GroupCompany[] =>
  atual && !EMPRESAS_DO_GRUPO.includes(atual) ? [...EMPRESAS_DO_GRUPO, atual] : EMPRESAS_DO_GRUPO;

// Opções dos filtros: a lista do grupo e as empresas antigas ainda presentes nos registros.
export const empresasParaFiltro = (usadas: GroupCompany[]): GroupCompany[] => [
  ...EMPRESAS_DO_GRUPO,
  ...Array.from(new Set(usadas)).filter((e) => !EMPRESAS_DO_GRUPO.includes(e)),
];

export const GROUP_COMPANIES: Record<GroupCompany, { razaoSocial: string; cnpj: string }> = {
  // D-92: razão social e CNPJ a informar
  'Techscan Distribuidora': { razaoSocial: 'Techscan Distribuidora', cnpj: 'A informar' },
  'Techscan Importadora': { razaoSocial: 'Techscan Importadora', cnpj: 'A informar' },
  'Techscan Comércio': { razaoSocial: 'Techscan Comércio', cnpj: 'A informar' },
  LEDI: { razaoSocial: 'LEDI', cnpj: 'A informar' },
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

type ItemComValor = { quantidade: number; valorUnitario: number; descontoPercentual: number; moeda?: Moeda };

/**
 * Totais da proposta agrupados por moeda, com os descontos dos itens e o desconto geral.
 * Moedas diferentes nunca são somadas. Sem itens, devolve R$ 0,00.
 */
export function totaisPorMoeda(itens: ItemComValor[], descontoGeralPercentual = 0): TotalPorMoeda[] {
  const totais = MOEDAS.map((m) => m.codigo)
    .filter((moeda) => itens.some((it) => moedaDoItem(it) === moeda))
    .map((moeda) => ({
      moeda,
      total: calculateProposalItemsTotal(
        itens.filter((it) => moedaDoItem(it) === moeda),
        descontoGeralPercentual
      ),
    }));
  return totais.length > 0 ? totais : [{ moeda: 'BRL', total: 0 }];
}

/** Total só dos itens em reais: é o valor numérico único usado pelo Jurídico (Valor total do contrato). */
export function totalEmReais(itens: ItemComValor[], descontoGeralPercentual = 0): number {
  return calculateProposalItemsTotal(
    itens.filter((it) => moedaDoItem(it) === 'BRL'),
    descontoGeralPercentual
  );
}

/** Totais por moeda em texto, separados por " · " (sem somar moedas diferentes). */
export function formatarTotaisPorMoeda(totais: TotalPorMoeda[]): string {
  return totais.map((t) => formatCurrency(t.total, t.moeda)).join(' · ');
}

/** Verdadeiro quando há valor em outra moeda além do real. */
export const temMoedaEstrangeira = (totais?: TotalPorMoeda[]): boolean =>
  !!totais && totais.some((t) => t.moeda !== 'BRL');

/** Totais de uma versão de proposta; versões antigas só têm o valor em reais. */
export const totaisDaVersao = (v: { valorTotal: number; totaisPorMoeda?: TotalPorMoeda[] }): TotalPorMoeda[] =>
  v.totaisPorMoeda && v.totaisPorMoeda.length > 0 ? v.totaisPorMoeda : [{ moeda: 'BRL', total: v.valorTotal }];

/**
 * Valores do contrato por moeda: o "Valor total" (em reais, editável pelo Jurídico) seguido dos
 * totais em outras moedas recebidos da proposta de origem. Nada é convertido ou somado.
 */
export const totaisDoContrato = (c: { valorTotal: number; totaisPorMoeda?: TotalPorMoeda[] }): TotalPorMoeda[] => [
  { moeda: 'BRL', total: c.valorTotal },
  ...(c.totaisPorMoeda || []).filter((t) => t.moeda !== 'BRL'),
];
