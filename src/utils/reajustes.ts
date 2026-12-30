import {
  AdjustmentStatus,
  Apostilamento,
  CampoDaVersaoDoReajuste,
  CommercialItem,
  Contract,
  ContractAdjustment,
  ContractStatus,
  EtapaDoReajuste,
  HistoryLog,
  LinhaDoReajuste,
  ModeloDoReajuste,
  TotalPorMoeda,
  ValoresAnterioresDoReajuste,
  VersaoDaPropostaDeReajuste,
} from '../types/estos';
import { vendaDoItem } from './custosDaProposta';
import { formatCurrency, formatDateBR, getContractDisplayCode, hasValidDate, moedaDoItem, MOEDAS, totaisDoContrato } from './formatters';
import { situacaoDaData } from './prazosDeControle';
import { aditivoFinalizado } from './situacoesDoContrato';

// Gestão de Reajustes Contratuais (pedido de 18/12/2026). O reajuste é um processo do contrato original:
// documento (Proposta ou Ofício) → decisão do cliente → formalização escolhida (D-130: termo aditivo ou apostilamento) →
// contrato atualizado → encaminhamento das informações aos departamentos.
// Nenhum índice, percentual ou periodicidade é presumido: tudo vem do contrato ou do que o usuário informa.

export const MODELOS_DO_REAJUSTE: ModeloDoReajuste[] = ['Proposta', 'Ofício'];

const arredondar = (v: number): number => Math.round(v * 100) / 100;

// D-102: etapas do reajuste em negociação e situações exibidas (a mesma regra em todas as telas).
export const ETAPAS_DO_REAJUSTE: EtapaDoReajuste[] = ['Pendente', 'Em análise', 'Em elaboração', 'Em análise do cliente', 'Pendente de aprovação'];

export const SITUACOES_DO_REAJUSTE: AdjustmentStatus[] = [
  'Programado',
  'Próximo do vencimento',
  'Vencido',
  'Reajuste em negociação',
  'Aprovado',
  'Recusado',
];

/** Reajuste previsto que ainda não foi iniciado (Programado, Próximo do vencimento ou Vencido). */
export const reajusteNaoIniciado = (a: ContractAdjustment): boolean => a.situacao === 'Programado';

/** Fim do ciclo do reajuste: aprovado ou recusado. */
export const reajusteEncerrado = (a: ContractAdjustment): boolean => a.situacao === 'Aprovado' || a.situacao === 'Recusado';

/** Reajuste iniciado e ainda sem a decisão do cliente. */
export const reajusteEmAndamento = (a: ContractAdjustment): boolean => a.situacao === 'Reajuste em negociação';

/** D-130: aprovado, à espera da escolha entre termo aditivo e apostilamento. */
export const aguardaFormalizacao = (a: Pick<ContractAdjustment, 'situacao' | 'formalizacao'>): boolean =>
  a.situacao === 'Aprovado' && a.formalizacao === 'Aguardando escolha';

/** D-130: apostilamento do reajuste, quando essa foi a forma escolhida. */
export const apostilamentoDoReajuste = (
  a: Pick<ContractAdjustment, 'apostilamentoId'>,
  c: Pick<Contract, 'apostilamentos'>
): Apostilamento | undefined =>
  a.apostilamentoId ? c.apostilamentos?.find((x) => x.id === a.apostilamentoId) : undefined;

/** D-130: formalização pendente fora do termo aditivo: falta a escolha, ou o apostilamento não foi concluído. */
export const formalizacaoPendente = (a: ContractAdjustment, c: Pick<Contract, 'apostilamentos'>): boolean => {
  const apostilamento = apostilamentoDoReajuste(a, c);
  return aguardaFormalizacao(a) || Boolean(apostilamento && apostilamento.situacao !== 'Concluído');
};

