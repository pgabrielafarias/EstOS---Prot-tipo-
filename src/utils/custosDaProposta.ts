import { CommercialItem, CostComponent, GroupCompany, Moeda } from '../types/estos';
import { EMPRESAS_DO_GRUPO, moedaDoItem, totaisPorMoeda } from './formatters';

// Categorias sugeridas para os componentes de custo; o campo aceita qualquer outra.
export const CATEGORIAS_DE_CUSTO = [
  'Aquisição de equipamento',
  'Mão de obra',
  'Instalação',
  'Deslocamento',
  'Material',
  'Outros custos',
];

// D-92: mesma lista das empresas do grupo
export const COLIGADAS: GroupCompany[] = EMPRESAS_DO_GRUPO;

export const totalDoComponente = (c: Pick<CostComponent, 'quantidade' | 'valorUnitario'>): number =>
  (c.quantidade || 0) * (c.valorUnitario || 0);

// Valor de venda do item, com o desconto do próprio item (sem o desconto geral).
export const vendaDoItem = (it: Pick<CommercialItem, 'quantidade' | 'valorUnitario' | 'descontoPercentual'>): number =>
  it.quantidade * it.valorUnitario * (1 - (it.descontoPercentual || 0) / 100);

export const custoDoItem = (it: Pick<CommercialItem, 'custos'>): number =>
  (it.custos || []).reduce((acc, c) => acc + totalDoComponente(c), 0);

export interface ResumoFinanceiro {
  moeda: Moeda; // os custos de cada item estão na moeda do item
  venda: number;
  custo: number;
  resultado: number;
  margem: number | null; // null quando não há valor de venda
}

// Resumo por moeda: venda considera os descontos dos itens e o desconto geral, como o total da proposta.
// Os custos de cada item estão na moeda do item, então nada é somado entre moedas diferentes.
export const resumoFinanceiro = (itens: CommercialItem[], descontoGeralPercentual = 0): ResumoFinanceiro[] =>
  totaisPorMoeda(itens, descontoGeralPercentual).map(({ moeda, total: venda }) => {
    const custo = itens
      .filter((it) => moedaDoItem(it) === moeda)
      .reduce((acc, it) => acc + custoDoItem(it), 0);
    const resultado = venda - custo;
    return { moeda, venda, custo, resultado, margem: venda > 0 ? (resultado / venda) * 100 : null };
  });

// Coligadas participantes, derivadas dos itens, na ordem em que aparecem.
export const coligadasDosItens = (
  itens: CommercialItem[],
  padrao?: GroupCompany
): Array<{ coligada: GroupCompany; itens: CommercialItem[] }> => {
  const grupos = new Map<GroupCompany, CommercialItem[]>();
  itens.forEach((it) => {
    const coligada = it.coligada ?? padrao;
    if (!coligada) return;
    grupos.set(coligada, [...(grupos.get(coligada) || []), it]);
  });
  return Array.from(grupos, ([coligada, lista]) => ({ coligada, itens: lista }));
};

// Cópia dos itens com seus custos; itens antigos sem coligada assumem a empresa fornecedora da proposta,
// e itens antigos sem moeda ficam em BRL.
export const copiarItens = (itens: CommercialItem[], coligadaPadrao?: GroupCompany): CommercialItem[] =>
  itens.map((it) => ({
    ...it,
    moeda: moedaDoItem(it),
    ...(it.coligada || coligadaPadrao ? { coligada: it.coligada ?? coligadaPadrao } : {}),
    ...(it.custos ? { custos: it.custos.map((c) => ({ ...c })) } : {}),
    // D-91: etapas e garantia copiadas, para que uma versão não altere a outra
    ...(it.etapas ? { etapas: it.etapas.map((e) => ({ ...e })) } : {}),
    ...(it.garantia ? { garantia: { ...it.garantia } } : {}),
  }));

export const formatarMargem = (margem: number | null): string =>
  margem === null
    ? '—'
    : `${margem.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
