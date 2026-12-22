import {
  CommercialItem,
  Contract,
  ContractAdjustment,
  LinhaDoReajuste,
  ModeloDoReajuste,
  TotalPorMoeda,
  ValoresAnterioresDoReajuste,
} from '../types/estos';
import { vendaDoItem } from './custosDaProposta';
import { formatCurrency, getContractDisplayCode, moedaDoItem, MOEDAS, totaisDoContrato } from './formatters';

// Gestão de Reajustes Contratuais (pedido de 18/12/2026). O reajuste é um processo do contrato original:
// documento (Proposta ou Ofício) → decisão do cliente → termo aditivo → assinatura → contrato atualizado.
// Nenhum índice, percentual ou periodicidade é presumido: tudo vem do contrato ou do que o usuário informa.

export const MODELOS_DO_REAJUSTE: ModeloDoReajuste[] = ['Proposta', 'Ofício'];

const arredondar = (v: number): number => Math.round(v * 100) / 100;

/** Reajuste previsto que ainda não tem processo (sem documento gerado). */
export const reajusteSemProcesso = (a: ContractAdjustment): boolean =>
  (a.situacao === 'Programado' || a.situacao === 'Pendente de análise') && !a.documentoGerado;

/** Processo encerrado: concluído na assinatura ou recusado pelo cliente. */
export const reajusteEncerrado = (a: ContractAdjustment): boolean =>
  a.situacao === 'Concluído' || a.situacao === 'Recusado pelo cliente';

/** Processo com documento gerado e ainda não encerrado. */
export const reajusteEmAndamento = (a: ContractAdjustment): boolean =>
  Boolean(a.documentoGerado) && !reajusteEncerrado(a);

/** O processo só começa com o contrato Vigente (a aprovação muda a situação do contrato). */
export const podeIniciarReajuste = (c: Pick<Contract, 'situacao'>): boolean => c.situacao === 'Vigente';

/** Data prevista do reajuste (o "próximo reajuste" registrado, ou a data-base). */
export const dataPrevistaDoReajuste = (a: ContractAdjustment): string => a.proximoReajuste || a.dataBase;

/**
 * Linhas sujeitas ao reajuste: os itens do contrato ou, sem itens, o valor total de cada moeda.
 * Os valores atuais vêm do contrato; o proposto começa igual ao atual (sem percentual).
 */
export function linhasDoContrato(c: Pick<Contract, 'itens' | 'valorTotal' | 'totaisPorMoeda'>): LinhaDoReajuste[] {
  const itens = (c.itens || []).filter((i) => i.descricao.trim() !== '');
  if (itens.length > 0) {
    return itens.map((i) => {
      const valor = arredondar(vendaDoItem(i));
      return {
        itemId: i.id,
        descricao: i.descricao,
        moeda: moedaDoItem(i),
        quantidade: i.quantidade,
        valorUnitarioAtual: i.valorUnitario,
        valorUnitarioProposto: i.valorUnitario,
        valorAtual: valor,
        valorProposto: valor,
      };
    });
  }
  return totaisDoContrato(c)
    .filter((t) => t.moeda === 'BRL' || t.total > 0)
    .map((t) => ({
      descricao: 'Valor total do contrato',
      moeda: t.moeda,
      valorAtual: t.total,
      valorProposto: t.total,
    }));
}

/** Aplica o percentual informado às linhas selecionadas (valor unitário do item, ou o total). */
export function aplicarPercentual(
  linhas: LinhaDoReajuste[],
  percentual: number,
  itens: CommercialItem[]
): LinhaDoReajuste[] {
  const fator = 1 + percentual / 100;
  return linhas.map((l) => {
    if (l.itemId && l.valorUnitarioAtual !== undefined) {
      const item = itens.find((i) => i.id === l.itemId);
      const unitario = arredondar(l.valorUnitarioAtual * fator);
      const proposto = item ? arredondar(vendaDoItem({ ...item, valorUnitario: unitario })) : arredondar(l.valorAtual * fator);
      return { ...l, valorUnitarioProposto: unitario, valorProposto: proposto };
    }
    return { ...l, valorProposto: arredondar(l.valorAtual * fator) };
  });
}

/** Soma por moeda de um dos valores das linhas (moedas diferentes nunca são somadas). */
export function totaisDasLinhas(linhas: LinhaDoReajuste[], campo: 'valorAtual' | 'valorProposto'): TotalPorMoeda[] {
  return MOEDAS.map((m) => m.codigo)
    .filter((moeda) => linhas.some((l) => l.moeda === moeda))
    .map((moeda) => ({
      moeda,
      total: arredondar(linhas.filter((l) => l.moeda === moeda).reduce((s, l) => s + l[campo], 0)),
    }));
}

export const formatarTotais = (totais: TotalPorMoeda[]): string =>
  totais.length > 0 ? totais.map((t) => formatCurrency(t.total, t.moeda)).join(' · ') : '—';

