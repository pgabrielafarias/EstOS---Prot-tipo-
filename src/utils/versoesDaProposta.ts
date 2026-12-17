import { CommercialItem, Proposal, ProposalStatus, ProposalVersionData } from '../types/estos';
import { formatarTotaisPorMoeda, moedaDoItem, totaisPorMoeda } from './formatters';
import { copiarItens } from './custosDaProposta';
import { mesmosSignatarios } from './signatarios';

// Situações em que a proposta não aceita operações comerciais diretas (RN01 e cancelamento).
export const SITUACOES_SEM_OPERACAO_COMERCIAL: ProposalStatus[] = ['Necessário reavaliação', 'Cancelada'];

export const operacoesComerciaisBloqueadas = (p: Pick<Proposal, 'situacao'>): boolean =>
  SITUACOES_SEM_OPERACAO_COMERCIAL.includes(p.situacao);

// v1.0 → v2.0 (mesma regra de numeração já usada nas versões da proposta).
export const proximaVersao = (versao: string): string => {
  const atual = parseFloat(versao.replace('v', '')) || 1;
  return `v${(atual + 1).toFixed(1)}`;
};

export const dadosDaVersao = (p: ProposalVersionData): ProposalVersionData => ({
  clienteId: p.clienteId,
  oportunidadeId: p.oportunidadeId,
  empresaFornecedora: p.empresaFornecedora,
  responsavelComercial: p.responsavelComercial,
  dataEmissao: p.dataEmissao,
  validade: p.validade,
  titulo: p.titulo,
  descricaoSolucao: p.descricaoSolucao,
  itens: copiarItens(p.itens),
  modeloPrecificacao: p.modeloPrecificacao,
  descontoGeralPercentual: p.descontoGeralPercentual,
  condicoesPagamento: p.condicoesPagamento,
  parcelas: p.parcelas,
  prazosEntrega: p.prazosEntrega,
  garantias: p.garantias,
  condicoesEspecificas: p.condicoesEspecificas,
  arquivos: p.arquivos.map((a) => ({ ...a })),
  signatarios: p.signatarios?.map((s) => ({ ...s })),
  dataPrimeiroFaturamento: p.dataPrimeiroFaturamento,
  vencimentoPagamento: p.vencimentoPagamento,
  periodicidadeFaturamento: p.periodicidadeFaturamento,
  prazoVigenciaMeses: p.prazoVigenciaMeses,
  periodoMinimoVigenciaMeses: p.periodoMinimoVigenciaMeses,
});

const juntar = (partes: string[]): string =>
  partes.length <= 1 ? partes.join('') : `${partes.slice(0, -1).join(', ')} e ${partes[partes.length - 1]}`;

const mudouItem = (a: CommercialItem, b: CommercialItem, campo: keyof CommercialItem) =>
  (a[campo] ?? '') !== (b[campo] ?? '');