/**
 * D-116: a negociação do reajuste só termina com a formalização. Aprovado, continua em negociação enquanto o termo
 * aditivo dele estiver em aberto; assinado ou cancelado o termo, deixa de contar (a situação Aprovado fica).
 * D-130: também enquanto a forma não for escolhida e até o apostilamento ser concluído.
 */
export const reajusteEmNegociacao = (a: ContractAdjustment, c: Pick<Contract, 'aditivos' | 'apostilamentos'>): boolean =>
  reajusteEmAndamento(a) ||
  formalizacaoPendente(a, c) ||
  c.aditivos.some((t) => t.reajusteId === a.id && !aditivoFinalizado(t));

// ---------- D-104: versões da proposta de reajuste ----------

/** Campos de cada versão da proposta (os demais são da ocorrência do reajuste e valem para todas as versões). */
export const CAMPOS_DA_VERSAO: CampoDaVersaoDoReajuste[] = [
  'situacao',
  'etapa',
  'modelo',
  'documentoGerado',
  'dataElaboracao',
  'indice',
  'percentualAplicado',
  'valorAnterior',
  'valorNovo',
  'linhas',
  'dataPrevistaAplicacao',
  'condicoesComerciais',
  'justificativa',
  'aprovacaoCliente',
  'dataDecisaoCliente',
  'dataInicioNegociacao',
  'responsavel',
  'historico',
];

/** Número da versão atual da proposta (o reajuste sem versões registradas está na versão 1). */
export const numeroDaVersao = (a: Pick<ContractAdjustment, 'versao'>): number => a.versao ?? 1;

/** Quantidade de versões da proposta do reajuste (as anteriores e a atual). */
export const quantidadeDeVersoes = (a: Pick<ContractAdjustment, 'versao' | 'versoesAnteriores'>): number =>
  Math.max(numeroDaVersao(a), (a.versoesAnteriores?.length ?? 0) + 1);

/** Nome do reajuste com a versão, a partir da 2ª ("1º reajuste · versão 2"). */
export const nomeDaVersao = (a: Pick<ContractAdjustment, 'identificacao' | 'versao'>): string =>
  `${a.identificacao || 'Reajuste'}${numeroDaVersao(a) > 1 ? ` · versão ${numeroDaVersao(a)}` : ''}`;

/** A nova versão é gerada quando a versão atual foi recusada; a aprovação encerra a negociação da ocorrência. */
export const podeGerarNovaVersao = (a: ContractAdjustment): boolean => a.situacao === 'Recusado';

/** Cópia da versão atual, preservada sem alteração quando uma nova versão é gerada. */
export function fotoDaVersao(a: ContractAdjustment): VersaoDaPropostaDeReajuste {
  const foto: Record<string, unknown> = { versao: numeroDaVersao(a) };
  CAMPOS_DA_VERSAO.forEach((campo) => {
    if (a[campo] !== undefined) foto[campo] = a[campo];
  });
  return foto as unknown as VersaoDaPropostaDeReajuste;
}

/**
 * Todas as versões do reajuste, da 1ª à atual. A versão anterior é montada com os dados da ocorrência
 * (identificação, datas, periodicidade) e os dela própria, sem nada da versão atual nem do termo aditivo.
 */
export function versoesDoReajuste(a: ContractAdjustment): Array<{ versao: number; atual: boolean; processo: ContractAdjustment }> {
  const anteriores = (a.versoesAnteriores || []).map((v) => ({
    versao: v.versao,
    atual: false,
    processo: {
      id: a.id,
      contratoId: a.contratoId,
      modalidade: a.modalidade,
      dataBase: a.dataBase,
      proximoReajuste: a.proximoReajuste,
      periodicidade: a.periodicidade,
      origem: a.origem,
      identificacao: a.identificacao,
      observacao: a.observacao,
      ...v,
    } as ContractAdjustment,
  }));
  return [...anteriores, { versao: numeroDaVersao(a), atual: true, processo: a }];
}

