import type {
  Contract,
  ContractAdjustment,
  ContractObligation,
  ControlledDocStatus,
  ControlledDocument,
  ObligationStatus,
  UserProfile,
} from '../types/estos';
import type { TomDoSelo } from '../components/ui/Selo';
import { daysUntil, hasValidDate } from './formatters';
import { responsavelIndividual } from './responsavelIndividual';

/**
 * D-127: de quem é o registro nos números do menu (Controle e Demandas Jurídicas). Sem responsável, conta para todo o
 * Jurídico. D-134: o gestor do Jurídico e o Administrador veem o total; os gestores de outros departamentos, não.
 */
export const contaParaUsuario = (u: UserProfile, responsavel: string): boolean =>
  Boolean(u.administrador) ||
  responsavel === u.nome ||
  (u.area === 'Jurídico' && (Boolean(u.gestor) || !responsavelIndividual(responsavel)));

// Indicadores de controle contratual: a situação dos prazos de Reajuste, Renovação/continuidade
// e Encerramento. São independentes da situação do contrato (Vigente, Em encerramento...) e
// nunca a alteram. A Gestão de Contratos e o detalhe do contrato usam esta regra; os critérios
// são os mesmos do módulo Controle (vencido abaixo de zero dias, alerta em até 30 dias).

/** Janela de alerta do Controle: até 30 dias para o vencimento. */
export const JANELA_DE_ALERTA_DIAS = 30;

export type SituacaoDoPrazo = 'vencido' | 'proximo' | 'regular' | 'indefinido';

export const TOM_DA_SITUACAO_DO_PRAZO: Record<SituacaoDoPrazo, TomDoSelo> = {
  vencido: 'urgente',
  proximo: 'atencao',
  regular: 'bom',
  indefinido: 'neutro',
};

export const ROTULO_DA_SITUACAO_DO_PRAZO: Record<SituacaoDoPrazo, string> = {
  vencido: 'Vencido',
  proximo: 'Próximo',
  regular: 'No prazo',
  indefinido: 'Não definido',
};

const GRAVIDADE: Record<SituacaoDoPrazo, number> = { vencido: 3, proximo: 2, regular: 1, indefinido: 0 };

/** Sem data de referência o prazo é "indefinido": nunca é apresentado como vencido. */
export function situacaoDaData(data?: string): SituacaoDoPrazo {
  if (!data || !hasValidDate(data)) return 'indefinido';
  const dias = daysUntil(data);
  if (dias < 0) return 'vencido';
  if (dias <= JANELA_DE_ALERTA_DIAS) return 'proximo';
  return 'regular';
}

export type DocIndicatorCategory = 'vigente' | 'proximo' | 'vencido' | 'pendente_no_prazo' | 'baixado_cancelado';

/** Documento encerrado por uma operação (baixa, cancelamento ou substituição): sai dos alertas. */
export function documentoEncerrado(doc: ControlledDocument): boolean {
  return doc.situacao === 'Baixado' || doc.situacao === 'Cancelado' || doc.situacao === 'Substituído';
}

/** Classificação dos Documentos Controlados (a mesma da aba Documentos Controlados do Controle). */
export function getDocIndicatorCategory(doc: ControlledDocument): DocIndicatorCategory {
  if (documentoEncerrado(doc)) {
    return 'baixado_cancelado';
  }
  const hasExpiry = hasValidDate(doc.vencimento);
  const days = hasExpiry ? daysUntil(doc.vencimento) : Number.POSITIVE_INFINITY;

  // Regra: documentos cuja validade terminou e ainda não foram regularizados (inclui Pendente de atualização vencido)
  if (doc.situacao === 'Vencido' || (hasExpiry && days < 0)) {
    return 'vencido';
  }
  // Dentro da janela de alerta configurada (30 dias) ou explicitamente sinalizados como Próximo do vencimento
  if (doc.situacao === 'Próximo do vencimento' || (hasExpiry && days >= 0 && days <= JANELA_DE_ALERTA_DIAS)) {
    return 'proximo';
  }
  if (doc.situacao === 'Ativo') {
    return 'vigente';
  }
  // Pendente de atualização ainda dentro do prazo (não vencido e não regularizado como Ativo)
  return 'pendente_no_prazo';
}

