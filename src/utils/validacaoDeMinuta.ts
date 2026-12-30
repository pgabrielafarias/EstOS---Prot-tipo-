import type {
  AttachmentFile,
  Contract,
  ContractObligation,
  ContractStatus,
  DemandaJuridica,
  ObligationDepartment,
  PrioridadeDaDemanda,
  ResultadoDaValidacao,
  SituacaoDaDemanda,
  TipoDeDemanda,
  ValidacaoDeMinuta,
} from '../types/estos';
import type { TomDoSelo } from '../components/ui/Selo';
import { categoriasDeArquivo } from './arquivosDoContrato';
import { formatDateBR, getContractDisplayCode, hasValidDate, hojeLocal } from './formatters';

// D-123 e D-124: validação de minuta de contrato de fornecedor. Suprimentos encaminha pelo registro do contrato, cada
// encaminhamento gera uma demanda e a decisão do Jurídico muda, de uma vez, a demanda e o contrato. Regra única do contrato,
// da demanda, da obrigação e do contexto. A fonte é a demanda.

export const OBRIGACAO_DE_VALIDACAO = 'Avaliação e validação de minuta contratual pelo Jurídico.';
export const ASSUNTO_DA_VALIDACAO = 'Validação de minuta contratual';
export const ORIGEM_DA_VALIDACAO = 'Suprimentos – Validação de minuta contratual';
export const TIPO_DA_VALIDACAO: TipoDeDemanda = 'Análise e validação de contrato';
export const RESPONSAVEL_A_DEFINIR = 'A definir';

export const contratoDeSuprimentos = (c?: Pick<Contract, 'gestao'> | null): boolean => c?.gestao === 'Suprimentos';

/** Departamento que gere o contrato e executa as obrigações dele. */
export const departamentoGestor = (c: Pick<Contract, 'gestao'>): ObligationDepartment =>
  contratoDeSuprimentos(c) ? 'Suprimentos' : 'Jurídico';

// ---------- Decisão: o que ela faz com a demanda e com o contrato ----------

export const EFEITO_DA_DECISAO: Record<ResultadoDaValidacao, { demanda: SituacaoDaDemanda; contrato: ContractStatus }> = {
  Aprovada: { demanda: 'Concluída', contrato: 'Pendente de assinatura' },
  Reprovada: { demanda: 'Congelada', contrato: 'Em negociação' },
};

export type EstadoDaValidacao = 'Aguardando análise' | 'Em análise' | ResultadoDaValidacao;

/** O resultado ou, sem decisão, se o Jurídico já começou a análise. */
export const estadoDaValidacao = (d: Pick<DemandaJuridica, 'validacao' | 'situacao'>): EstadoDaValidacao =>
  d.validacao?.resultado ?? (d.situacao === 'Pendente' ? 'Aguardando análise' : 'Em análise');

export const TOM_DA_VALIDACAO: Record<EstadoDaValidacao, TomDoSelo> = {
  'Aguardando análise': 'atencao',
  'Em análise': 'marca',
  Aprovada: 'bom',
  Reprovada: 'urgente',
};

export type DemandaDeValidacao = DemandaJuridica & { validacao: ValidacaoDeMinuta };

/** Todas as rodadas do contrato, da mais recente para a mais antiga. */
export const validacoesDoContrato = (demandas: DemandaJuridica[], contratoId: string): DemandaDeValidacao[] =>
  demandas
    .filter((d): d is DemandaDeValidacao => Boolean(d.validacao) && d.contratoId === contratoId)
    .sort((a, b) => b.validacao.rodada - a.validacao.rodada);

export const demandaDaObrigacao = (
  o: Pick<ContractObligation, 'demandaId'>,
  demandas: DemandaJuridica[]
): DemandaJuridica | undefined => (o.demandaId ? demandas.find((d) => d.id === o.demandaId) : undefined);

// ---------- Arquivos: sempre os do contrato ----------

export const ehMinuta = (a: Pick<AttachmentFile, 'categoria'>): boolean => a.categoria.startsWith('Minuta');

/** Categorias oferecidas no cadastro do contrato de fornecedor: a minuta recebida e os complementares. */
export const CATEGORIAS_DO_CADASTRO = categoriasDeArquivo('Fornecedor')
  .filter((c) => !c.includes('Jurídico') && c !== 'Contrato assinado' && c !== 'Aditivos')
  .sort((a, b) => Number(ehMinuta({ categoria: b })) - Number(ehMinuta({ categoria: a })));

/** D-128: tipos oferecidos ao anexar documentos no encaminhamento; a minuta entra só por Arquivos do contrato. */
export const CATEGORIAS_COMPLEMENTARES = CATEGORIAS_DO_CADASTRO.filter((c) => !ehMinuta({ categoria: c }));

export const proximaVersaoDaMinuta = (arquivos: AttachmentFile[]): string => {
  const maior = arquivos.filter(ehMinuta).reduce((m, a) => Math.max(m, Number(a.versao.match(/\d+/)?.[0]) || 0), 0);
  return `v${maior + 1}.0`;
};

/** No cadastro do contrato de fornecedor, a versão da minuta segue a sequência das minutas; a dos outros conta os do mesmo tipo. */
export const versaoNoCadastro = (arquivos: AttachmentFile[], _nome: string, categoria: string): string =>
  ehMinuta({ categoria })
    ? proximaVersaoDaMinuta(arquivos)
    : `v${arquivos.filter((a) => a.categoria === categoria).length + 1}.0`;

export const arquivoDoContrato = (c: Pick<Contract, 'arquivos'> | undefined, id: string): AttachmentFile | undefined =>
  c?.arquivos.find((a) => a.id === id);

