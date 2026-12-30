import type {
  Contract,
  ContractObligation,
  ContractStatus,
  DemandaJuridica,
  EventoDaDemanda,
  HistoryLog,
  ResultadoDaValidacao,
} from '../types/estos';
import type { AutorDaMovimentacao } from './demandasJuridicas';
import {
  contratoDeSuprimentos,
  EFEITO_DA_DECISAO,
  mudancaDeSituacao,
  validacoesDoContrato,
} from './validacaoDeMinuta';

// D-124: dados gravados pela D-123, em que as rodadas de um contrato ficavam na mesma demanda. Cada rodada passa a ter a
// própria demanda e o contrato, a situação correspondente. Nada é apagado: textos, datas, documentos e eventos são
// distribuídos pelas rodadas, e o ajuste fica registrado nos históricos.

interface RodadaSalva {
  numero: number;
  minutaId: string;
  complementaresIds: string[];
  observacoes?: string;
  prazo: string;
  encaminhadaEm: string;
  encaminhadaPor: string;
  resultado?: ResultadoDaValidacao;
  decididaEm?: string;
  decididaPor?: string;
  justificativa?: string;
  pontosACorrigir?: string;
  documentosIds?: string[];
}

const rodadasDe = (d: DemandaJuridica): RodadaSalva[] | undefined =>
  (d.validacao as unknown as { rodadas?: RodadaSalva[] } | undefined)?.rodadas;

/** Eventos de cada rodada, do mais recente para o mais antigo: o reenvio abria a rodada seguinte. */
function eventosPorRodada(historico: EventoDaDemanda[], total: number): EventoDaDemanda[][] {
  const grupos: EventoDaDemanda[][] = Array.from({ length: total }, () => []);
  let i = 0;
  [...historico].reverse().forEach((e) => {
    if (e.acao.startsWith('Nova versão encaminhada por Suprimentos') && i < total - 1) i += 1;
    grupos[i].unshift(e);
  });
  return grupos;
}

function separar(d: DemandaJuridica, rodadas: RodadaSalva[], novoCodigo: () => string, autor: AutorDaMovimentacao): DemandaJuridica[] {
  const { obrigacaoId } = d.validacao!;
  const eventos = eventosPorRodada(d.historico, rodadas.length);
  const daRodada = (i: number) => (a: DemandaJuridica['arquivos'][number]) => {
    const dona = rodadas.findIndex((r) => r.documentosIds?.includes(a.id));
    if (dona >= 0) return dona === i;
    const quando = `${a.dataUpload} ${a.horaUpload ?? '23:59'}`;
    const ultima = rodadas.reduce((n, r, k) => (r.encaminhadaEm <= quando ? k : n), 0);
    return ultima === i;
  };
  return rodadas.map((r, i) => {
    const ultima = i === rodadas.length - 1;
    const situacao = r.resultado ? EFEITO_DA_DECISAO[r.resultado].demanda : d.situacao;
    const notas = [
      i > 0 && `Rodada ${r.numero}, separada da demanda ${d.codigo}.`,
      situacao !== d.situacao && mudancaDeSituacao(d.situacao, situacao),
    ].filter(Boolean);
    const ajuste: EventoDaDemanda = {
      id: autor.novoId('hd'),
      data: autor.data,
      usuario: autor.usuario,
      tipo: 'Situação',
      situacao,
      acao: 'Ajuste: cada encaminhamento passa a ter a própria demanda',
      detalhe: notas.join('\n') || undefined,
    };
    return {
      ...d,
      ...(i > 0 ? { id: autor.novoId('dj'), codigo: novoCodigo() } : {}),
      prazo: r.prazo,
      recebidaEm: r.encaminhadaEm,
      criadaEm: r.encaminhadaEm,
      criadaPor: r.encaminhadaPor,
      solicitanteNome: r.encaminhadaPor,
      situacao,
      conclusao: ultima ? d.conclusao : undefined,
      arquivos: d.arquivos.filter(daRodada(i)),
      validacao: {
        rodada: r.numero,
        obrigacaoId,
        minutaId: r.minutaId,
        complementaresIds: r.complementaresIds,
        observacoes: r.observacoes,
        resultado: r.resultado,
        decididaEm: r.decididaEm,
        decididaPor: r.decididaPor,
        justificativa:
          [r.justificativa, r.pontosACorrigir && `Pontos a corrigir: ${r.pontosACorrigir}`].filter(Boolean).join('\n') || undefined,
        documentosIds: r.documentosIds,
      },
      historico: [...(rodadas.length > 1 || situacao !== d.situacao ? [ajuste] : []), ...eventos[i]],
    };
  });
}

