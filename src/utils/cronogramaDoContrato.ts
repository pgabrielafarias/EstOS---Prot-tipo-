import {
  Contract,
  EtapaDoCronograma,
  HistoryLog,
  ParcelaDePagamento,
  ParcelaDoContrato,
  Proposal,
  SituacaoDaExecucao,
} from '../types/estos';
import { descreverEtapa, nomeDaEtapa, rotuloDoMarco } from './condicoesDeExecucao';
import { formatDateBR, hojeLocal } from './formatters';
import { descreverParcela } from './parcelasDePagamento';

// Cronograma de execução e parcelas do contrato (D-91). As etapas e parcelas que vêm das propostas
// guardam a condição negociada; o Jurídico formaliza ou ajusta sem apagar o que foi negociado.

export const SITUACOES_DA_EXECUCAO: SituacaoDaExecucao[] = ['Não iniciada', 'Em andamento', 'Concluída'];

const uid = (prefixo: string) => `${prefixo}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

// "Atrasada" é automática, como nas Obrigações: conclusão prevista vencida e etapa não concluída.
export const situacaoExibida = (e: EtapaDoCronograma, hoje: string = hojeLocal()): SituacaoDaExecucao | 'Atrasada' =>
  e.situacao !== 'Concluída' && e.dataPrevistaConclusao && hoje > e.dataPrevistaConclusao ? 'Atrasada' : e.situacao;

const registro = (usuario: string, agora: string, acao: string, detalhe?: string): HistoryLog => ({
  id: uid('hc'),
  data: agora,
  usuario,
  acao,
  ...(detalhe ? { detalhe } : {}),
});

const dataOuVazio = (d?: string) => (d ? formatDateBR(d) : 'sem data');

// Etapas e parcelas recalculadas a partir das propostas vinculadas (na versão vinculada).
// - Etapa nova da proposta: entra com as datas previstas negociadas.
// - Etapa já no contrato: a condição negociada é atualizada; datas que o Jurídico ajustou ficam.
// - Etapas e parcelas de propostas que deixaram o contrato saem; as incluídas pelo Jurídico ficam.
export const sincronizarComPropostas = (
  atual: Pick<Contract, 'cronograma' | 'parcelasPagamento'>,
  propostas: Proposal[],
  usuario: string,
  agora: string
): { cronograma: EtapaDoCronograma[]; parcelasPagamento: ParcelaDoContrato[] } => {
  const cronogramaAtual = atual.cronograma || [];
  const parcelasAtuais = atual.parcelasPagamento || [];

  const cronograma: EtapaDoCronograma[] = [];
  propostas.forEach((p) => {
    p.itens.forEach((it) => {
      (it.etapas || [])
        .filter((e) => e.definicao !== 'Não aplicável')
        .forEach((e) => {
          const negociada = {
            itemId: it.id,
            itemDescricao: it.descricao,
            coligada: it.coligada ?? p.empresaFornecedora,
            propostaId: p.id,
            etapaOrigemId: e.id,
            etapa: nomeDaEtapa(e),
            prazoNegociado: descreverEtapa(e),
            marco: rotuloDoMarco(e.marco, e.marcoOutro) || undefined,
            negociadoInicio: e.dataPrevistaInicio,
            negociadoConclusao: e.dataPrevistaConclusao,
          };
          const existente = cronogramaAtual.find(
            (c) => c.propostaId === p.id && c.itemId === it.id && c.etapaOrigemId === e.id
          );
          if (!existente) {
            cronograma.push({
              id: uid('cr'),
              ...negociada,
              dataPrevistaInicio: e.dataPrevistaInicio,
              dataPrevistaConclusao: e.dataPrevistaConclusao,
              situacao: 'Não iniciada',
              historico: [registro(usuario, agora, `Etapa recebida da proposta ${p.numero} ${p.versao}`, negociada.prazoNegociado)],
            });
            return;
          }
          const inicioAjustado = (existente.dataPrevistaInicio || '') !== (existente.negociadoInicio || '');
          const conclusaoAjustada = (existente.dataPrevistaConclusao || '') !== (existente.negociadoConclusao || '');
          const mudou =
            existente.prazoNegociado !== negociada.prazoNegociado || existente.itemDescricao !== negociada.itemDescricao;
          cronograma.push({
            ...existente,
            ...negociada,
            dataPrevistaInicio: inicioAjustado ? existente.dataPrevistaInicio : negociada.negociadoInicio,
            dataPrevistaConclusao: conclusaoAjustada ? existente.dataPrevistaConclusao : negociada.negociadoConclusao,
            historico: mudou
              ? [
                  registro(
                    usuario,
                    agora,
                    `Condição negociada atualizada pela proposta ${p.numero} ${p.versao}`,
                    `Antes: ${existente.prazoNegociado} Agora: ${negociada.prazoNegociado}`
                  ),
                  ...existente.historico,
                ]
              : existente.historico,
          });
        });
    });
  });
  cronograma.push(...cronogramaAtual.filter((c) => !c.propostaId));

  const parcelasPagamento: ParcelaDoContrato[] = [];
  propostas.forEach((p) => {
    (p.parcelasPagamento || []).forEach((pp) => {
      const existente = parcelasAtuais.find((c) => c.propostaId === p.id && c.parcelaOrigemId === pp.id);
      const original: ParcelaDePagamento = { ...pp };
      if (existente && existente.alteradaPor) {
        parcelasPagamento.push({ ...existente, original });
      } else {
        parcelasPagamento.push({ ...pp, id: existente?.id || uid('pc'), propostaId: p.id, parcelaOrigemId: pp.id, original });
      }
    });
  });
  parcelasPagamento.push(...parcelasAtuais.filter((c) => !c.propostaId));
  return { cronograma, parcelasPagamento };
};

// Campos que o Jurídico formaliza em cada etapa do cronograma.
const CAMPOS_DO_CRONOGRAMA: Array<{ campo: keyof EtapaDoCronograma; rotulo: string }> = [
  { campo: 'dataPrevistaInicio', rotulo: 'Início previsto alterado' },
  { campo: 'dataPrevistaConclusao', rotulo: 'Conclusão prevista alterada' },
  { campo: 'dataEfetivaInicio', rotulo: 'Início efetivo alterado' },
  { campo: 'dataEfetivaConclusao', rotulo: 'Conclusão efetiva alterada' },
];

// Ao salvar o cadastro: cada mudança do Jurídico vira um registro no histórico da etapa (autor e data).
export const registrarAjustesDoCronograma = (
  anterior: EtapaDoCronograma[],
  atual: EtapaDoCronograma[],
  usuario: string,
  agora: string
): { cronograma: EtapaDoCronograma[]; alteracoes: number } => {
  let alteracoes = 0;
  const cronograma = atual.map((e) => {
    const antes = anterior.find((a) => a.id === e.id);
    if (!antes) {
      if (e.propostaId) return e;
      alteracoes += 1;
      return { ...e, historico: [registro(usuario, agora, 'Etapa incluída pelo Jurídico'), ...e.historico] };
    }
    const novos: HistoryLog[] = [];
    CAMPOS_DO_CRONOGRAMA.forEach(({ campo, rotulo }) => {
      const de = (antes[campo] as string | undefined) || '';
      const para = (e[campo] as string | undefined) || '';
      if (de !== para) novos.push(registro(usuario, agora, rotulo, `De ${dataOuVazio(de)} para ${dataOuVazio(para)}.`));
    });
    if (antes.situacao !== e.situacao)
      novos.push(registro(usuario, agora, 'Situação da execução alterada', `De ${antes.situacao} para ${e.situacao}.`));
    if (!e.propostaId && (antes.etapa !== e.etapa || antes.itemDescricao !== e.itemDescricao))
      novos.push(registro(usuario, agora, 'Etapa editada pelo Jurídico', `${e.itemDescricao} · ${e.etapa}`));
    alteracoes += novos.length;
    return novos.length > 0 ? { ...e, historico: [...novos.reverse(), ...e.historico] } : e;
  });
  return { cronograma, alteracoes };
};

const CAMPOS_DA_PARCELA: Array<keyof ParcelaDePagamento> = [
  'tipoValor',
  'percentual',
  'valor',
  'evento',
  'eventoOutro',
  'vencimentoDias',
  'vencimentoUnidade',
  'vencimentoReferencia',
  'vencimentoReferenciaOutra',
];

export const mesmaParcela = (a: ParcelaDePagamento, b: ParcelaDePagamento): boolean =>
  CAMPOS_DA_PARCELA.every((c) => (a[c] ?? '') === (b[c] ?? ''));

// Parcela vinda da proposta e formalizada com valores diferentes dos negociados.
export const parcelaAjustada = (p: ParcelaDoContrato): boolean => Boolean(p.original) && !mesmaParcela(p, p.original!);

// Ao salvar: parcelas alteradas pelo Jurídico guardam autor e data; a negociada continua em "original".
export const registrarAjustesDasParcelas = (
  anterior: ParcelaDoContrato[],
  atual: ParcelaDoContrato[],
  usuario: string,
  agora: string
): { parcelasPagamento: ParcelaDoContrato[]; detalhes: string[] } => {
  const detalhes: string[] = [];
  const parcelasPagamento = atual.map((p, i) => {
    const antes = anterior.find((a) => a.id === p.id);
    const referencia = antes || p.original;
    if (referencia && mesmaParcela(p, referencia)) return p;
    if (!referencia && !antes) {
      detalhes.push(`Incluída: ${descreverParcela(p, i)}`);
      return { ...p, alteradaPor: usuario, alteradaEm: agora };
    }
    detalhes.push(`Ajustada: ${descreverParcela(p, i)}${p.original ? ` (negociada: ${descreverParcela(p.original, i)})` : ''}`);
    return { ...p, alteradaPor: usuario, alteradaEm: agora };
  });
  anterior
    .filter((a) => !atual.some((p) => p.id === a.id))
    .forEach((a) => detalhes.push(`Excluída: ${descreverParcela(a, anterior.indexOf(a))}`));
  return { parcelasPagamento, detalhes };
};

export const errosDoCronograma = (cronograma: EtapaDoCronograma[]): string[] => {
  const erros: string[] = [];
  cronograma.forEach((e) => {
    const nome = `${e.etapa || 'etapa sem nome'} (${e.itemDescricao || 'item não informado'})`;
    if (!e.propostaId && (!e.etapa.trim() || !e.itemDescricao.trim()))
      erros.push('Informe o item e o nome de cada etapa incluída no cronograma.');
    if (e.dataPrevistaInicio && e.dataPrevistaConclusao && e.dataPrevistaConclusao < e.dataPrevistaInicio)
      erros.push(`No cronograma, a conclusão prevista de ${nome} não pode ser anterior ao início previsto.`);
    if (e.dataEfetivaInicio && e.dataEfetivaConclusao && e.dataEfetivaConclusao < e.dataEfetivaInicio)
      erros.push(`No cronograma, a conclusão efetiva de ${nome} não pode ser anterior ao início efetivo.`);
  });
  return Array.from(new Set(erros));
};