/** Próximo número do processo de reajuste do contrato ("Reajuste 01", "Reajuste 02"...). */
export function identificacaoDoReajuste(adjustmentsDoContrato: ContractAdjustment[]): string {
  const comProcesso = adjustmentsDoContrato.filter((a) => a.documentoGerado).length;
  return `Reajuste ${String(comProcesso + 1).padStart(2, '0')}`;
}

/** Nome do documento simulado (o protótipo não gera arquivo; os demais anexos seguem o mesmo padrão). */
export function nomeDoDocumentoDoReajuste(
  c: Contract,
  identificacao: string,
  modelo: ModeloDoReajuste
): string {
  const seq = identificacao.replace(/\D/g, '') || '01';
  return `${getContractDisplayCode(c)}_REAJ_${seq}_${modelo === 'Ofício' ? 'Oficio' : 'Proposta'}.pdf`;
}

/** Próximo número de termo aditivo do contrato ("1º Termo Aditivo", "2º Termo Aditivo"...). */
export const identificacaoDoProximoAditivo = (c: Pick<Contract, 'aditivos'>): string =>
  `${c.aditivos.length + 1}º Termo Aditivo`;

/** Soma meses a uma data AAAA-MM-DD, mantendo o dia quando ele existe no mês de destino. */
function somarMeses(data: string, meses: number): string {
  const [ano, mes, dia] = data.split('-').map(Number);
  const alvo = new Date(ano, mes - 1 + meses, 1);
  const ultimoDia = new Date(alvo.getFullYear(), alvo.getMonth() + 1, 0).getDate();
  alvo.setDate(Math.min(dia, ultimoDia));
  const p = (n: number) => String(n).padStart(2, '0');
  return `${alvo.getFullYear()}-${p(alvo.getMonth() + 1)}-${p(alvo.getDate())}`;
}

/**
 * Data do reajuste seguinte pela periodicidade cadastrada no contrato. Sem periodicidade definida
 * (ou "Sem reajuste"), não há próxima data: nada é presumido.
 */
export function proximaDataDeReajuste(
  dataBase: string,
  periodicidade: Contract['periodicidadeReajuste']
): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataBase || '')) return undefined;
  if (periodicidade === 'Anual') return somarMeses(dataBase, 12);
  if (periodicidade === 'Semestral') return somarMeses(dataBase, 6);
  return undefined;
}

/**
 * Valores do contrato depois do reajuste formalizado: itens com o novo valor unitário e totais
 * acrescidos da diferença de cada moeda. Sem itens, o total de cada moeda passa ao valor proposto.
 */
export function aplicarReajusteNoContrato(
  c: Contract,
  linhas: LinhaDoReajuste[]
): { itens: CommercialItem[]; valorTotal: number; totaisPorMoeda?: TotalPorMoeda[]; anteriores: ValoresAnterioresDoReajuste; resumo: string[] } {
  const anteriores: ValoresAnterioresDoReajuste = {
    valorTotal: c.valorTotal,
    totaisPorMoeda: c.totaisPorMoeda,
    itens: c.itens.map((i) => ({ id: i.id, descricao: i.descricao, moeda: moedaDoItem(i), valorUnitario: i.valorUnitario })),
  };
  const resumo: string[] = [];
  const diferenca = new Map<string, number>();
  const novoTotal = new Map<string, number>();

  const itens = c.itens.map((i) => {
    const linha = linhas.find((l) => l.itemId === i.id);
    if (!linha || linha.valorUnitarioProposto === undefined || linha.valorUnitarioProposto === i.valorUnitario) return i;
    resumo.push(
      `${i.descricao}: unitário ${formatCurrency(i.valorUnitario, moedaDoItem(i))} → ${formatCurrency(linha.valorUnitarioProposto, moedaDoItem(i))}`
    );
    diferenca.set(linha.moeda, (diferenca.get(linha.moeda) || 0) + (linha.valorProposto - linha.valorAtual));
    return { ...i, valorUnitario: linha.valorUnitarioProposto };
  });
  linhas.filter((l) => !l.itemId).forEach((l) => novoTotal.set(l.moeda, l.valorProposto));

  const totalDaMoeda = (moeda: string, atual: number): number =>
    novoTotal.has(moeda) ? novoTotal.get(moeda)! : arredondar(atual + (diferenca.get(moeda) || 0));

  const valorTotal = totalDaMoeda('BRL', c.valorTotal);
  if (valorTotal !== c.valorTotal) resumo.push(`Valor total: ${formatCurrency(c.valorTotal)} → ${formatCurrency(valorTotal)}`);
  const totaisPorMoeda = c.totaisPorMoeda?.map((t) => {
    const total = t.moeda === 'BRL' ? valorTotal : totalDaMoeda(t.moeda, t.total);
    if (t.moeda !== 'BRL' && total !== t.total)
      resumo.push(`Total em ${t.moeda}: ${formatCurrency(t.total, t.moeda)} → ${formatCurrency(total, t.moeda)}`);
    return { ...t, total };
  });
  return { itens, valorTotal, totaisPorMoeda, anteriores, resumo };
}
