import type {
  AvisoDeAtividade,
  CommercialActivity,
  Contract,
  ContractComplementaryPending,
  ContractObligation,
  DemandaJuridica,
  ObligationDepartment,
  PrioridadeDaDemanda,
  UserProfile,
} from '../types/estos';
import { daysUntil, getContractDisplayCode, hasValidDate } from './formatters';
import { demandaEncerrada, parteDoContrato } from './demandasJuridicas';
import { departamentoDaPendencia, JANELA_DA_PENDENCIA_DIAS } from './pendenciasDoContrato';
import { rotuloDaObrigatoriedade } from './planejamentoDeEncerramento';
import { responsavelIndividual } from './responsavelIndividual';
import { aditivoFinalizado, planejamentoAtivo } from './situacoesDoContrato';
import { situacaoDeExecucao } from './prazosDeControle';
import { contratoDeSuprimentos, departamentoGestor, ORIGEM_DA_VALIDACAO } from './validacaoDeMinuta';

// D-133: Minhas Atividades. A central só lê os registros originais: cada atividade é uma referência (categoria + id do
// registro), montada a cada exibição. Nada é copiado nem gravado aqui, então prazo, situação e responsável acompanham o
// registro, e a execução acontece na funcionalidade de origem.
// D-134: a mesma leitura alimenta a gestão de responsáveis (atribuicaoDeAtividades). Aqui entram também as atividades só do
// departamento, sem responsável, que Minhas Atividades não mostra.

// D-137: a central também mostra os processos com responsável próprio (utils/processosComResponsavel).

/** Módulo que guarda o registro. Em "processos", o responsável é do próprio processo e só muda lá. */
export type CategoriaDeAtividade = 'obrigacoes' | 'encerramento' | 'pendencias' | 'demandas' | 'comerciais' | 'processos';

/** D-137: processo a que a atividade pertence. O agrupamento da tela, por departamento, sai daqui (atividades/agrupamentos). */
export type ProcessoDaAtividade =
  | 'contratos'
  | 'pendencias'
  | 'reajustes'
  | 'renovacoes'
  | 'aditivos'
  | 'encerramentos'
  | 'demandas'
  | 'documentos'
  | 'oportunidades'
  | 'propostas'
  | 'solicitacoes'; // D-138

/** D-137: registro de origem que a atividade abre. `registroId` é o item a destacar na tela. */
export type DestinoDaAtividade =
  | { tela: 'contrato'; contratoId: string; aba: string; aditivoId?: string; registroId?: string }
  | { tela: 'planejamento'; contratoId: string; registroId?: string }
  | { tela: 'cliente'; clienteId: string; registroId: string }
  | { tela: 'demanda' | 'atividade' | 'proposta' | 'solicitacao'; id: string };

/** Grupo dos indicadores. "Encerrada" (cancelada, congelada ou não aplicável) conta como finalizada, sem conclusão. */
export type GrupoDaAtividade = 'Pendente' | 'Em andamento' | 'Concluída' | 'Encerrada';

export interface Atividade {
  chave: string; // categoria:id do registro original
  categoria: CategoriaDeAtividade;
  processo: ProcessoDaAtividade;
  destino: DestinoDaAtividade;
  registroId: string;
  contratoId?: string;
  descricao: string;
  detalhe?: string;
  origem: string;
  referencia: string;
  detalheDaReferencia?: string;
  departamento: ObligationDepartment;
  responsavel?: string; // sem ele, a atividade está disponível para o departamento assumir
  prioridade?: PrioridadeDaDemanda; // só a demanda jurídica tem
  prazo?: string;
  alertaEmDias?: number; // janela de "Próxima do vencimento" do módulo de origem, quando é outra
  situacao: string; // a do módulo de origem
  grupo: GrupoDaAtividade;
  aditivoId?: string; // pendência de um termo aditivo
  criadaEm?: string;
  criadaPor?: string;
}

