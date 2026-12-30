import type {
  Client,
  Contract,
  ContractAddendum,
  ContractAdjustment,
  ControlledDocument,
  Opportunity,
  Proposal,
  ProposalStatus,
  Solicitacao,
} from '../types/estos';
import { acompanhar, type RegistrosDeControle } from './controleDasSolicitacoes';
import { daysUntil, formatDateBR, hasValidDate } from './formatters';
import { Atividade, chave, GrupoDaAtividade, referenciaDoContrato } from './minhasAtividades';
import {
  documentoExigeAtencao,
  JANELA_DE_ALERTA_DIAS,
  manifestacaoEmAberto,
  situacaoDaData,
  situacaoDoDocumento,
} from './prazosDeControle';
import {
  dataPrevistaDoReajuste,
  formalizacaoPendente,
  reajusteEmAndamento,
  reajusteNaoIniciado,
  situacaoDoReajuste,
} from './reajustes';
import { responsavelIndividual } from './responsavelIndividual';
import { emEncerramento, estaEmPendentes } from './situacoesDoContrato';
import { departamentoGestor } from './validacaoDeMinuta';
import { SITUACOES_QUE_EXPIRAM } from './validadeDaProposta';

// D-137: processos que já têm responsável no próprio registro e passam a aparecer em Minhas Atividades enquanto pedem ação.
// Só leitura: quem responde, a situação e os prazos continuam definidos no módulo de origem, com os mesmos critérios do
// Controle e do CRM. Por isso ficam fora da gestão de atribuições (D-134), que não muda.

export interface RegistrosDosProcessos extends RegistrosDeControle {
  contracts: Contract[];
  adjustments: ContractAdjustment[];
  controlledDocs: ControlledDocument[];
  proposals: Proposal[];
  opportunities: Opportunity[];
  clients: Client[];
  solicitacoes: Solicitacao[];
}

/** Janela em que o Controle começa a acompanhar o término da vigência. */
const DIAS_PARA_O_TERMINO = 90;

const base = (tipo: string, id: string) => ({
  chave: chave('processos', `${tipo}-${id}`),
  categoria: 'processos' as const,
  registroId: id,
});

/** Contrato assumido pelo Jurídico, da análise até a assinatura. A solicitação só entra depois de assumida. */
function daElaboracao(c: Contract): Atividade[] {
  const emElaboracao = c.situacao !== 'Solicitação pendente' && (estaEmPendentes(c) || c.situacao === 'Pendente de assinatura');
  if (!emElaboracao) return [];
  return [
    {
      ...referenciaDoContrato(c),
      ...base('contrato', c.id),
      processo: 'contratos',
      destino: { tela: 'contrato', contratoId: c.id, aba: 'resumo' },
      descricao: c.titulo,
      detalhe: 'Elaboração e formalização do contrato',
      origem: estaEmPendentes(c) ? 'Contratos Pendentes' : 'Gestão de Contratos',
      departamento: departamentoGestor(c),
      responsavel: responsavelIndividual(c.responsavelJuridico),
      situacao: c.situacao,
      grupo: 'Em andamento',
    },
  ];
}

/** Contrato em vigor que aguarda a decisão de continuidade, pelos critérios de Controle › Continuidade. */
function daRenovacao(c: Contract): Atividade[] {
  const emVigor = !estaEmPendentes(c) && !emEncerramento(c) && !['Pendente de assinatura', 'Encerrado', 'Cancelado'].includes(c.situacao);
  const semDecisao = c.decisaoContinuidade === 'Pendente de análise' || c.decisaoContinuidade === 'Em análise';
  if (!emVigor || !semDecisao) return [];
  const manifestacao = manifestacaoEmAberto(c);
  const pedeAcao =
    c.decisaoContinuidade === 'Em análise' ||
    (hasValidDate(c.dataTermino) && daysUntil(c.dataTermino) <= DIAS_PARA_O_TERMINO) ||
    ['vencido', 'proximo'].includes(situacaoDaData(manifestacao));
  if (!pedeAcao) return [];
  return [
    {
      ...referenciaDoContrato(c),
      ...base('renovacao', c.id),
      processo: 'renovacoes',
      destino: { tela: 'contrato', contratoId: c.id, aba: 'continuidade' },
      descricao: 'Definir a continuidade do contrato',
      detalhe: `${c.titulo} · prazo: ${manifestacao ? 'data-limite de manifestação' : 'término da vigência'}`,
      origem: 'Controle › Continuidade',
      departamento: departamentoGestor(c),
      responsavel: responsavelIndividual(c.responsavelRenovacao) ?? responsavelIndividual(c.responsavelJuridico),
      prazo: manifestacao ?? c.dataTermino,
      alertaEmDias: JANELA_DE_ALERTA_DIAS,
      situacao: c.decisaoContinuidade,
      grupo: c.decisaoContinuidade === 'Em análise' ? 'Em andamento' : 'Pendente',
    },
  ];
}

