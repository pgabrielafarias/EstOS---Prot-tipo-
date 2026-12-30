import type { ContractComplementaryPending, RegistroDeAtribuicao } from '../types/estos';
import { ACAO_DA_ATRIBUICAO } from './atribuicaoDeAtividades';
import { acompanhar } from './controleDasSolicitacoes';
import { hasValidDate } from './formatters';
import type { Atividade, CategoriaDeAtividade, ProcessoDaAtividade, RegistrosDeOrigem } from './minhasAtividades';
import type { RegistrosDosProcessos } from './processosComResponsavel';

// D-142: as movimentações de cada atividade, lidas do histórico que o módulo de origem já guarda. Como na central (D-133),
// nada é gravado nem deduzido aqui: o registro sem histórico só mostra as datas que ele tem, e o que não tem nenhuma não
// aparece. Um processo novo precisa de uma linha em DO_PROCESSO, e o TypeScript acusa a que faltar.

export interface Movimentacao {
  id: string;
  atividade: Atividade;
  data: string; // YYYY-MM-DD HH:mm, ou só a data quando o módulo não guarda a hora
  acao: string;
  usuario?: string;
}

/** O que os históricos dos módulos têm em comum. */
interface Evento {
  id: string;
  data: string;
  acao: string;
  usuario?: string;
  detalhe?: string;
}

export type RegistrosComHistorico = RegistrosDeOrigem & RegistrosDosProcessos & { atribuicoes: RegistroDeAtribuicao[] };

type Leitor = (a: Atividade, r: RegistrosComHistorico) => Evento[];

/** Data guardada no próprio registro, quando ele não tem histórico. */
const daData = (a: Atividade, data: string | undefined, acao: string, usuario?: string): Evento[] =>
  hasValidDate(data) ? [{ id: `${a.chave}-${acao}`, data: data!, acao, usuario }] : [];

const contratoDe = (a: Atividade, r: RegistrosComHistorico) => r.contracts.find((c) => c.id === a.contratoId);

const atribuicoesDe = (a: Atividade, r: RegistrosComHistorico): Evento[] =>
  r.atribuicoes
    .filter((x) => x.atividade === a.chave)
    .map((x) => ({ id: x.id, data: x.data, usuario: x.usuario, acao: ACAO_DA_ATRIBUICAO[x.tipo] }));

const daPendencia = (a: Atividade, p: ContractComplementaryPending | undefined): Evento[] =>
  !p
    ? []
    : p.historico?.length
    ? p.historico
    : [
        ...daData(a, p.respondidaEm, 'Pendência concluída', p.respondidaPor),
        ...daData(a, p.data, 'Pendência registrada', p.usuario),
      ];

const DO_REGISTRO: Record<Exclude<CategoriaDeAtividade, 'processos'>, Leitor> = {
  // A obrigação não tem histórico próprio: valem as atribuições e a conclusão, com a hora que o contrato registrou
  obrigacoes: (a, r) => {
    const o = r.obligations.find((x) => x.id === a.registroId);
    const noContrato = contratoDe(a, r)?.historico.find(
      (h) => h.detalhe === a.descricao && h.acao.startsWith('Obrigação') && h.data.slice(0, 10) === o?.dataConclusao
    );
    return [
      ...(o?.situacao !== 'Concluída' ? [] : noContrato ? [noContrato] : daData(a, o.dataConclusao, 'Obrigação concluída')),
      ...atribuicoesDe(a, r),
    ];
  },
  encerramento: (a, r) => contratoDe(a, r)?.planejamentoEncerramento?.obrigacoes.find((o) => o.id === a.registroId)?.historico ?? [],
  pendencias: (a, r) => {
    const c = contratoDe(a, r);
    if (!a.aditivoId) return daPendencia(a, c?.pendenciasComercial?.find((p) => p.id === a.registroId));
    const p = c?.aditivos.find((ad) => ad.id === a.aditivoId)?.pendencias?.find((x) => x.id === a.registroId);
    return [
      ...daData(a, p?.dataResolucao, 'Pendência resolvida', p?.resolvidoPor),
      ...atribuicoesDe(a, r).filter((e) => e.acao !== ACAO_DA_ATRIBUICAO.Criação), // é o próprio registro da pendência
      ...daData(a, p?.dataRegistro, 'Pendência registrada', p?.registradoPor),
    ];
  },
  demandas: (a, r) => r.demandas.find((d) => d.id === a.registroId)?.historico ?? [],
  // A atividade do Comercial é uma pendência do contrato, mesmo quando ele não abre o contrato
  comerciais: (a, r) => {
    const x = r.atividades.find((atividade) => atividade.id === a.registroId);
    const pendencia = r.contracts.find((c) => c.id === x?.contratoId)?.pendenciasComercial?.find((p) => p.id === x?.pendenciaId);
    return pendencia
      ? daPendencia(a, pendencia)
      : [...daData(a, x?.concluidaEm, 'Atividade concluída', x?.concluidaPor), ...daData(a, x?.criadaEm, 'Atividade criada', x?.criadaPor)];
  },
};