/** Registros originais das atividades, um conjunto por módulo. */
export interface RegistrosDeOrigem {
  contracts: Contract[];
  obligations: ContractObligation[];
  demandas: DemandaJuridica[];
  atividades: CommercialActivity[];
}

/** Identificador único da atividade no EstOS. */
export const chave = (categoria: CategoriaDeAtividade, id: string) => `${categoria}:${id}`;

/** A pendência do Comercial é a própria atividade do CRM. */
export const chaveDaPendencia = (p: Pick<ContractComplementaryPending, 'id' | 'atividadeId'>): string =>
  p.atividadeId ? chave('comerciais', p.atividadeId) : chave('pendencias', p.id);

export const atividadeEmAberto = (a: Pick<Atividade, 'grupo'>): boolean => a.grupo === 'Pendente' || a.grupo === 'Em andamento';

/** Atraso calculado do prazo; a situação do módulo de origem continua a mesma ao lado dele. */
export const atividadeAtrasada = (a: Pick<Atividade, 'grupo' | 'prazo'>): boolean =>
  atividadeEmAberto(a) && hasValidDate(a.prazo) && daysUntil(a.prazo!) < 0;

/** Tem janela de execução própria. As demais são tratadas na tela do registro. */
export const atividadeExecutavel = (a: Pick<Atividade, 'categoria' | 'grupo' | 'aditivoId'>): boolean =>
  atividadeEmAberto(a) && !a.aditivoId && a.categoria !== 'demandas' && a.categoria !== 'processos';

export type PrazoDaAtividade = 'Atrasada' | 'Próxima do vencimento' | 'No prazo' | 'Sem prazo' | 'Encerrada';

export function prazoDaAtividade(a: Pick<Atividade, 'grupo' | 'prazo' | 'alertaEmDias'>): PrazoDaAtividade {
  if (!atividadeEmAberto(a)) return 'Encerrada';
  if (!hasValidDate(a.prazo)) return 'Sem prazo';
  const dias = daysUntil(a.prazo!);
  if (dias < 0) return 'Atrasada';
  return dias <= (a.alertaEmDias ?? JANELA_DA_PENDENCIA_DIAS) ? 'Próxima do vencimento' : 'No prazo';
}

/** Referência ao contrato, igual em todas as atividades dele. */
export const referenciaDoContrato = (c: Contract) => ({
  contratoId: c.id,
  referencia: getContractDisplayCode(c),
  detalheDaReferencia: parteDoContrato(c),
});