/** Condução do encerramento e itens do checklist, cada um com o seu responsável. */
function doEncerramento(c: Contract): Atividade[] {
  const encerrado = c.situacao === 'Encerrado';
  if (!emEncerramento(c) && !(encerrado && c.processoEncerramento)) return [];
  const comum = { ...referenciaDoContrato(c), processo: 'encerramentos' as const, departamento: departamentoGestor(c) };
  const noChecklist = { tela: 'contrato' as const, contratoId: c.id, aba: 'checklist' };
  return [
    {
      ...comum,
      ...base('encerramento', c.id),
      destino: c.processoEncerramento ? noChecklist : { tela: 'planejamento', contratoId: c.id },
      descricao: 'Conduzir o encerramento do contrato',
      detalhe: c.titulo,
      origem: c.processoEncerramento ? 'Checklist de Encerramento' : 'Planejamento de Encerramento',
      responsavel: responsavelIndividual(c.responsavelJuridico),
      situacao: c.situacao,
      grupo: encerrado ? 'Concluída' : 'Em andamento',
    },
    ...(c.processoEncerramento?.itens ?? []).map(
      (i): Atividade => ({
        ...comum,
        ...base('checklist', `${c.id}-${i.id}`),
        destino: { ...noChecklist, registroId: i.id },
        descricao: i.descricao,
        detalhe: i.obrigatorio ? 'Obrigatório' : 'Opcional',
        origem: 'Checklist de Encerramento',
        responsavel: responsavelIndividual(i.responsavel),
        situacao: i.situacao,
        grupo: i.situacao === 'Concluído' ? 'Concluída' : i.situacao === 'Não aplicável' ? 'Encerrada' : 'Pendente',
      })
    ),
  ];
}

/** Termo aditivo, a partir de quando alguém o assume. Assinado, ainda falta informar os departamentos (D-130). */
function doAditivo(c: Contract, ad: ContractAddendum): Atividade {
  const faltaInformar = ad.situacaoFormalizacao === 'Assinado' && ad.informacoesAosDepartamentos === 'Pendente';
  return {
    ...referenciaDoContrato(c),
    ...base('aditivo', ad.id),
    processo: 'aditivos',
    destino: { tela: 'contrato', contratoId: c.id, aba: 'continuidade', aditivoId: ad.id },
    descricao: `${ad.identificacao} · ${ad.finalidade}`,
    detalhe: faltaInformar ? 'Falta enviar as informações aos departamentos' : ad.objeto,
    origem: 'Termos aditivos',
    departamento: departamentoGestor(c),
    responsavel: responsavelIndividual(ad.assumidoPor),
    situacao: ad.situacaoFormalizacao,
    grupo:
      ad.situacaoFormalizacao === 'Cancelado'
        ? 'Encerrada'
        : ad.situacaoFormalizacao === 'Assinado' && !faltaInformar
        ? 'Concluída'
        : 'Em andamento',
  };
}

/**
 * Reajuste a iniciar (próximo do vencimento ou vencido) ou já iniciado. Aprovado, continua em andamento até a formalização
 * ser definida; dali em diante, o trabalho é do termo aditivo, que é outra atividade.
 */
function doReajuste(a: ContractAdjustment, c: Contract): Atividade[] {
  const situacao = situacaoDoReajuste(a);
  if (situacao === 'Programado') return [];
  const aIniciar = reajusteNaoIniciado(a);
  return [
    {
      ...referenciaDoContrato(c),
      ...base('reajuste', a.id),
      processo: 'reajustes',
      destino: { tela: 'contrato', contratoId: c.id, aba: 'reajustes', registroId: a.id },
      descricao: [a.identificacao || 'Reajuste', a.indice].filter(Boolean).join(' · '),
      detalhe: aIniciar ? 'A iniciar' : [a.modelo, a.etapa && reajusteEmAndamento(a) && `etapa ${a.etapa}`].filter(Boolean).join(' · ') || undefined,
      origem: 'Reajustes do contrato',
      departamento: departamentoGestor(c),
      responsavel: responsavelIndividual(a.responsavel),
      // Iniciado, o reajuste deixa de ter prazo de início (D-102)
      prazo: aIniciar ? dataPrevistaDoReajuste(a) : undefined,
      alertaEmDias: JANELA_DE_ALERTA_DIAS,
      situacao,
      grupo: aIniciar
        ? 'Pendente'
        : reajusteEmAndamento(a) || formalizacaoPendente(a, c)
        ? 'Em andamento'
        : situacao === 'Aprovado'
        ? 'Concluída'
        : 'Encerrada',
    },
  ];
}

const doDocumento = (d: ControlledDocument, c: Contract): Atividade => ({
  ...referenciaDoContrato(c),
  ...base('documento', d.id),
  processo: 'documentos',
  destino: { tela: 'contrato', contratoId: c.id, aba: 'documentos', registroId: d.id },
  descricao: d.documento,
  detalhe: [d.tipo, d.numero].filter(Boolean).join(' · '),
  origem: 'Documentos controlados',
  departamento: departamentoGestor(c),
  responsavel: responsavelIndividual(d.responsavel),
  prazo: d.vencimento,
  alertaEmDias: JANELA_DE_ALERTA_DIAS,
  situacao: situacaoDoDocumento(d),
  grupo: 'Pendente',
});