// Descrição da versão: lista os campos alterados em relação à versão anterior.
export const descreverAlteracoes = (
  anterior: ProposalVersionData,
  nova: ProposalVersionData,
  versaoAnterior: string
): string => {
  const alterados: string[] = [];
  const texto = (a?: string, b?: string) => (a || '').trim() !== (b || '').trim();

  if (
    // Compara os totais de cada moeda, sem somar moedas diferentes
    formatarTotaisPorMoeda(totaisPorMoeda(anterior.itens, anterior.descontoGeralPercentual)) !==
    formatarTotaisPorMoeda(totaisPorMoeda(nova.itens, nova.descontoGeralPercentual))
  )
    alterados.push('valor total');
  if (anterior.descontoGeralPercentual !== nova.descontoGeralPercentual) alterados.push('desconto geral');

  const idsAnteriores = new Set(anterior.itens.map((i) => i.id));
  const idsNovos = new Set(nova.itens.map((i) => i.id));
  if (nova.itens.some((i) => !idsAnteriores.has(i.id))) alterados.push('itens incluídos');
  if (anterior.itens.some((i) => !idsNovos.has(i.id))) alterados.push('itens removidos');
  const pares = nova.itens
    .map((n) => [anterior.itens.find((a) => a.id === n.id), n] as const)
    .filter((par): par is readonly [CommercialItem, CommercialItem] => Boolean(par[0]));
  if (pares.some(([a, b]) => mudouItem(a, b, 'valorUnitario'))) alterados.push('valor unitário dos itens');
  if (pares.some(([a, b]) => moedaDoItem(a) !== moedaDoItem(b))) alterados.push('moeda dos itens');
  if (pares.some(([a, b]) => mudouItem(a, b, 'quantidade'))) alterados.push('quantidade dos itens');
  if (pares.some(([a, b]) => mudouItem(a, b, 'descontoPercentual'))) alterados.push('desconto dos itens');
  if (
    pares.some(
      ([a, b]) =>
        mudouItem(a, b, 'descricao') ||
        mudouItem(a, b, 'categoria') ||
        mudouItem(a, b, 'unidade') ||
        mudouItem(a, b, 'equipamentoEstOSId')
    )
  )
    alterados.push('descrição dos itens');
  // Itens antigos sem coligada contam como da empresa fornecedora da proposta
  if (
    pares.some(
      ([a, b]) => (a.coligada ?? anterior.empresaFornecedora) !== (b.coligada ?? nova.empresaFornecedora)
    )
  )
    alterados.push('coligada dos itens');
  if (pares.some(([a, b]) => JSON.stringify(a.custos || []) !== JSON.stringify(b.custos || [])))
    alterados.push('composição de custos');
  if (pares.some(([a, b]) => JSON.stringify(a.prazos || {}) !== JSON.stringify(b.prazos || {})))
    alterados.push('prazos dos itens');

  if (texto(anterior.prazosEntrega, nova.prazosEntrega)) alterados.push('prazo de entrega');
  if (texto(anterior.condicoesPagamento, nova.condicoesPagamento)) alterados.push('condições de pagamento');
  if (texto(anterior.parcelas, nova.parcelas)) alterados.push('parcelas');
  if (texto(anterior.garantias, nova.garantias)) alterados.push('garantias');
  if (texto(anterior.modeloPrecificacao, nova.modeloPrecificacao)) alterados.push('modelo de precificação');
  if (texto(anterior.condicoesEspecificas, nova.condicoesEspecificas)) alterados.push('condições específicas');
  if (texto(anterior.dataPrimeiroFaturamento, nova.dataPrimeiroFaturamento)) alterados.push('data do primeiro faturamento');
  if (texto(anterior.vencimentoPagamento, nova.vencimentoPagamento)) alterados.push('vencimento do pagamento');
  if (texto(anterior.periodicidadeFaturamento, nova.periodicidadeFaturamento))
    alterados.push('periodicidade de faturamento');
  if ((anterior.prazoVigenciaMeses ?? null) !== (nova.prazoVigenciaMeses ?? null)) alterados.push('prazo de vigência');
  if ((anterior.periodoMinimoVigenciaMeses ?? null) !== (nova.periodoMinimoVigenciaMeses ?? null))
    alterados.push('período mínimo de vigência');
  if (texto(anterior.validade, nova.validade)) alterados.push('validade');
  if (texto(anterior.dataEmissao, nova.dataEmissao)) alterados.push('data de emissão');
  if (texto(anterior.titulo, nova.titulo)) alterados.push('título');
  if (texto(anterior.descricaoSolucao, nova.descricaoSolucao)) alterados.push('descrição da solução');
  if (texto(anterior.responsavelComercial, nova.responsavelComercial)) alterados.push('responsável comercial');
  const nomesAnteriores = new Set(anterior.arquivos.map((a) => a.nome));
  if (
    nova.arquivos.length !== anterior.arquivos.length ||
    nova.arquivos.some((a) => !nomesAnteriores.has(a.nome))
  )
    alterados.push('arquivos');
  if (!mesmosSignatarios(anterior.signatarios, nova.signatarios)) alterados.push('signatários');

  if (alterados.length === 0) return `Sem alterações nos dados em relação à ${versaoAnterior}.`;
  return `Alterado em relação à ${versaoAnterior}: ${juntar(alterados)}.`;
};