/** Todas as atividades, com ou sem responsável individual. Minhas Atividades recebe só as da pessoa (`daPessoa`). */
export function atividadesDosRegistros({ contracts, obligations, demandas, atividades }: RegistrosDeOrigem): Atividade[] {
  const contratos = new Map(contracts.map((c) => [c.id, c]));
  // A obrigação de validação de minuta é a própria demanda jurídica: aparece uma vez, em Demandas jurídicas
  const obrigacoes = obligations.flatMap((o): Atividade[] => {
    const c = contratos.get(o.contratoId);
    if (!c || o.demandaId) return [];
    return [
      {
        ...referenciaDoContrato(c),
        chave: chave('obrigacoes', o.id),
        categoria: 'obrigacoes',
        processo: 'contratos',
        destino: { tela: 'contrato', contratoId: c.id, aba: 'obrigacoes', registroId: o.id },
        registroId: o.id,
        descricao: o.descricao,
        detalhe: o.exigeDocumento ? `Exige documento: ${o.tipoDocumentoExigido}` : undefined,
        origem: contratoDeSuprimentos(c) ? 'Suprimentos › Contratos' : 'Gestão de Contratos',
        departamento: o.departamento,
        responsavel: responsavelIndividual(o.responsavel),
        prazo: o.prazo,
        situacao: situacaoDeExecucao(o),
        grupo: situacaoDeExecucao(o),
      },
    ];
  });

  const doEncerramento = contracts.flatMap((c) =>
    (planejamentoAtivo(c)?.obrigacoes ?? [])
      .filter((o) => o.encaminhadaEm)
      .map(
        (o): Atividade => ({
          ...referenciaDoContrato(c),
          chave: chave('encerramento', o.id),
          categoria: 'encerramento',
          processo: 'encerramentos',
          destino: { tela: 'planejamento', contratoId: c.id, registroId: o.id },
          registroId: o.id,
          descricao: o.titulo,
          detalhe: rotuloDaObrigatoriedade(o),
          origem: 'Planejamento de Encerramento',
          departamento: o.departamento,
          responsavel: responsavelIndividual(o.responsavel),
          criadaEm: o.cadastradaEm,
          criadaPor: o.cadastradaPor,
          prazo: o.prazo,
          situacao: o.status,
          grupo: o.status === 'Não aplicável' ? 'Encerrada' : o.status,
        })
      )
  );

  // A pendência do Comercial é a própria atividade do CRM: aparece uma vez, em Atividades comerciais
  const pendencias = contracts.flatMap((c): Atividade[] => [
    ...(c.pendenciasComercial ?? [])
      .filter((p) => !p.atividadeId)
      .map((p): Atividade => ({
        ...referenciaDoContrato(c),
        chave: chave('pendencias', p.id),
        categoria: 'pendencias',
        processo: 'pendencias',
        destino: { tela: 'contrato', contratoId: c.id, aba: 'resumo', registroId: p.id },
        registroId: p.id,
        descricao: p.descricao,
        detalhe: `Para ${departamentoDaPendencia(p)} · registrada por ${p.usuario}`,
        origem: 'Pendência do contrato',
        departamento: departamentoDaPendencia(p),
        responsavel: responsavelIndividual(p.responsavel),
        criadaEm: p.data,
        criadaPor: p.usuario,
        prazo: p.prazoResposta,
        // D-135: a pendência aguarda atendimento até ser respondida; o prazo é indicador à parte
        situacao: p.resolvida ? 'Concluída' : 'Pendente',
        grupo: p.resolvida ? 'Concluída' : 'Pendente',
      })),
    ...c.aditivos.flatMap((ad) =>
      (ad.pendencias ?? []).map((p): Atividade => ({
        ...referenciaDoContrato(c),
        chave: chave('pendencias', p.id),
        categoria: 'pendencias',
        processo: 'aditivos',
        destino: { tela: 'contrato', contratoId: c.id, aba: 'continuidade', aditivoId: ad.id },
        registroId: p.id,
        aditivoId: ad.id,
        descricao: p.descricao,
        detalhe: `${ad.identificacao} · registrada por ${p.registradoPor}`,
        origem: 'Pendência do termo aditivo',
        departamento: departamentoGestor(c),
        responsavel: responsavelIndividual(p.responsavel),
        criadaEm: p.dataRegistro,
        criadaPor: p.registradoPor,
        situacao: p.situacao,
        // No termo assinado ou cancelado, a pendência que ficou aberta não tem mais o que tratar
        grupo: p.situacao === 'Resolvida' ? 'Concluída' : aditivoFinalizado(ad) ? 'Encerrada' : 'Pendente',
      }))
    ),
  ]);

  const dasDemandas = demandas.map((d): Atividade => {
    const c = d.contratoId ? contratos.get(d.contratoId) : undefined;
    return {
      chave: chave('demandas', d.id),
      categoria: 'demandas',
      processo: 'demandas',
      destino: { tela: 'demanda', id: d.id },
      registroId: d.id,
      descricao: d.assunto,
      detalhe: d.tipo,
      origem: d.validacao ? ORIGEM_DA_VALIDACAO : `Solicitação de ${d.departamento}`,
      referencia: d.codigo,
      detalheDaReferencia: c && `${getContractDisplayCode(c)} · ${parteDoContrato(c)}`,
      departamento: 'Jurídico',
      responsavel: responsavelIndividual(d.responsavel),
      criadaEm: d.criadaEm,
      criadaPor: d.criadaPor,
      prioridade: d.prioridade || undefined,
      prazo: d.prazo,
      situacao: d.situacao,
      grupo:
        d.situacao === 'Pendente'
          ? 'Pendente'
          : d.situacao === 'Concluída'
          ? 'Concluída'
          : demandaEncerrada(d)
          ? 'Encerrada'
          : 'Em andamento',
    };
  });

  const doComercial = atividades.map((a): Atividade => {
    const c = contratos.get(a.contratoId);
    return {
      chave: chave('comerciais', a.id),
      categoria: 'comerciais',
      processo: 'pendencias',
      destino: { tela: 'atividade', id: a.id },
      registroId: a.id,
      descricao: a.descricao,
      detalhe: `Pedida por ${a.criadaPor}`,
      origem: 'CRM › Atividades',
      referencia: c ? getContractDisplayCode(c) : a.contratoDeSuprimentos ?? '—',
      detalheDaReferencia: c && parteDoContrato(c),
      departamento: 'Comercial',
      responsavel: responsavelIndividual(a.responsavel),
      criadaEm: a.criadaEm,
      criadaPor: a.criadaPor,
      // O prazo é o da pendência que gerou a atividade
      prazo: c?.pendenciasComercial?.find((p) => p.id === a.pendenciaId)?.prazoResposta,
      situacao: a.situacao,
      grupo: a.situacao,
    };
  });

  return [...obrigacoes, ...doEncerramento, ...pendencias, ...dasDemandas, ...doComercial];
}

