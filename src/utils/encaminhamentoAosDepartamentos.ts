import type {
  Contract,
  ContractAddendum,
  ContractAdjustment,
  EncaminhamentoAosDepartamentos,
  FormaDeFormalizacao,
  NotificacaoDoDepartamento,
  ObligationDepartment,
  UserProfile,
} from '../types/estos';
import { documentosDoApostilamento, podeEncaminharApostilamento } from './apostilamento';
import { documentoAssinadoDoAditivo } from './formalizacaoDoAditivo';
import { getContractDisplayCode } from './formatters';
import { nomeDaVersao } from './reajustes';

// D-130: encaminhamento das informações aos departamentos, o mesmo para o termo aditivo assinado e para o apostilamento
// com as alterações cadastradas. É só comunicação: nenhum departamento aprova nem responde.

/** Instrumento de formalização que será comunicado. */
export interface InstrumentoDoContrato {
  contratoId: string;
  forma: FormaDeFormalizacao;
  id: string;
}

export interface DadosDaComunicacao {
  descricao: string;
  departamentos: ObligationDepartment[];
}

export type ErrosDaComunicacao = Partial<Record<'descricao' | 'departamentos' | 'geral', string>>;

/** Termo aditivo assinado que ainda não foi comunicado (os assinados antes da D-130 não entram). */
export const aditivoSemEncaminhamento = (
  a: Pick<ContractAddendum, 'situacaoFormalizacao' | 'informacoesAosDepartamentos'>
): boolean => a.situacaoFormalizacao === 'Assinado' && a.informacoesAosDepartamentos === 'Pendente';

/** Dados do instrumento no momento do envio, ou undefined quando ele ainda não pode ser encaminhado. */
export function instrumentoParaEncaminhar(
  c: Contract,
  { forma, id }: Pick<InstrumentoDoContrato, 'forma' | 'id'>,
  adjustments: ContractAdjustment[]
):
  | (Pick<EncaminhamentoAosDepartamentos, 'instrumento' | 'origem' | 'documentos'> & { alteracoes?: string })
  | undefined {
  const origemDo = (reajusteId?: string): EncaminhamentoAosDepartamentos['origem'] => {
    const a = reajusteId ? adjustments.find((x) => x.id === reajusteId) : undefined;
    return a && { reajusteId: a.id, reajuste: nomeDaVersao(a), modelo: a.modelo, documento: a.documentoGerado };
  };
  if (forma === 'Apostilamento') {
    const ap = c.apostilamentos?.find((x) => x.id === id);
    if (!ap || !podeEncaminharApostilamento(ap)) return undefined;
    return {
      instrumento: `${ap.identificacao} nº ${ap.alteracoes!.numero}`,
      origem: origemDo(ap.reajusteId),
      documentos: documentosDoApostilamento(c, ap.id),
      alteracoes: ap.alteracoes!.resumo,
    };
  }
  const aditivo = c.aditivos.find((x) => x.id === id);
  if (!aditivo || !aditivoSemEncaminhamento(aditivo)) return undefined;
  const documento = documentoAssinadoDoAditivo(c, aditivo.id);
  return {
    instrumento: aditivo.identificacao,
    origem: origemDo(aditivo.reajusteId),
    documentos: documento ? [documento] : [],
    alteracoes: aditivo.alteracoesAplicadas,
  };
}

/** Descrição e ao menos um departamento são obrigatórios. */
export function errosDaComunicacao(d: DadosDaComunicacao): ErrosDaComunicacao | undefined {
  const erros: ErrosDaComunicacao = {
    ...(d.descricao.trim() ? {} : { descricao: 'Informe a descrição das alterações e as informações aos departamentos.' }),
    ...(d.departamentos.length > 0 ? {} : { departamentos: 'Selecione ao menos um departamento destinatário.' }),
  };
  return Object.keys(erros).length > 0 ? erros : undefined;
}

/** Identificação herdada do contrato, igual no formulário e no registro enviado. */
export const identificacaoDoContrato = (
  c: Contract
): Pick<EncaminhamentoAosDepartamentos, 'contratoId' | 'numeroDoContrato' | 'tituloDoContrato' | 'tipoParte' | 'parte'> => ({
  contratoId: c.id,
  numeroDoContrato: getContractDisplayCode(c),
  tituloDoContrato: c.titulo,
  tipoParte: c.tipoParte,
  parte: c.tipoParte === 'Cliente' ? c.contratanteNome : c.contratadaNome,
});

/** Notificações do departamento da pessoa, da mais recente à mais antiga, com a comunicação de cada uma. */
export function notificacoesDaPessoa(
  notificacoes: NotificacaoDoDepartamento[],
  encaminhamentos: EncaminhamentoAosDepartamentos[],
  pessoa: Pick<UserProfile, 'id' | 'area'>
): Array<{ notificacao: NotificacaoDoDepartamento; encaminhamento: EncaminhamentoAosDepartamentos; lida: boolean }> {
  return notificacoes.flatMap((notificacao) => {
    const encaminhamento = encaminhamentos.find((e) => e.id === notificacao.encaminhamentoId);
    return encaminhamento && notificacao.departamento === pessoa.area
      ? [{ notificacao, encaminhamento, lida: notificacao.lidaPor.includes(pessoa.id) }]
      : [];
  });
}