/** "Minuta v1.0": a versão encaminhada na rodada. */
export const nomeDaMinuta = (v: Pick<ValidacaoDeMinuta, 'minutaId' | 'rodada'>, c?: Pick<Contract, 'arquivos'>): string =>
  `Minuta ${arquivoDoContrato(c, v.minutaId)?.versao ?? `da rodada ${v.rodada}`}`;

/** Minutas anexadas depois da última encaminhada, da mais recente para a mais antiga. */
export function minutasParaEncaminhar(c: Pick<Contract, 'id' | 'arquivos'>, demandas: DemandaJuridica[]): AttachmentFile[] {
  const minutas = c.arquivos.filter(ehMinuta);
  const [ultima] = validacoesDoContrato(demandas, c.id);
  const posicao = ultima ? minutas.findIndex((a) => a.id === ultima.validacao.minutaId) : -1;
  return posicao < 0 ? minutas : minutas.slice(0, posicao);
}

/** Marca do arquivo na aba Arquivos do contrato: a aprovada é o documento validado pelo Jurídico. */
export function validacaoDoArquivo(
  arquivoId: string,
  contratoId: string,
  demandas: DemandaJuridica[]
): { rotulo: string; tom: TomDoSelo } | undefined {
  const demanda = validacoesDoContrato(demandas, contratoId).find((d) => d.validacao.minutaId === arquivoId);
  if (!demanda) return undefined;
  if (demanda.validacao.resultado === 'Aprovada') return { rotulo: 'Validada pelo Jurídico', tom: 'bom' };
  if (demanda.validacao.resultado === 'Reprovada') return { rotulo: 'Reprovada pelo Jurídico', tom: 'urgente' };
  return { rotulo: 'Em validação no Jurídico', tom: 'marca' };
}

// ---------- Encaminhamento ----------

/** Suprimentos encaminha o contrato recém-cadastrado ou, depois de uma reprovação, o que está em negociação. */
export const podeEncaminhar = (c: Pick<Contract, 'gestao' | 'situacao'>): boolean =>
  contratoDeSuprimentos(c) && (c.situacao === 'Pendente de análise' || c.situacao === 'Em negociação');

export interface DadosDoEncaminhamento {
  unidade: string; // unidade operacional, obrigatória
  minutaId: string;
  prioridade: PrioridadeDaDemanda;
  prazo: string; // vazio: demanda sem prazo
  observacoes: string; // orientações para o Jurídico
  observacoesComplementares: string;
  documentos: AttachmentFile[]; // anexados nesta janela; entram em Arquivos do contrato
}

export type EnvioDaMinuta = Pick<DadosDoEncaminhamento, 'prioridade' | 'prazo' | 'unidade'>;

/** O prazo não é obrigatório; informado, não pode ser passado. */
export const erroDoPrazo = (prazo: string): string | undefined =>
  prazo && (!hasValidDate(prazo) || prazo < hojeLocal()) ? 'O prazo não pode ser anterior a hoje.' : undefined;

/** Texto da demanda gerada; as orientações de Suprimentos aparecem à parte. */
export const descricaoDaDemanda = (c: Contract, v: ValidacaoDeMinuta): string =>
  `Análise e validação da ${nomeDaMinuta(v, c).toLowerCase()} do contrato ${getContractDisplayCode(c)} (${c.titulo}), com ${c.contratadaNome.replace(/\.$/, '')}.`;

/** O histórico do contrato mostra o detalhe numa linha só. */
export const linhaDoHistorico = (...partes: Array<string | false | undefined>): string =>
  partes.filter(Boolean).join('\n').replace(/\n/g, ' · ');

export const mudancaDeSituacao = (antes: string, depois: string): string => `Situação: ${antes} → ${depois}`;

export const detalheDoEncaminhamento = (v: ValidacaoDeMinuta, envio: EnvioDaMinuta, c: Pick<Contract, 'arquivos'>): string =>
  [
    `${nomeDaMinuta(v, c)}: ${arquivoDoContrato(c, v.minutaId)?.nome ?? 'arquivo não encontrado'}`,
    v.complementaresIds.length > 0 &&
      `Complementares: ${v.complementaresIds.map((id) => arquivoDoContrato(c, id)?.nome).filter(Boolean).join(', ')}`,
    envio.unidade && `Unidade operacional: ${envio.unidade}`,
    `Prioridade: ${envio.prioridade}`,
    envio.prazo && `Prazo: ${formatDateBR(envio.prazo)}`,
    v.observacoes && `Orientações: ${v.observacoes}`,
    v.observacoesComplementares && `Observações complementares: ${v.observacoesComplementares}`,
  ]
    .filter(Boolean)
    .join('\n');

// ---------- Decisão do Jurídico ----------

export interface DadosDaDecisao {
  resultado: ResultadoDaValidacao;
  justificativa: string; // obrigatória nos dois casos
  documentos: AttachmentFile[];
}

/** Só em Em análise (D-125) e uma única vez: a demanda se encerra com a decisão. */
export const podeDecidir = (d: Pick<DemandaJuridica, 'validacao' | 'situacao'>): boolean =>
  d.situacao === 'Em análise' && Boolean(d.validacao) && !d.validacao?.resultado;

export const ROTULO_DA_DECISAO: Record<ResultadoDaValidacao, string> = {
  Aprovada: 'Observação da aprovação',
  Reprovada: 'Motivo e ajustes necessários',
};

export const detalheDaDecisao = (v: ValidacaoDeMinuta, documentos: AttachmentFile[]): string =>
  [
    v.resultado && v.justificativa && `${ROTULO_DA_DECISAO[v.resultado]}: ${v.justificativa}`,
    documentos.length > 0 && `Documentos: ${documentos.map((a) => a.nome).join(', ')}`,
  ]
    .filter(Boolean)
    .join('\n');