export const SITUACAO_DO_PRAZO_DO_DOCUMENTO: Record<DocIndicatorCategory, SituacaoDoPrazo> = {
  vencido: 'vencido',
  proximo: 'proximo',
  vigente: 'regular',
  pendente_no_prazo: 'regular',
  baixado_cancelado: 'indefinido',
};

// Documentos Controlados: a situação exibida é calculada a cada exibição a partir da data de
// vencimento registrada e da data atual do computador. A situação gravada só decide os
// encerramentos (Baixado, Cancelado, Substituído), a "Pendente de atualização" ainda no prazo e
// o "Vencido" gravado, que continua vencido até uma renovação ou substituição. Controle ›
// Documentos Controlados, a aba Documentos Controlados do contrato, o card Próximos vencimentos,
// o card Pendências, a Visão Geral, o menu lateral e o checklist de encerramento usam esta regra.

/** Situação real do documento, a mesma em todas as telas. */
export function situacaoDoDocumento(doc: ControlledDocument): ControlledDocStatus {
  switch (getDocIndicatorCategory(doc)) {
    case 'baixado_cancelado':
      return doc.situacao;
    case 'vencido':
      return 'Vencido';
    case 'proximo':
      return 'Próximo do vencimento';
    case 'pendente_no_prazo':
      return 'Pendente de atualização';
    default:
      return 'Ativo';
  }
}

/** Condição temporal por extenso ("Vencido há 2 dias", "Vence em 19 dias"); vazio fora dos alertas. */
export function prazoDoDocumentoPorExtenso(doc: ControlledDocument): string {
  if (!hasValidDate(doc.vencimento)) return '';
  const situacao = SITUACAO_DO_PRAZO_DO_DOCUMENTO[getDocIndicatorCategory(doc)];
  if (situacao !== 'vencido' && situacao !== 'proximo') return '';
  // "Vencido" gravado com data futura: sem contagem de dias
  if (situacao === 'vencido' && daysUntil(doc.vencimento) >= 0) return '';
  return descreverPrazo(situacao, doc.vencimento);
}

/** Documento que exige regularização: vencido, próximo do vencimento ou pendente de atualização. */
export function documentoExigeAtencao(doc: ControlledDocument): boolean {
  const categoria = getDocIndicatorCategory(doc);
  return categoria === 'vencido' || categoria === 'proximo' || categoria === 'pendente_no_prazo';
}

export type TipoDeControle = 'reajuste' | 'renovacao' | 'encerramento';

export interface PrazoDeControle {
  tipo: TipoDeControle;
  /** Nome do evento contratual, como aparece no card Próximos vencimentos. */
  evento: string;
  data?: string;
  situacao: SituacaoDoPrazo;
  /** Situação do prazo por extenso ("Vencido", "Próximo", "Decisão registrada"...). */
  descricao: string;
}

const DECISOES_QUE_RESOLVEM_A_CONTINUIDADE: Contract['decisaoContinuidade'][] = [
  'Novo contrato',
  'Termo aditivo',
  'Encerramento',
];

export const descreverPrazo = (situacao: SituacaoDoPrazo, data?: string): string => {
  if (situacao === 'vencido' && data) return `Vencido há ${Math.abs(daysUntil(data))} dias`;
  if (situacao === 'proximo' && data) {
    const dias = daysUntil(data);
    return dias === 0 ? 'Vence hoje' : `Vence em ${dias} dias`;
  }
  return ROTULO_DA_SITUACAO_DO_PRAZO[situacao];
};

