import type {
  AlteracoesDoApostilamento,
  Apostilamento,
  AttachmentFile,
  Contract,
  ContractAdjustment,
  DadosDoApostilamento,
  LinhaDoReajuste,
  SituacaoDoApostilamento,
  ValoresAnterioresDoReajuste,
} from '../types/estos';
import { formatCurrency, formatDateBR, hasValidDate, totaisDoContrato } from './formatters';
import { valorMensalComNovoValor } from './formalizacaoDoAditivo';
import { aplicarReajusteNoContrato, apostilamentoDoReajuste, linhasDoContrato } from './reajustes';

// D-130: apostilamento, o instrumento que o cliente (em geral, órgão público) encaminha para formalizar o reajuste
// aprovado. Só três situações, cada uma mudada por uma ação própria: receber o documento e enviar o encaminhamento.

export const ETAPAS_DO_APOSTILAMENTO: SituacaoDoApostilamento[] = [
  'Aguardando apostilamento',
  'Atualização pendente',
  'Concluído',
];

/** Próximo número de apostilamento do contrato ("1º Apostilamento"...). */
export const identificacaoDoProximoApostilamento = (c: Pick<Contract, 'apostilamentos'>): string =>
  `${(c.apostilamentos?.length ?? 0) + 1}º Apostilamento`;

/** Documentos anexados na confirmação do recebimento, guardados nos Arquivos do contrato. */
export const documentosDoApostilamento = (c: Pick<Contract, 'arquivos'>, apostilamentoId: string): AttachmentFile[] =>
  c.arquivos.filter((f) => f.apostilamentoId === apostilamentoId);

/** Falta cadastrar as alterações ou enviar o encaminhamento: ainda pode ser corrigido. */
export const podeCadastrarAlteracoes = (a: Pick<Apostilamento, 'situacao'>): boolean => a.situacao === 'Atualização pendente';

/** O encaminhamento, que conclui o apostilamento, só é liberado com as alterações cadastradas. */
export const podeEncaminharApostilamento = (a: Pick<Apostilamento, 'situacao' | 'alteracoes'>): boolean =>
  a.situacao === 'Atualização pendente' && Boolean(a.alteracoes);

const arredondar = (v: number): number => Math.round(v * 100) / 100;

/**
 * Contrato sem o efeito das alterações já cadastradas por este apostilamento. Serve para corrigir o cadastro antes do
 * encaminhamento sem reajustar duas vezes; o que outro processo mudou no contrato continua valendo.
 */
export function contratoSemAsAlteracoes(c: Contract, alteracoes?: AlteracoesDoApostilamento): Contract {
  if (!alteracoes) return c;
  const diferenca = new Map<string, number>();
  const descontar = (l: LinhaDoReajuste) =>
    diferenca.set(l.moeda, (diferenca.get(l.moeda) || 0) + (l.valorProposto - l.valorAtual));
  const itens = c.itens.map((i) => {
    const linha = alteracoes.linhas.find((l) => l.itemId === i.id);
    if (!linha || linha.valorUnitarioAtual === undefined || linha.valorUnitarioProposto !== i.valorUnitario) return i;
    descontar(linha);
    return { ...i, valorUnitario: linha.valorUnitarioAtual };
  });
  alteracoes.linhas.filter((l) => !l.itemId).forEach(descontar);
  const semDiferenca = (moeda: string, total: number) => arredondar(total - (diferenca.get(moeda) || 0));
  return {
    ...c,
    itens,
    valorTotal: semDiferenca('BRL', c.valorTotal),
    totaisPorMoeda: c.totaisPorMoeda?.map((t) => ({ ...t, total: semDiferenca(t.moeda, t.total) })),
    valorMensalEstimado: alteracoes.valorMensalAnterior,
    indiceReajuste: c.indiceReajuste === alteracoes.indice ? alteracoes.indiceAnterior : c.indiceReajuste,
  };
}

/**
 * Linhas do formulário: as do contrato, com o valor já cadastrado ou, na primeira vez, o aprovado na proposta ou no
 * ofício (nas linhas que ele reajustou). `reajustadas` são as que acompanham uma mudança do percentual.
 */