const GRUPO_DA_PROPOSTA: Record<ProposalStatus, GrupoDaAtividade> = {
  Rascunho: 'Pendente',
  'Em elaboração': 'Em andamento',
  Enviada: 'Em andamento',
  'Em negociação': 'Em andamento',
  'Necessário reavaliação': 'Pendente',
  Aprovada: 'Concluída',
  Recusada: 'Encerrada',
  Cancelada: 'Encerrada',
  Expirada: 'Encerrada',
};

const GRUPO_DA_OPORTUNIDADE: Record<Opportunity['estagio'], GrupoDaAtividade> = {
  Qualificação: 'Pendente',
  'Levantamento Técnico': 'Em andamento',
  'Proposta em Elaboração': 'Em andamento',
  Negociação: 'Em andamento',
  Ganha: 'Concluída',
  Perdida: 'Encerrada',
};

/** D-138: identifica o pedido de informações de uma solicitação, na central e no sino. */
export const chaveDoPedido = (solicitacaoId: string) => base('solicitacao', solicitacaoId).chave;

/** Informações que o departamento pediu e o solicitante ainda não enviou. O restante se acompanha em Solicitações. */
function doPedidoDeInformacoes(s: Solicitacao, r: RegistrosDeControle): Atividade[] {
  const { pedido, situacao } = acompanhar(s, r);
  if (!pedido) return [];
  return [
    {
      ...base('solicitacao', s.id),
      processo: 'solicitacoes',
      destino: { tela: 'solicitacao', id: s.id },
      descricao: `Enviar informações: ${s.assunto}`,
      detalhe: pedido.detalhe,
      origem: 'Solicitações',
      referencia: s.codigo,
      detalheDaReferencia: `Departamento: ${s.formulario.departamento}`,
      departamento: s.formulario.departamento, // quem pediu; quem responde é o solicitante
      responsavel: s.solicitanteNome,
      criadaEm: pedido.data,
      criadaPor: pedido.usuario,
      situacao,
      grupo: 'Pendente',
    },
  ];
}

export function atividadesDosProcessos(r: RegistrosDosProcessos): Atividade[] {
  const contratos = new Map(r.contracts.map((c) => [c.id, c]));
  const cliente = new Map(r.clients.map((c) => [c.id, c.razaoSocial]));
  const comContrato = <T extends { contratoId: string }>(registros: T[], ler: (x: T, c: Contract) => Atividade[]) =>
    registros.flatMap((x) => {
      const c = contratos.get(x.contratoId);
      return c ? ler(x, c) : [];
    });

  return [
    ...r.contracts.flatMap((c) => [
      ...daElaboracao(c),
      ...daRenovacao(c),
      ...doEncerramento(c),
      ...c.aditivos.map((ad) => doAditivo(c, ad)),
    ]),
    ...comContrato(r.adjustments, doReajuste),
    ...comContrato(r.controlledDocs.filter(documentoExigeAtencao), (d, c) => [doDocumento(d, c)]),
    ...r.solicitacoes.flatMap((s) => doPedidoDeInformacoes(s, r)),
    ...r.opportunities.map(
      (o): Atividade => ({
        ...base('oportunidade', o.id),
        processo: 'oportunidades',
        destino: { tela: 'cliente', clienteId: o.clienteId, registroId: o.id },
        descricao: o.titulo,
        // É uma estimativa do Comercial, não um prazo: não gera atraso
        detalhe: hasValidDate(o.previsaoFechamento) ? `Previsão de fechamento ${formatDateBR(o.previsaoFechamento)}` : undefined,
        origem: 'CRM › Clientes',
        referencia: o.codigo,
        detalheDaReferencia: cliente.get(o.clienteId),
        departamento: 'Comercial',
        responsavel: responsavelIndividual(o.responsavel),
        situacao: o.estagio,
        grupo: GRUPO_DA_OPORTUNIDADE[o.estagio],
      })
    ),
    ...r.proposals.map(
      (p): Atividade => ({
        ...base('proposta', p.id),
        processo: 'propostas',
        destino: { tela: 'proposta', id: p.id },
        descricao: p.titulo,
        detalhe: `Versão ${p.versao.replace(/^v/, '')}`,
        origem: 'CRM › Propostas',
        referencia: p.numero,
        detalheDaReferencia: cliente.get(p.clienteId),
        departamento: 'Comercial',
        responsavel: responsavelIndividual(p.responsavelComercial),
        // A validade só corre para a proposta já enviada ao cliente (D-90)
        prazo: SITUACOES_QUE_EXPIRAM.includes(p.situacao) ? p.validade : undefined,
        situacao: p.situacao,
        grupo: GRUPO_DA_PROPOSTA[p.situacao],
      })
    ),
  ];
}