const SEM_LEITURA: Leitor = () => []; // não chega aqui: a atividade tem registro próprio, em DO_REGISTRO

const DO_PROCESSO: Record<ProcessoDaAtividade, Leitor> = {
  pendencias: SEM_LEITURA,
  demandas: SEM_LEITURA,
  contratos: (a, r) => contratoDe(a, r)?.historico ?? [],
  // O histórico do contrato não separa os assuntos: na renovação, só o que ele registrou sobre a continuidade
  renovacoes: (a, r) =>
    (contratoDe(a, r)?.historico ?? []).filter((h) => /continuidade/i.test(`${h.acao} ${h.detalhe ?? ''}`)),
  encerramentos: (a, r) => {
    const c = contratoDe(a, r);
    if (!c) return [];
    // A condução do encerramento; os registros anteriores à D-132 não têm a marca
    if (a.registroId === c.id) return c.historico.filter((h) => h.encerramento || /encerra/i.test(h.acao));
    const item = c.processoEncerramento?.itens.find((i) => a.registroId === `${c.id}-${i.id}`);
    return daData(a, item?.dataConclusao, item?.situacao === 'Não aplicável' ? 'Item marcado como não aplicável' : 'Item concluído');
  },
  aditivos: (a, r) => {
    const ad = contratoDe(a, r)?.aditivos.find((x) => x.id === a.registroId);
    return ad?.historico?.length ? ad.historico : daData(a, ad?.dataRegistro, 'Termo aditivo registrado', ad?.responsavel);
  },
  reajustes: (a, r) => r.adjustments.find((x) => x.id === a.registroId)?.historico ?? [],
  documentos: (a, r) => r.controlledDocs.find((d) => d.id === a.registroId)?.historico ?? [],
  propostas: (a, r) => r.proposals.find((p) => p.id === a.registroId)?.historico ?? [],
  oportunidades: (a, r) =>
    daData(a, r.opportunities.find((o) => o.id === a.registroId)?.dataAbertura, 'Oportunidade aberta'),
  // As que o solicitante pode ver, como em Solicitações
  solicitacoes: (a, r) => {
    const s = r.solicitacoes.find((x) => x.id === a.registroId);
    return s ? acompanhar(s, r).movimentos : [];
  },
};

/** Das atividades recebidas, a mais recente primeiro. */
export function movimentacoesDe(atividades: Atividade[], registros: RegistrosComHistorico): Movimentacao[] {
  const comEventos = atividades.map((atividade) => ({
    atividade,
    eventos: (atividade.categoria === 'processos' ? DO_PROCESSO[atividade.processo] : DO_REGISTRO[atividade.categoria])(
      atividade,
      registros
    ),
  }));

  // O contrato e o termo aditivo anotam também o que acontece nas atividades deles, com a descrição delas. Quando as duas
  // são da pessoa, o fato fica só na atividade em que aconteceu
  const ehCopia = (a: Atividade, e: Evento): boolean =>
    comEventos.some(
      ({ atividade: outra, eventos }) =>
        outra !== a &&
        Boolean(a.contratoId && outra.descricao) &&
        outra.contratoId === a.contratoId &&
        `${e.acao} ${e.detalhe ?? ''}`.includes(outra.descricao) &&
        eventos.some((x) => x.data === e.data)
    );

  return comEventos
    .flatMap(({ atividade, eventos }) =>
      eventos
        .filter((e) => hasValidDate(e.data) && !ehCopia(atividade, e))
        .map(({ id, data, acao, usuario }): Movimentacao => ({ id: `${atividade.chave}-${id}`, atividade, data, acao, usuario }))
    )
    .sort((a, b) => b.data.localeCompare(a.data));
}