export function linhasDoFormulario(
  base: Contract,
  apostilamento: Pick<Apostilamento, 'alteracoes'>,
  processo: Pick<ContractAdjustment, 'linhas'> | undefined
): { linhas: LinhaDoReajuste[]; reajustadas: boolean[] } {
  const referencia = apostilamento.alteracoes?.linhas ?? processo?.linhas ?? [];
  const daReferencia = (l: LinhaDoReajuste, em: LinhaDoReajuste[]) =>
    em.find((r) => (l.itemId ? r.itemId === l.itemId : !r.itemId && r.moeda === l.moeda));
  const linhas = linhasDoContrato(base);
  return {
    linhas: linhas.map((l) => {
      const r = daReferencia(l, referencia);
      return r ? { ...l, valorUnitarioProposto: r.valorUnitarioProposto, valorProposto: r.valorProposto } : l;
    }),
    reajustadas: linhas.map((l) => Boolean(daReferencia(l, processo?.linhas ?? []))),
  };
}

/** Campos obrigatórios que faltam no cadastro das alterações. */
export function faltasDoApostilamento(d: DadosDoApostilamento): string[] {
  return [
    !d.numero.trim() && 'número do apostilamento',
    !hasValidDate(d.dataDocumento) && 'data do documento',
    !d.indice.trim() && 'índice',
    d.percentual === null && 'percentual',
    !hasValidDate(d.dataInicioEfeitos) && 'data de início dos efeitos financeiros',
  ].filter((f): f is string => Boolean(f));
}

/** Valores do contrato com as alterações formalizadas: a mesma regra da assinatura do termo aditivo do reajuste. */
export function aplicarApostilamento(
  c: Contract,
  apostilamento: Pick<Apostilamento, 'alteracoes'>,
  dados: DadosDoApostilamento & { percentual: number },
  autoria: { data: string; usuario: string }
): { contrato: Contract; alteracoes: AlteracoesDoApostilamento; anteriores: ValoresAnterioresDoReajuste } {
  const base = contratoSemAsAlteracoes(c, apostilamento.alteracoes);
  const { itens, valorTotal, totaisPorMoeda, anteriores, resumo } = aplicarReajusteNoContrato(base, dados.linhas);
  const valorMensalEstimado =
    valorTotal !== base.valorTotal ? valorMensalComNovoValor(base, valorTotal, base.prazoMeses) : base.valorMensalEstimado;
  if (valorMensalEstimado && base.valorMensalEstimado && valorMensalEstimado !== base.valorMensalEstimado)
    resumo.push(`Valor mensal: ${formatCurrency(base.valorMensalEstimado)} → ${formatCurrency(valorMensalEstimado)}`);
  if (dados.indice !== base.indiceReajuste)
    resumo.push(`Índice: ${base.indiceReajuste || 'não definido'} → ${dados.indice}`);
  const contrato: Contract = { ...c, itens, valorTotal, totaisPorMoeda, valorMensalEstimado, indiceReajuste: dados.indice };
  return {
    contrato,
    anteriores,
    alteracoes: {
      ...dados,
      numero: dados.numero.trim(),
      demaisCondicoes: dados.demaisCondicoes.trim(),
      totaisAnteriores: totaisDoContrato(base),
      totaisNovos: totaisDoContrato(contrato),
      indiceAnterior: base.indiceReajuste,
      valorMensalAnterior: base.valorMensalEstimado,
      resumo: [
        ...(resumo.length > 0 ? resumo : ['Sem alteração de valor']),
        `Efeitos financeiros a partir de ${formatDateBR(dados.dataInicioEfeitos)}`,
        ...(dados.demaisCondicoes.trim() ? [`Demais condições: ${dados.demaisCondicoes.trim()}`] : []),
      ].join(' · '),
      ...autoria,
    },
  };
}

/** Valor, índice e percentual do reajuste nas listas: os formalizados no apostilamento ou, sem ele, os do processo. */
export function valoresDoReajuste(
  a: ContractAdjustment,
  c: Pick<Contract, 'apostilamentos'>
): { valor: number; indice: string; percentual?: number } {
  const alteracoes = apostilamentoDoReajuste(a, c)?.alteracoes;
  const reais = alteracoes?.totaisNovos.find((t) => t.moeda === 'BRL');
  return alteracoes
    ? { valor: reais?.total ?? a.valorAnterior, indice: alteracoes.indice, percentual: alteracoes.percentual }
    : { valor: a.valorNovo || a.valorAnterior, indice: a.indice, percentual: a.percentualAplicado };
}