/** D-111: data-limite de manifestação ainda sem resposta (a atendida por aditivo que prorrogou a vigência não conta). */
export const manifestacaoEmAberto = (
  c: Pick<Contract, 'dataLimiteManifestacao' | 'manifestacaoAtendida'>
): string | undefined =>
  c.dataLimiteManifestacao && c.dataLimiteManifestacao !== c.manifestacaoAtendida ? c.dataLimiteManifestacao : undefined;

/**
 * Prazos de controle do contrato, lidos só dos dados cadastrados: o término da vigência, a data-limite
 * de manifestação da continuidade e os reajustes do Controle ainda não concluídos. Nenhuma data é
 * criada ou estimada. Contratos encerrados não têm prazos em aberto.
 */
export function prazosDeControle(contract: Contract, adjustments: ContractAdjustment[]): PrazoDeControle[] {
  // Encerrado e Cancelado (proposta cancelada) não têm prazos em aberto
  if (contract.situacao === 'Encerrado' || contract.situacao === 'Cancelado') return [];
  const prazos: PrazoDeControle[] = [];

  // Reajuste: cada reajuste previsto e ainda não iniciado (D-102). Iniciado ("Reajuste em negociação"),
  // aprovado ou recusado, deixa de ser pendência de início e não gera mais alerta de prazo.
  const reajustesEmAberto = adjustments.filter((a) => a.contratoId === contract.id && a.situacao === 'Programado');
  if (reajustesEmAberto.length > 0) {
    reajustesEmAberto.forEach((a) => {
      const situacao = situacaoDaData(a.proximoReajuste);
      prazos.push({
        tipo: 'reajuste',
        evento: `Reajuste (${a.indice})`,
        data: a.proximoReajuste,
        situacao,
        descricao: descreverPrazo(situacao, a.proximoReajuste),
      });
    });
  } else {
    prazos.push({
      tipo: 'reajuste',
      evento: 'Reajuste',
      situacao: 'indefinido',
      descricao:
        contract.periodicidadeReajuste === 'Sem reajuste'
          ? 'Não aplicável'
          : 'Sem reajuste em aberto',
    });
  }

  // Renovação/continuidade: data-limite de manifestação; resolvida quando há decisão registrada
  const decisao = DECISOES_QUE_RESOLVEM_A_CONTINUIDADE.includes(contract.decisaoContinuidade)
    ? contract.decisaoContinuidade
    : hasValidDate(contract.dataLimiteManifestacao) && !manifestacaoEmAberto(contract)
    ? 'Termo aditivo'
    : undefined;
  const decidida = Boolean(decisao);
  if (hasValidDate(contract.dataLimiteManifestacao)) {
    const situacao = decidida ? 'regular' : situacaoDaData(contract.dataLimiteManifestacao);
    prazos.push({
      tipo: 'renovacao',
      evento: 'Renovação (manifestação)',
      data: contract.dataLimiteManifestacao,
      situacao,
      descricao: decidida
        ? `Decisão registrada: ${decisao}`
        : descreverPrazo(situacao, contract.dataLimiteManifestacao),
    });
  } else {
    prazos.push({
      tipo: 'renovacao',
      evento: 'Renovação (manifestação)',
      situacao: 'indefinido',
      descricao:
        contract.modalidadeRenovacao === 'Não renovável' ? 'Não aplicável' : 'Prazo não definido',
    });
  }

  // Encerramento: término da vigência (mesmas faixas do Controle > Continuidade)
  const situacaoDoTermino = situacaoDaData(contract.dataTermino);
  prazos.push({
    tipo: 'encerramento',
    evento: 'Término da vigência',
    data: hasValidDate(contract.dataTermino) ? contract.dataTermino : undefined,
    situacao: situacaoDoTermino,
    descricao:
      situacaoDoTermino === 'indefinido'
        ? 'Vigência não definida'
        : descreverPrazo(situacaoDoTermino, contract.dataTermino),
  });

  return prazos;
}

export interface AlertaDeControle {
  tipo: TipoDeControle;
  situacao: SituacaoDoPrazo;
  rotulo: string;
}