/**
 * O reajuste é iniciado e aprovado com o contrato em vigor. D-116: termo aditivo em aberto não impede mais nenhum dos
 * dois; os processos correm ao mesmo tempo.
 */
export const podeIniciarReajuste = (c: Pick<Contract, 'situacao'>): boolean => c.situacao === 'Vigente';

/** Data prevista do reajuste (o "próximo reajuste" registrado, ou a data-base). */
export const dataPrevistaDoReajuste = (a: ContractAdjustment): string => a.proximoReajuste || a.dataBase;

/**
 * Situação real do reajuste, a mesma em todas as telas. O não iniciado é Programado, Próximo do vencimento
 * (dentro da janela de alerta do Controle, 30 dias) ou Vencido (data prevista ultrapassada), pela data atual.
 * Iniciado, não volta mais a Programado nem a Vencido.
 */
export function situacaoDoReajuste(a: ContractAdjustment): AdjustmentStatus {
  if (!reajusteNaoIniciado(a)) return a.situacao;
  const prazo = situacaoDaData(dataPrevistaDoReajuste(a));
  return prazo === 'vencido' ? 'Vencido' : prazo === 'proximo' ? 'Próximo do vencimento' : 'Programado';
}

/** Motivo que impede iniciar o reajuste agora (vazio quando pode iniciar). */
export function motivoParaNaoIniciar(c: Contract, adjustments: ContractAdjustment[]): string {
  const emNegociacao = adjustments.find((a) => a.contratoId === c.id && reajusteEmNegociacao(a, c));
  if (emNegociacao)
    return reajusteEmAndamento(emNegociacao)
      ? 'Há um reajuste em negociação neste contrato.'
      : `O ${nomeDaVersao(emNegociacao)} foi aprovado e aguarda ${
          aguardaFormalizacao(emNegociacao)
            ? 'a escolha da forma de formalização'
            : emNegociacao.apostilamentoId
            ? 'a conclusão do apostilamento'
            : 'a assinatura do termo aditivo'
        }.`;
  if (!podeIniciarReajuste(c)) return `O reajuste começa com o contrato Vigente (situação atual: ${c.situacao}).`;
  return '';
}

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

/**
 * D-130: linha com o valor formalizado no apostilamento: o unitário do item (o total mantém o desconto) ou, no contrato
 * sem itens, o total da moeda.
 */