/** D-125: a validação de minuta deixou de ter a etapa Em tratativa; a que estava nela volta para a análise. */
const semTratativa = (d: DemandaJuridica, autor: AutorDaMovimentacao): DemandaJuridica =>
  d.validacao && d.situacao === 'Em tratativa'
    ? {
        ...d,
        situacao: 'Em análise',
        historico: [
          {
            id: autor.novoId('hd'),
            data: autor.data,
            usuario: autor.usuario,
            tipo: 'Situação',
            situacao: 'Em análise',
            acao: 'Ajuste: a validação de minuta não tem mais a etapa Em tratativa',
            detalhe: mudancaDeSituacao('Em tratativa', 'Em análise'),
          },
          ...d.historico,
        ],
      }
    : d;

/** Etapas de elaboração do Jurídico, que deixaram de existir no contrato de Suprimentos. */
const ETAPAS_EXTINTAS: ContractStatus[] = ['Em elaboração', 'Em análise do cliente'];

function ajustarContrato(c: Contract, demandas: DemandaJuridica[], autor: AutorDaMovimentacao): Contract {
  if (!contratoDeSuprimentos(c) || !ETAPAS_EXTINTAS.includes(c.situacao)) return c;
  const [atual] = validacoesDoContrato(demandas, c.id);
  const resultado = atual?.validacao.resultado;
  const situacao: ContractStatus = resultado
    ? EFEITO_DA_DECISAO[resultado].contrato
    : atual
    ? 'Aguardando aprovação'
    : 'Pendente de análise';
  const evento: HistoryLog = {
    id: autor.novoId('hc'),
    data: autor.data,
    usuario: autor.usuario,
    acao: `Situação ajustada ao fluxo de validação da minuta: ${situacao}`,
    detalhe: mudancaDeSituacao(c.situacao, situacao),
  };
  return { ...c, situacao, historico: [evento, ...c.historico] };
}

interface ComValidacoes {
  contracts: Contract[];
  obligations: ContractObligation[];
  demandas: DemandaJuridica[];
}

/** Só mexe em validações gravadas pela D-123 ou, antes da D-125, em tratativa; o resto do estado fica como está. */
export function separarRodadasSalvas<T extends ComValidacoes>(
  estado: T,
  proximoCodigo: (prefixo: string, usados: string[], casas: number) => string,
  autor: AutorDaMovimentacao
): T {
  const codigos = estado.demandas.map((d) => d.codigo);
  const reservar = (prefixo: string) => () => {
    const novo = proximoCodigo(prefixo, codigos, 4);
    codigos.push(novo);
    return novo;
  };
  const temRodadasSalvas = estado.demandas.some(rodadasDe);
  const separadas = estado.demandas.flatMap((d) => {
    const rodadas = rodadasDe(d);
    return (rodadas ? separar(d, rodadas, reservar(d.codigo.slice(0, 7)), autor) : [d]).map((x) => semTratativa(x, autor));
  });
  // Um contrato podia ter mais de uma validação, cada uma contando do 1: a sequência passa a ser a do contrato
  const demandas = separadas.map((d) => {
    if (!d.validacao || !temRodadasSalvas) return d;
    const doContrato = separadas
      .filter((x) => x.validacao && x.contratoId === d.contratoId)
      .sort((a, b) => a.criadaEm.localeCompare(b.criadaEm) || a.validacao!.rodada - b.validacao!.rodada);
    return { ...d, validacao: { ...d.validacao, rodada: doContrato.indexOf(d) + 1 } };
  });
  const obligations = estado.obligations.map((o) => {
    const [atual] = demandas
      .filter((d) => d.validacao?.obrigacaoId === o.id)
      .sort((a, b) => b.validacao!.rodada - a.validacao!.rodada);
    return atual && atual.id !== o.demandaId ? { ...o, demandaId: atual.id, prazo: atual.prazo } : o;
  });
  return { ...estado, demandas, obligations, contracts: estado.contracts.map((c) => ajustarContrato(c, demandas, autor)) };
}