const ROTULO_DO_ALERTA: Record<TipoDeControle, Record<'vencido' | 'proximo', string>> = {
  reajuste: { vencido: 'Reajuste vencido', proximo: 'Reajuste próximo' },
  renovacao: { vencido: 'Renovação vencida', proximo: 'Renovação próxima' },
  encerramento: { vencido: 'Encerramento vencido', proximo: 'Encerramento próximo' },
};

/**
 * Alertas da coluna "Alertas de controle": um por tipo de prazo vencido ou próximo (o mais grave,
 * quando o contrato tem mais de um reajuste em aberto). Lista vazia quando não há alerta.
 */
export function alertasDeControle(contract: Contract, adjustments: ContractAdjustment[]): AlertaDeControle[] {
  const pior = new Map<TipoDeControle, SituacaoDoPrazo>();
  prazosDeControle(contract, adjustments).forEach((p) => {
    const atual = pior.get(p.tipo);
    if (!atual || GRAVIDADE[p.situacao] > GRAVIDADE[atual]) pior.set(p.tipo, p.situacao);
  });
  const alertas: AlertaDeControle[] = [];
  (['reajuste', 'renovacao', 'encerramento'] as const).forEach((tipo) => {
    const situacao = pior.get(tipo);
    if (situacao === 'vencido' || situacao === 'proximo') {
      alertas.push({ tipo, situacao, rotulo: ROTULO_DO_ALERTA[tipo][situacao] });
    }
  });
  // Vencidos primeiro, depois os próximos
  return alertas.sort((a, b) => GRAVIDADE[b.situacao] - GRAVIDADE[a.situacao]);
}

/** Há ao menos um prazo definido e todos regulares: a coluna mostra "Nenhum alerta" em verde. */
export function temPrazoDefinido(contract: Contract, adjustments: ContractAdjustment[]): boolean {
  return prazosDeControle(contract, adjustments).some((p) => p.situacao !== 'indefinido');
}

// Obrigações contratuais: a situação de execução (Pendente, Em andamento, Concluída) e a
// condição do prazo (dentro do prazo ou vencida) são informações separadas e aparecem juntas.
// Controle › Obrigações, o card Pendências do contrato e a Visão Geral usam esta mesma regra.

export type SituacaoDeExecucao = 'Pendente' | 'Em andamento' | 'Concluída';

/**
 * Situação de execução da obrigação. O valor "Atrasada" gravado nos dados iniciais não é uma
 * situação de execução: é tratado como "Pendente" (D-57). O dado gravado não muda.
 */
export function situacaoDeExecucao(obrigacao: ContractObligation): SituacaoDeExecucao {
  return obrigacao.situacao === 'Atrasada' ? 'Pendente' : obrigacao.situacao;
}

/**
 * Vencida: não concluída e com a data atual posterior à data-limite. Calculada a cada exibição,
 * então muda sozinha quando o prazo passa ou quando a data-limite é alterada. Sem data-limite,
 * nunca é vencida.
 */
export function obrigacaoVencida(obrigacao: ContractObligation): boolean {
  return (
    situacaoDeExecucao(obrigacao) !== 'Concluída' &&
    hasValidDate(obrigacao.prazo) &&
    daysUntil(obrigacao.prazo) < 0
  );
}

/**
 * Grupo da obrigação nos contadores e filtros: "Atrasada" reúne todas as não concluídas com
 * prazo vencido (pendentes ou em andamento); "Pendente" e "Em andamento" ficam só com as que
 * estão dentro do prazo; "Concluída" nunca conta como atrasada.
 */
export function grupoDaObrigacao(obrigacao: ContractObligation): ObligationStatus {
  const execucao = situacaoDeExecucao(obrigacao);
  if (execucao === 'Concluída') return 'Concluída';
  return obrigacaoVencida(obrigacao) ? 'Atrasada' : execucao;
}