export function comValorFormalizado(l: LinhaDoReajuste, valor: number, itens: CommercialItem[]): LinhaDoReajuste {
  const item = itens.find((i) => i.id === l.itemId);
  return item
    ? { ...l, valorUnitarioProposto: valor, valorProposto: arredondar(vendaDoItem({ ...item, valorUnitario: valor })) }
    : { ...l, valorProposto: arredondar(valor) };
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


/** Nome do documento simulado (o protótipo não gera arquivo; os demais anexos seguem o mesmo padrão). */
export function nomeDoDocumentoDoReajuste(
  c: Contract,
  identificacao: string,
  modelo: ModeloDoReajuste,
  versao = 1
): string {
  const seq = (identificacao.replace(/\D/g, '') || '1').padStart(2, '0');
  // D-104: a partir da 2ª versão, o número da versão entra no nome (o documento da versão anterior é preservado)
  const v = versao > 1 ? `_V${versao}` : '';
  return `${getContractDisplayCode(c)}_REAJ_${seq}${v}_${modelo === 'Ofício' ? 'Oficio' : 'Proposta'}.pdf`;
}

/** Próximo número de termo aditivo do contrato ("1º Termo Aditivo", "2º Termo Aditivo"...). */
export const identificacaoDoProximoAditivo = (c: Pick<Contract, 'aditivos'>): string =>
  `${c.aditivos.length + 1}º Termo Aditivo`;

/** Soma meses a uma data AAAA-MM-DD, mantendo o dia quando ele existe no mês de destino. */
export function somarMeses(data: string, meses: number): string {
  const [ano, mes, dia] = data.split('-').map(Number);
  const alvo = new Date(ano, mes - 1 + meses, 1);
  const ultimoDia = new Date(alvo.getFullYear(), alvo.getMonth() + 1, 0).getDate();
  alvo.setDate(Math.min(dia, ultimoDia));
  const p = (n: number) => String(n).padStart(2, '0');
  return `${alvo.getFullYear()}-${p(alvo.getMonth() + 1)}-${p(alvo.getDate())}`;
}

// ---------- D-102: cronograma automático dos reajustes ----------

/** Intervalo de cada periodicidade cadastrada, em meses (sem periodicidade definida, nada é gerado). */
export const MESES_DA_PERIODICIDADE: Partial<Record<Contract['periodicidadeReajuste'], number>> = {
  Anual: 12,
  Semestral: 6,
};

// Contrato já vigente (inclusive com reajuste ou aditivo em negociação): gera e recalcula os reajustes.
const SITUACOES_QUE_GERAM_REAJUSTES: ContractStatus[] = ['Vigente', 'Análise de continuidade'];
// Em encerramento ou encerrado: não gera novas previsões e não mexe nas que existem.
const SITUACOES_SEM_NOVAS_PREVISOES: ContractStatus[] = ['Solicitar encerramento', 'Planejamento de encerramento', 'Em encerramento', 'Encerrado', 'Cancelado'];

/** Término da vigência: a data cadastrada ou, sem ela, o início somado ao prazo em meses. */
function terminoDaVigencia(c: Pick<Contract, 'dataInicio' | 'dataTermino' | 'prazoMeses'>): string | undefined {
  if (hasValidDate(c.dataTermino)) return c.dataTermino;
  if (hasValidDate(c.dataInicio) && c.prazoMeses > 0) return somarMeses(c.dataInicio, c.prazoMeses);
  return undefined;
}

/**
 * Datas previstas dos reajustes: a data-base é o ponto de partida da contagem, então o 1º reajuste cai na
 * data-base + 1 período, o 2º + 2 períodos... Só entram as datas anteriores ao término da vigência (o
 * término não gera reajuste). Ex.: anual, data-base no início: 12 meses → 0; 24 → 1; 36 → 2.
 */
export function datasDosReajustes(
  c: Pick<Contract, 'periodicidadeReajuste' | 'dataBaseReajuste' | 'dataInicio' | 'dataTermino' | 'prazoMeses'>
): string[] {
  const meses = MESES_DA_PERIODICIDADE[c.periodicidadeReajuste];
  const termino = terminoDaVigencia(c);
  if (!meses || !hasValidDate(c.dataBaseReajuste) || !termino) return [];
  const datas: string[] = [];
  for (let n = 1; n <= 600; n++) {
    const data = somarMeses(c.dataBaseReajuste, n * meses);
    if (data >= termino) break;
    datas.push(data);
  }
  return datas;
}

/** D-103: o cadastro manual de reajuste é feito com o contrato já vigente, como o cronograma automático. */
export function motivoParaNaoCadastrar(c: Contract): string {
  if (!SITUACOES_QUE_GERAM_REAJUSTES.includes(c.situacao))
    return `O reajuste é cadastrado com o contrato Vigente (situação atual: ${c.situacao}).`;
  return '';
}

export interface DadosDoReajusteManual {
  dataBase: string;
  proximoReajuste: string;
  periodicidade: string;
  indice: string;
  responsavel: string;
  observacao?: string;
}

/**
 * D-103: validação do reajuste cadastrado à mão. Campos obrigatórios, data prevista depois da data-base e
 * dentro da vigência (antes do término), sem repetir a data de outro reajuste do contrato e depois do último
 * reajuste já iniciado (a sequência do contrato segue a ordem das datas).
 */
export function validarReajusteManual(
  c: Contract,
  adjustments: ContractAdjustment[],
  d: DadosDoReajusteManual
): string {
  if (!hasValidDate(d.dataBase) || !hasValidDate(d.proximoReajuste) || !d.periodicidade || !d.indice || !d.responsavel)
    return 'Preencha data-base, data prevista, periodicidade, índice e responsável.';
  if (d.proximoReajuste <= d.dataBase) return 'A data prevista do reajuste deve ser posterior à data-base.';
  const termino = terminoDaVigencia(c);
  if (hasValidDate(c.dataInicio) && d.proximoReajuste < c.dataInicio)
    return `A data prevista deve estar dentro da vigência (início em ${formatDateBR(c.dataInicio)}).`;
  if (termino && d.proximoReajuste >= termino)
    return `A data prevista deve ser anterior ao término da vigência (${formatDateBR(termino)}).`;
  const doContrato = adjustments.filter((a) => a.contratoId === c.id);
  const mesmaData = doContrato.find((a) => a.proximoReajuste === d.proximoReajuste);
  if (mesmaData) return `Já existe reajuste com essa data prevista (${mesmaData.identificacao || 'reajuste'}).`;
  const ultimoIniciado = doContrato
    .filter((a) => !reajusteNaoIniciado(a) && hasValidDate(a.proximoReajuste))
    .map((a) => a.proximoReajuste)
    .sort()
    .pop();
  if (ultimoIniciado && d.proximoReajuste < ultimoIniciado)
    return `A data prevista deve ser posterior à do último reajuste já iniciado (${formatDateBR(ultimoIniciado)}).`;
  return '';
}

/** Identificação sequencial do reajuste no contrato ("1º reajuste", "2º reajuste"...). */
export const identificacaoSequencial = (n: number): string => `${n}º reajuste`;

/** D-103: posição do reajuste manual na sequência do contrato, pela data prevista (os seguintes são renumerados). */
export function identificacaoPrevistaDoManual(adjustments: ContractAdjustment[], contratoId: string, data: string): string {
  const anteriores = adjustments.filter((a) => a.contratoId === contratoId && (a.proximoReajuste || '9999') < data).length;
  return identificacaoSequencial(anteriores + 1);
}

interface ContextoDaGeracao {
  novoId: (prefixo: string) => string;
  agora: string;
}

export interface ResultadoDaSincronizacao {
  adjustments: ContractAdjustment[];
  /** Contratos cujo cronograma mudou: quantos reajustes foram gerados e removidos. */
  alteracoes: Array<{ contratoId: string; gerados: string[]; removidos: string[]; previstos: number }>;
}

/**
 * Cronograma dos reajustes de todos os contratos, a partir do cadastro (data-base, periodicidade, vigência
 * e índice). Roda sozinho a cada mudança nos contratos: gera os reajustes quando o contrato fica Vigente,
 * recalcula os não iniciados quando a vigência, a data-base ou a periodicidade mudam, e nunca duplica um
 * registro (a data prevista identifica o reajuste). Reajustes iniciados, aprovados ou recusados são
 * preservados como estão. Sem nenhuma mudança, devolve a mesma lista.
 */
export function sincronizarReajustes(
  contracts: Contract[],
  adjustments: ContractAdjustment[],
  ctx: ContextoDaGeracao
): ResultadoDaSincronizacao {
  const alteracoes: ResultadoDaSincronizacao['alteracoes'] = [];
  const porContrato = new Map<string, ContractAdjustment[]>();
  contracts.forEach((c) => porContrato.set(c.id, adjustments.filter((a) => a.contratoId === c.id)));
  const semContrato = adjustments.filter((a) => !porContrato.has(a.contratoId));

  const resultado: ContractAdjustment[] = [...semContrato];
  let mudou = false;

  contracts.forEach((c) => {
    const atuais = porContrato.get(c.id) || [];
    if (SITUACOES_SEM_NOVAS_PREVISOES.includes(c.situacao)) {
      resultado.push(...atuais);
      return;
    }
    const iniciados = atuais.filter((a) => !reajusteNaoIniciado(a));
    // D-103: o reajuste cadastrado à mão fica como está e ocupa a sua data (o cronograma não gera outro nela)
    const manuais = atuais.filter((a) => reajusteNaoIniciado(a) && a.origem === 'Manual');
    const naoIniciados = atuais.filter((a) => reajusteNaoIniciado(a) && a.origem !== 'Manual');
    // Antes de Vigente não há previsão; depois, o cronograma da vigência
    const datas = SITUACOES_QUE_GERAM_REAJUSTES.includes(c.situacao) ? datasDosReajustes(c) : [];
    const jaIniciadas = new Set([...iniciados, ...manuais].map((a) => a.proximoReajuste));
    const gerados: string[] = [];
    const mantidos = new Set<string>();

    const previstos: ContractAdjustment[] = datas
      .filter((data) => !jaIniciadas.has(data))
      .map((data) => {
        const existente = naoIniciados.find((a) => a.proximoReajuste === data && !mantidos.has(a.id));
        const dados = {
          indice: c.indiceReajuste,
          dataBase: c.dataBaseReajuste,
          periodicidade: c.periodicidadeReajuste,
        };
        if (existente) {
          mantidos.add(existente.id);
          const alterou =
            existente.indice !== dados.indice ||
            existente.dataBase !== dados.dataBase ||
            existente.periodicidade !== dados.periodicidade;
          if (!alterou) return existente;
          const registro: HistoryLog = {
            id: ctx.novoId('hr'),
            data: ctx.agora,
            usuario: 'EstOS',
            acao: 'Parâmetros atualizados pelo cadastro do contrato',
            detalhe: `Índice ${dados.indice || 'não definido'} · periodicidade ${dados.periodicidade} · data-base ${formatDateBR(dados.dataBase)}`,
          };
          return { ...existente, ...dados, historico: [registro, ...(existente.historico || [])] };
        }
        gerados.push(data);
        return {
          id: ctx.novoId('adj'),
          contratoId: c.id,
          modalidade: 'Reajuste por índice',
          ...dados,
          proximoReajuste: data,
          valorAnterior: c.valorTotal,
          situacao: 'Programado' as const,
          responsavel: c.responsavelJuridico || '',
          historico: [
            {
              id: ctx.novoId('hr'),
              data: ctx.agora,
              usuario: 'EstOS',
              acao: 'Reajuste programado automaticamente',
              detalhe: `Vigência do contrato · data prevista ${formatDateBR(data)} · ${dados.periodicidade} · índice ${dados.indice || 'não definido'}`,
            },
          ],
        };
      });
    const removidos = naoIniciados.filter((a) => !mantidos.has(a.id)).map((a) => a.proximoReajuste);

    // Sequência do contrato pela data prevista; o iniciado mantém a identificação que já tem
    const ordenados = [...iniciados, ...manuais, ...previstos].sort((a, b) =>
      (a.proximoReajuste || '9999').localeCompare(b.proximoReajuste || '9999')
    );
    const numerados = ordenados.map((a, i) =>
      a.identificacao && !reajusteNaoIniciado(a)
        ? a
        : a.identificacao === identificacaoSequencial(i + 1)
        ? a
        : { ...a, identificacao: identificacaoSequencial(i + 1) }
    );

    const antes = JSON.stringify(atuais);
    const depois = JSON.stringify(numerados);
    if (antes !== depois) {
      mudou = true;
      if (gerados.length > 0 || removidos.length > 0)
        alteracoes.push({ contratoId: c.id, gerados, removidos, previstos: datas.length });
    }
    resultado.push(...numerados);
  });

  return { adjustments: mudou ? resultado : adjustments, alteracoes };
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