export const daPessoa = (atividades: Atividade[], pessoa: Pick<UserProfile, 'nome'>): Atividade[] =>
  atividades.filter((a) => a.responsavel === pessoa.nome);

/** D-136: atrasada, próxima do vencimento, pendente, em andamento e finalizada, nesta ordem. */
const prioridadeDaAtividade = (a: Atividade): number => {
  const prazo = prazoDaAtividade(a);
  if (prazo === 'Atrasada') return 0;
  if (prazo === 'Próxima do vencimento') return 1;
  if (a.grupo === 'Pendente') return 2;
  return a.grupo === 'Em andamento' ? 3 : 4;
};

/** Pela prioridade e, dentro dela, pelo prazo mais próximo; nas finalizadas, a mais recente primeiro. */
export const naOrdemDePrioridade = (a: Atividade, b: Atividade): number => {
  const prioridade = prioridadeDaAtividade(a) - prioridadeDaAtividade(b);
  if (prioridade !== 0) return prioridade;
  const prazoA = a.prazo || '9999';
  const prazoB = b.prazo || '9999';
  return atividadeEmAberto(a) ? prazoA.localeCompare(prazoB) : prazoB.localeCompare(prazoA);
};

/** Avisos da pessoa, da atividade como está agora. A reatribuída a outra pessoa deixa de aparecer aqui também. */
export const avisosDaPessoa = (
  avisos: AvisoDeAtividade[],
  minhas: Atividade[],
  pessoa: Pick<UserProfile, 'nome'>
): Array<{ aviso: AvisoDeAtividade; atividade: Atividade }> =>
  avisos.flatMap((aviso) => {
    const atividade = aviso.responsavel === pessoa.nome ? minhas.find((a) => a.chave === aviso.atividade) : undefined;
    return atividade ? [{ aviso, atividade }] : [];
  });

// ---------- Acesso ----------

/** Departamentos com módulo próprio no EstOS. Os demais usam só Minhas Atividades. */
export const operaModulos = (u: Pick<UserProfile, 'area'>): boolean =>
  ['Jurídico', 'Comercial', 'Suprimentos', 'Gestão'].includes(u.area);
