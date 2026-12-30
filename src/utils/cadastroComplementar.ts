import type {
  AttachmentFile,
  CadastroComplementar,
  Contract,
  ContractStatus,
  DadosDoComplementar,
  ParcelaDoContrato,
  Proposal,
  TotalPorMoeda,
} from '../types/estos';
import { frasesDoItem } from './condicoesDeExecucao';
import { registrarAjustesDasParcelas } from './cronogramaDoContrato';
import { valorMensalComNovoValor } from './formalizacaoDoAditivo';
import {
  formatCurrency,
  formatDateBR,
  hasValidDate,
  hojeLocal,
  mesesDeVigencia,
  totaisDoContrato,
  totaisPorMoeda,
} from './formatters';
import { errosDasParcelas, limparParcela } from './parcelasDePagamento';
import { datasDosReajustes, MESES_DA_PERIODICIDADE, somarMeses } from './reajustes';
import { estaEmPendentes, SITUACOES_DA_VALIDACAO, SITUACOES_PENDENTES } from './situacoesDoContrato';
import { contratoDeSuprimentos } from './validacaoDeMinuta';

// D-119: cadastro do contrato de cliente em duas etapas, no mesmo registro. O pré-cadastro (Pendentes) identifica e
// formaliza; o cadastro complementar (Gestão de Contratos, em Pendente de assinatura) traz os dados definitivos e é
// exigido para o contrato ficar Vigente. D-143: concluir já passa o contrato para Vigente, com ou sem o documento assinado.
// D-128: o contrato de fornecedor de Suprimentos usa a mesma etapa, só com vigência, renovação e reajuste, que ainda não
// existem quando a minuta chega. O contrato de fornecedor do Jurídico continua com o cadastro único.

export const usaCadastroComplementar = (c: Pick<Contract, 'tipoParte' | 'gestao'>): boolean =>
  c.tipoParte === 'Cliente' || contratoDeSuprimentos(c);

const ANTES_DE_VIGORAR: ContractStatus[] = [...SITUACOES_PENDENTES, ...SITUACOES_DA_VALIDACAO, 'Pendente de assinatura'];

/** Falta concluir o cadastro complementar. Contratos que já vigoravam antes desta regra não são cobrados. */
export const complementarPendente = (
  c: Pick<Contract, 'tipoParte' | 'gestao' | 'situacao' | 'cadastroComplementar'>
): boolean =>
  usaCadastroComplementar(c) &&
  (c.cadastroComplementar ? c.cadastroComplementar.situacao !== 'Concluído' : ANTES_DE_VIGORAR.includes(c.situacao));

/** Contratos que já vigoravam antes desta regra são atualizados sem exigir o que nunca foi informado. */
export const exigeObrigatorios = (
  c: Pick<Contract, 'tipoParte' | 'gestao' | 'situacao' | 'cadastroComplementar'>
): boolean => c.cadastroComplementar?.situacao === 'Concluído' || complementarPendente(c);

/** RN06: o contrato só passa a Vigente com o cadastro complementar concluído. */
export const vigenciaBloqueada = (
  c: Pick<Contract, 'tipoParte' | 'gestao' | 'situacao' | 'cadastroComplementar'>,
  destino: ContractStatus
): boolean => destino === 'Vigente' && c.situacao !== 'Vigente' && complementarPendente(c);

/** A ação aparece na Gestão de Contratos, a partir de "Pendente de assinatura". */
export const podeAbrirComplementar = (c: Pick<Contract, 'tipoParte' | 'gestao' | 'situacao'>): boolean =>
  usaCadastroComplementar(c) && !estaEmPendentes(c) && c.situacao !== 'Cancelado';

/**
 * Controle do cadastro complementar numa mudança de situação: começa ao chegar em "Pendente de assinatura" e reabre
 * quando o contrato volta para antes da vigência, porque a assinatura precisa ser confirmada de novo. Os dados
 * definitivos já concluídos continuam no contrato.
 */
export function complementarNaMudanca(c: Contract, destino: ContractStatus): CadastroComplementar | undefined {
  const atual = c.cadastroComplementar;
  if (!usaCadastroComplementar(c) || destino === c.situacao) return atual;
  if (!ANTES_DE_VIGORAR.includes(destino)) {
    return atual ?? (ANTES_DE_VIGORAR.includes(c.situacao) ? { situacao: 'Pendente' } : undefined);
  }
  const saiuDaGestao = !estaEmPendentes(c);
  if (!atual) return destino === 'Pendente de assinatura' ? { situacao: 'Pendente' } : undefined;
  if (!saiuDaGestao || (atual.situacao === 'Pendente' && !atual.rascunho)) return atual;
  const { assinaturaConfirmada, ...rascunho } = atual.rascunho || {};
  return { ...atual, situacao: 'Rascunho', rascunho, concluidoEm: undefined, concluidoPor: undefined };
}

// ---------- Documento assinado ----------

export const CATEGORIA_DO_CONTRATO_ASSINADO = 'Contrato assinado';

const ehPdf = (nome: string): boolean => /\.pdf$/i.test(nome.trim());

/** Contratos assinados (PDF) já anexados, do mais recente ao mais antigo. */
export const contratosAssinados = (c: Pick<Contract, 'arquivos'>): AttachmentFile[] =>
  c.arquivos.filter((a) => a.categoria === CATEGORIA_DO_CONTRATO_ASSINADO && ehPdf(a.nome));

export const problemaNoNomeDoAssinado = (nome: string): string =>
  !nome.trim() ? 'Informe o nome do arquivo.' : !ehPdf(nome) ? 'O contrato assinado deve ser um arquivo PDF.' : '';

// ---------- Dados do formulário ----------

/** Valores do contrato no formato do cadastro complementar (o que o pré-cadastro já trouxe, sem presumir o resto). */
function dadosDoContrato(c: Contract): DadosDoComplementar {
  const concluido = c.cadastroComplementar?.situacao === 'Concluído';
  const renovacao = c.renovacaoPermitida ? 'Sim' : c.modalidadeRenovacao === 'Não definido' ? '' : 'Não';
  const semReajuste = c.periodicidadeReajuste === 'Sem reajuste' || c.indiceReajuste === 'Sem reajuste';
  const comReajuste =
    Boolean(c.indiceReajuste) || c.periodicidadeReajuste !== 'Não definido' || hasValidDate(c.dataBaseReajuste);
  return {
    tipoContrato: c.tipoContrato,
    titulo: c.titulo,
    descricaoFormal: c.descricaoFormal,
    escopoContratado: c.escopoContratado,
    localExecucao: c.localExecucao || '',
    prazosEntregaComercial: c.prazosEntregaComercial || '',
    garantiasComercial: c.garantiasComercial || '',
    responsavelJuridico: c.responsavelJuridico,
    responsavelComercialOrigem: c.responsavelComercialOrigem || '',
    contratanteNome: c.contratanteNome,
    contratanteCnpj: c.contratanteCnpj,
    contratadaNome: c.contratadaNome,
    contratadaCnpj: c.contratadaCnpj,
    assinaturaConfirmada: concluido,
    dataAssinatura: c.dataAssinatura || '',
    documentoAssinadoId: c.documentoAssinadoId || contratosAssinados(c)[0]?.id || '',
    dataInicio: c.dataInicio,
    dataTermino: c.dataTermino,
    prazoMeses: c.prazoMeses > 0 ? c.prazoMeses : null,
    dataEficacia: c.dataEficacia,
    valorTotal: c.valorTotal,
    principaisCondicoesPagamento: c.principaisCondicoesPagamento,
    parcelasPagamento: c.parcelasPagamento || [],
    marcosFaturamento: c.marcosFaturamento || '',
    condicoesFinanceiras: c.condicoesFinanceiras || '',
    renovacao,
    modalidadeRenovacao:
      c.modalidadeRenovacao === 'Automática' || c.modalidadeRenovacao === 'Mediante aditivo expresso'
        ? c.modalidadeRenovacao
        : '',
    prazoAntecedenciaDias: c.prazoAntecedenciaDias > 0 || concluido ? c.prazoAntecedenciaDias : null,
    dataLimiteManifestacao: c.dataLimiteManifestacao || '',
    responsavelRenovacao: c.responsavelRenovacao || '',
    reajuste: semReajuste ? 'Não' : comReajuste ? 'Sim' : '',
    indiceReajuste: semReajuste ? '' : c.indiceReajuste,
    periodicidadeReajuste:
      c.periodicidadeReajuste === 'Anual' || c.periodicidadeReajuste === 'Semestral' ? c.periodicidadeReajuste : '',
    dataBaseReajuste: c.dataBaseReajuste,
    gestorOperacional: c.gestorOperacional,
    departamentoResponsavel: c.departamentoResponsavel || '',
    condicoesExecucao: c.condicoesExecucao || '',
    observacoesGestao: c.observacoesGestao || '',
  };
}

/** RN02: o que já está no contrato, com o rascunho por cima. */
export const dadosDoComplementar = (c: Contract): DadosDoComplementar => ({
  ...dadosDoContrato(c),
  ...(c.cadastroComplementar?.rascunho || {}),
});

/** Só o que foi mudado em relação ao contrato: um ajuste posterior no pré-cadastro continua valendo no rascunho. */
export function rascunhoDosDados(c: Contract, d: DadosDoComplementar): Partial<DadosDoComplementar> {
  const base = dadosDoContrato(c);
  const mudou = (Object.keys(d) as Array<keyof DadosDoComplementar>).filter(
    (k) => JSON.stringify(d[k]) !== JSON.stringify(base[k])
  );
  return Object.fromEntries(mudou.map((k) => [k, d[k]])) as Partial<DadosDoComplementar>;
}

// ---------- Obrigatórios e progresso ----------

export type SecaoDoComplementar =
  | 'Formalização e vigência'
  | 'Vigência' // D-128: contrato de Suprimentos
  | 'Condições financeiras'
  | 'Renovação e continuidade'
  | 'Reajustes'
  | 'Gestão operacional';

export interface RequisitoDoComplementar {
  secao: SecaoDoComplementar;
  campo: keyof DadosDoComplementar;
  rotulo: string;
  ok: boolean;
}

type LinhaDeRequisito = [SecaoDoComplementar, keyof DadosDoComplementar, string, boolean];

/**
 * RN07: só entram os campos aplicáveis (sem renovação ou sem reajuste, os campos deles não são exigidos).
 * D-143: o documento final assinado é opcional e não entra aqui.
 */
export function requisitosDoComplementar(c: Contract, d: DadosDoComplementar = dadosDoComplementar(c)): RequisitoDoComplementar[] {
  const deSuprimentos = contratoDeSuprimentos(c);
  const vigencia: SecaoDoComplementar = deSuprimentos ? 'Vigência' : 'Formalização e vigência';
  const lista: LinhaDeRequisito[] = [
    ...(deSuprimentos
      ? []
      : ([
          [vigencia, 'assinaturaConfirmada', 'Confirmação da assinatura do cliente', d.assinaturaConfirmada],
          [vigencia, 'dataAssinatura', 'Data de assinatura', hasValidDate(d.dataAssinatura)],
        ] as LinhaDeRequisito[])),
    [vigencia, 'dataInicio', 'Início da vigência', hasValidDate(d.dataInicio)],
    [vigencia, 'dataTermino', 'Término da vigência', hasValidDate(d.dataTermino)],
    ...(deSuprimentos
      ? ([
          // Vem calculado pelas datas; menos de um mês de vigência dá zero
          [
            vigencia,
            'prazoMeses',
            'Prazo em meses',
            d.prazoMeses !== null || mesesDeVigencia(d.dataInicio, d.dataTermino) === 0,
          ],
        ] as LinhaDeRequisito[])
      : ([
          [
            'Condições financeiras',
            'valorTotal',
            'Valor contratual definitivo',
            d.valorTotal > 0 || totaisDoContrato(c).some((t) => t.moeda !== 'BRL' && t.total > 0),
          ],
          [
            'Condições financeiras',
            'principaisCondicoesPagamento',
            'Condições definitivas de pagamento',
            Boolean(d.principaisCondicoesPagamento.trim()) || d.parcelasPagamento.length > 0,
          ],
        ] as LinhaDeRequisito[])),
    ['Renovação e continuidade', 'renovacao', 'Renovação permitida (Sim ou Não)', d.renovacao !== ''],
    ...(d.renovacao === 'Sim'
      ? ([
          ['Renovação e continuidade', 'modalidadeRenovacao', 'Modalidade de renovação', d.modalidadeRenovacao !== ''],
          [
            'Renovação e continuidade',
            'prazoAntecedenciaDias',
            'Antecedência para comunicação',
            d.prazoAntecedenciaDias !== null,
          ],
        ] as LinhaDeRequisito[])
      : []),
    ['Reajustes', 'reajuste', 'Previsão de reajuste (Sim ou Não)', d.reajuste !== ''],
    ...(d.reajuste === 'Sim'
      ? ([
          ['Reajustes', 'indiceReajuste', 'Índice de reajuste', Boolean(d.indiceReajuste)],
          ['Reajustes', 'periodicidadeReajuste', 'Periodicidade do reajuste', d.periodicidadeReajuste !== ''],
          ['Reajustes', 'dataBaseReajuste', 'Data-base do reajuste', hasValidDate(d.dataBaseReajuste)],
        ] as LinhaDeRequisito[])
      : []),
    ...(deSuprimentos
      ? []
      : ([
          ['Gestão operacional', 'gestorOperacional', 'Gestor operacional responsável', Boolean(d.gestorOperacional.trim())],
          ['Gestão operacional', 'departamentoResponsavel', 'Departamento responsável', d.departamentoResponsavel !== ''],
        ] as LinhaDeRequisito[])),
  ];
  return lista.map(([secao, campo, rotulo, ok]) => ({ secao, campo, rotulo, ok }));
}

export const progressoDoComplementar = (c: Contract, d?: DadosDoComplementar) => {
  const requisitos = requisitosDoComplementar(c, d);
  const faltando = requisitos.filter((r) => !r.ok);
  return { total: requisitos.length, feitos: requisitos.length - faltando.length, faltando };
};

// ---------- Parcelas (as mesmas tabelas do pré-cadastro) ----------

export interface GrupoDeParcelas {
  chave: string;
  titulo: string;
  propostaId?: string;
  totais: TotalPorMoeda[];
  validaSoma: boolean;
}

/**
 * Uma tabela por proposta vinculada; sem proposta, uma do contrato. As incluídas pelo Jurídico num contrato com propostas
 * ficam à parte. Com `definitivos`, as parcelas são conferidas pelo valor definitivo, e não pelo negociado na proposta.
 */
export function gruposDeParcelas(
  propostas: Proposal[],
  parcelas: ParcelaDoContrato[],
  totaisDoCadastro: TotalPorMoeda[],
  definitivos?: { alterado: boolean }
): GrupoDeParcelas[] {
  const avulsas = propostas.length === 0 || parcelas.some((x) => !x.propostaId);
  const umGrupoSo = propostas.length === 1 && !avulsas;
  return [
    ...propostas.map((p) => ({
      chave: p.id,
      titulo: `Proposta ${p.numero} (${p.versao})`,
      propostaId: p.id,
      totais: definitivos?.alterado && umGrupoSo ? totaisDoCadastro : totaisPorMoeda(p.itens, p.descontoGeralPercentual),
      validaSoma: !definitivos?.alterado || umGrupoSo,
    })),
    ...(avulsas
      ? [
          {
            chave: 'contrato',
            titulo: propostas.length > 0 ? 'Incluídas pelo Jurídico' : 'Parcelas do contrato',
            totais: totaisDoCadastro,
            validaSoma: propostas.length === 0,
          },
        ]
      : []),
  ];
}

export const errosDosGrupos = (grupos: GrupoDeParcelas[], parcelas: ParcelaDoContrato[]): string[] =>
  grupos.flatMap((g) =>
    errosDasParcelas(
      parcelas.filter((p) => p.propostaId === g.propostaId),
      g.totais
    )
      .filter((m) => g.validaSoma || !/^(Os percentuais|As parcelas somam|Com itens)/.test(m))
      .map((m) => (grupos.length > 1 ? `${g.titulo}: ${m}` : m))
  );

/** Parcelas prontas para gravar: só os campos da forma escolhida, com a negociada preservada em `original`. */
export const limparParcelasDoContrato = (parcelas: ParcelaDoContrato[], grupos: GrupoDeParcelas[]): ParcelaDoContrato[] =>
  parcelas.map((p) => {
    const g = grupos.find((x) => x.propostaId === p.propostaId);
    return {
      ...limparParcela(p, g && g.totais.length <= 1 ? g.totais[0]?.moeda ?? 'BRL' : undefined),
      ...(p.propostaId ? { propostaId: p.propostaId } : {}),
      ...(p.parcelaOrigemId ? { parcelaOrigemId: p.parcelaOrigemId } : {}),
      ...(p.original ? { original: p.original } : {}),
      ...(p.alteradaPor ? { alteradaPor: p.alteradaPor, alteradaEm: p.alteradaEm } : {}),
    };
  });

// ---------- Cálculos automáticos ----------

const somarDias = (data: string, dias: number): string => {
  const [a, m, d] = data.split('-').map(Number);
  const alvo = new Date(a, m - 1, d + dias);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${alvo.getFullYear()}-${p(alvo.getMonth() + 1)}-${p(alvo.getDate())}`;
};

/** Término a partir do início e do prazo (o último dia da vigência, como em mesesDeVigencia). */
export const terminoPeloPrazo = (inicio: string, meses: number | null): string =>
  hasValidDate(inicio) && meses && meses > 0 ? somarDias(somarMeses(inicio, meses), -1) : '';

/** Prazo para manifestação: término da vigência menos a antecedência da comunicação. */
export const manifestacaoCalculada = (termino: string, dias: number | null): string =>
  hasValidDate(termino) && dias !== null ? somarDias(termino, -dias) : '';

/** Próximo reajuste pela data-base e periodicidade, com a mesma regra do cronograma da aba Reajustes. */
export function proximoReajuste(
  d: Pick<DadosDoComplementar, 'periodicidadeReajuste' | 'dataBaseReajuste' | 'dataInicio' | 'dataTermino' | 'prazoMeses'>
): { data: string; previstos: number } | undefined {
  const meses = d.periodicidadeReajuste ? MESES_DA_PERIODICIDADE[d.periodicidadeReajuste] : undefined;
  if (!meses || !hasValidDate(d.dataBaseReajuste)) return undefined;
  const datas = datasDosReajustes({
    periodicidadeReajuste: d.periodicidadeReajuste || 'Não definido',
    dataBaseReajuste: d.dataBaseReajuste,
    dataInicio: d.dataInicio,
    dataTermino: d.dataTermino,
    prazoMeses: d.prazoMeses || 0,
  });
  const hoje = hojeLocal();
  return { data: datas.find((x) => x >= hoje) || datas[0] || somarMeses(d.dataBaseReajuste, meses), previstos: datas.length };
}

const porItem = (p: Proposal, garantia: boolean): string =>
  p.itens
    .map((it) => {
      const frases = frasesDoItem(garantia ? { garantia: it.garantia } : { etapas: it.etapas });
      return frases.length > 0 ? `${it.descricao}: ${frases.join('; ')}` : '';
    })
    .filter(Boolean)
    .join(' · ');

/** Condições de entrega e garantias da proposta: as cadastradas por item ou, sem elas, os textos anteriores. */
export const entregaDaProposta = (p?: Proposal): string => (p ? porItem(p, false) || p.prazosEntrega || '' : '');
export const garantiaDaProposta = (p?: Proposal): string => (p ? porItem(p, true) || p.garantias || '' : '');

// ---------- Conclusão ----------

/** Inconsistências que impedem concluir (as faltas ficam em requisitosDoComplementar). */
export function errosDoComplementar(c: Contract, d: DadosDoComplementar, propostas: Proposal[]): string[] {
  const erros: string[] = [];
  if (hasValidDate(d.dataInicio) && hasValidDate(d.dataTermino) && d.dataTermino < d.dataInicio)
    erros.push('A data de término da vigência não pode ser anterior à data de início.');
  if (contratoDeSuprimentos(c)) return erros; // os demais dados continuam no cadastro do contrato
  if (!d.titulo.trim()) erros.push('Informe o objeto/título do contrato.');
  erros.push(...errosDosGrupos(gruposDoComplementar(c, d, propostas), d.parcelasPagamento));
  return Array.from(new Set(erros));
}

export const gruposDoComplementar = (
  c: Pick<Contract, 'totaisPorMoeda'>,
  d: Pick<DadosDoComplementar, 'valorTotal' | 'parcelasPagamento'>,
  propostas: Proposal[]
): GrupoDeParcelas[] => {
  const negociado = propostas.reduce(
    (acc, p) => acc + (totaisPorMoeda(p.itens, p.descontoGeralPercentual).find((t) => t.moeda === 'BRL')?.total ?? 0),
    0
  );
  return gruposDeParcelas(
    propostas,
    d.parcelasPagamento,
    totaisDoContrato({ valorTotal: d.valorTotal, totaisPorMoeda: c.totaisPorMoeda }),
    { alterado: Math.abs(negociado - d.valorTotal) > 0.01 }
  );
};

const ROTULOS: Array<[keyof DadosDoComplementar, string, 'texto' | 'data' | 'valor']> = [
  ['tipoContrato', 'Tipo de contrato', 'texto'],
  ['titulo', 'Título / objeto', 'texto'],
  ['descricaoFormal', 'Descrição formal', 'texto'],
  ['escopoContratado', 'Escopo contratado', 'texto'],
  ['localExecucao', 'Local de execução', 'texto'],
  ['prazosEntregaComercial', 'Condições de entrega', 'texto'],
  ['garantiasComercial', 'Garantias', 'texto'],
  ['responsavelJuridico', 'Responsável jurídico', 'texto'],
  ['responsavelComercialOrigem', 'Responsável comercial', 'texto'],
  ['contratanteNome', 'Contratante', 'texto'],
  ['contratanteCnpj', 'CNPJ da contratante', 'texto'],
  ['contratadaNome', 'Contratada', 'texto'],
  ['contratadaCnpj', 'CNPJ da contratada', 'texto'],
  ['dataAssinatura', 'Data de assinatura', 'data'],
  ['dataInicio', 'Início da vigência', 'data'],
  ['dataTermino', 'Término da vigência', 'data'],
  ['prazoMeses', 'Prazo (meses)', 'texto'],
  ['dataEficacia', 'Data máxima de execução', 'data'],
  ['valorTotal', 'Valor contratual', 'valor'],
  ['principaisCondicoesPagamento', 'Condições de pagamento', 'texto'],
  ['marcosFaturamento', 'Marcos de faturamento', 'texto'],
  ['condicoesFinanceiras', 'Condições financeiras específicas', 'texto'],
  ['renovacao', 'Renovação permitida', 'texto'],
  ['modalidadeRenovacao', 'Modalidade de renovação', 'texto'],
  ['prazoAntecedenciaDias', 'Antecedência (dias)', 'texto'],
  ['dataLimiteManifestacao', 'Prazo para manifestação', 'data'],
  ['responsavelRenovacao', 'Responsável pela renovação', 'texto'],
  ['reajuste', 'Possui reajuste', 'texto'],
  ['indiceReajuste', 'Índice de reajuste', 'texto'],
  ['periodicidadeReajuste', 'Periodicidade do reajuste', 'texto'],
  ['dataBaseReajuste', 'Data-base do reajuste', 'data'],
  ['gestorOperacional', 'Gestor operacional', 'texto'],
  ['departamentoResponsavel', 'Departamento responsável', 'texto'],
  ['condicoesExecucao', 'Condições de execução e fiscalização', 'texto'],
  ['observacoesGestao', 'Observações para a gestão', 'texto'],
];

const VAZIO = (v: unknown): boolean => v === '' || v === null || v === undefined;

/** RN04: valores que mudam em relação ao contrato, com o anterior ("Valor contratual: R$ 1,00 → R$ 2,00"). */
export function alteracoesDoComplementar(c: Contract, d: DadosDoComplementar, soSubstituidos = false): string[] {
  const base = dadosDoContrato(c);
  const texto = (v: unknown, tipo: 'texto' | 'data' | 'valor'): string =>
    VAZIO(v)
      ? 'não informado'
      : tipo === 'data'
      ? formatDateBR(String(v))
      : tipo === 'valor'
      ? formatCurrency(Number(v))
      : String(v);
  return ROTULOS.filter(([k]) => base[k] !== d[k] && !(soSubstituidos && (VAZIO(base[k]) || base[k] === 0))).map(
    ([k, rotulo, tipo]) => `${rotulo}: ${texto(base[k], tipo)} → ${texto(d[k], tipo)}`
  );
}

/** Dados já preenchidos que foram substituídos no pré-cadastro (contrato de cliente), para o histórico. */
export const alteracoesDoCadastro = (antes: Contract, depois: Contract): string[] =>
  antes.tipoParte === 'Cliente' ? alteracoesDoComplementar(antes, dadosDoContrato(depois), true) : [];

/** Dados do formulário aplicados aos campos do próprio contrato (RN01, RN08). */
export function aplicarComplementar(
  c: Contract,
  d: DadosDoComplementar,
  propostas: Proposal[],
  autoria: { usuario: string; agora: string }
): { campos: Partial<Contract>; alteracoes: string[] } {
  const parcelas = registrarAjustesDasParcelas(
    c.parcelasPagamento || [],
    limparParcelasDoContrato(d.parcelasPagamento, gruposDoComplementar(c, d, propostas)),
    autoria.usuario,
    autoria.agora
  );
  const prazoMeses = d.prazoMeses || 0;
  const mudouValorOuPrazo = d.valorTotal !== c.valorTotal || prazoMeses !== c.prazoMeses;
  const jaNaoRenovava = !c.renovacaoPermitida && c.modalidadeRenovacao !== 'Não definido';
  const renovacao: Partial<Contract> =
    d.renovacao === 'Sim'
      ? {
          renovacaoPermitida: true,
          modalidadeRenovacao: d.modalidadeRenovacao || 'Não definido',
          prazoAntecedenciaDias: d.prazoAntecedenciaDias ?? 0,
          dataLimiteManifestacao: d.dataLimiteManifestacao || undefined,
          responsavelRenovacao: d.responsavelRenovacao || undefined,
        }
      : d.renovacao === 'Não' && !jaNaoRenovava
      ? {
          renovacaoPermitida: false,
          modalidadeRenovacao: 'Não renovável',
          prazoAntecedenciaDias: 0,
          dataLimiteManifestacao: undefined,
          responsavelRenovacao: undefined,
        }
      : {};
  const reajuste: Partial<Contract> =
    d.reajuste === 'Sim'
      ? {
          indiceReajuste: d.indiceReajuste,
          periodicidadeReajuste: d.periodicidadeReajuste || 'Não definido',
          dataBaseReajuste: d.dataBaseReajuste,
        }
      : d.reajuste === 'Não'
      ? { indiceReajuste: 'Sem reajuste', periodicidadeReajuste: 'Sem reajuste', dataBaseReajuste: '' }
      : {};
  const vigencia: Partial<Contract> = {
    dataInicio: d.dataInicio,
    dataTermino: d.dataTermino,
    prazoMeses,
    dataEficacia: d.dataEficacia,
    valorMensalEstimado: !mudouValorOuPrazo
      ? c.valorMensalEstimado
      : c.valorMensalEstimado
      ? valorMensalComNovoValor(c, d.valorTotal, prazoMeses)
      : prazoMeses > 0
      ? d.valorTotal / prazoMeses
      : undefined,
  };
  if (contratoDeSuprimentos(c))
    return { alteracoes: alteracoesDoComplementar(c, d), campos: { ...vigencia, ...renovacao, ...reajuste } };
  return {
    alteracoes: [...alteracoesDoComplementar(c, d), ...parcelas.detalhes],
    campos: {
      tipoContrato: d.tipoContrato.trim(),
      titulo: d.titulo.trim(),
      descricaoFormal: d.descricaoFormal.trim(),
      escopoContratado: d.escopoContratado.trim(),
      localExecucao: d.localExecucao.trim() || undefined,
      prazosEntregaComercial: d.prazosEntregaComercial.trim() || undefined,
      garantiasComercial: d.garantiasComercial.trim() || undefined,
      responsavelJuridico: d.responsavelJuridico,
      responsavelComercialOrigem: d.responsavelComercialOrigem || undefined,
      contratanteNome: d.contratanteNome,
      contratanteCnpj: d.contratanteCnpj,
      contratadaNome: d.contratadaNome,
      contratadaCnpj: d.contratadaCnpj,
      dataAssinatura: d.dataAssinatura || undefined,
      documentoAssinadoId: d.documentoAssinadoId || undefined,
      ...vigencia,
      valorTotal: d.valorTotal,
      principaisCondicoesPagamento: d.principaisCondicoesPagamento.trim(),
      parcelasPagamento: parcelas.parcelasPagamento,
      marcosFaturamento: d.marcosFaturamento.trim() || undefined,
      condicoesFinanceiras: d.condicoesFinanceiras.trim() || undefined,
      ...renovacao,
      ...reajuste,
      gestorOperacional: d.gestorOperacional.trim(),
      departamentoResponsavel: d.departamentoResponsavel || undefined,
      condicoesExecucao: d.condicoesExecucao.trim() || undefined,
      observacoesGestao: d.observacoesGestao.trim() || undefined,
      referenciaComercial: c.referenciaComercial ?? {
        valorTotal: c.valorTotal,
        principaisCondicoesPagamento: c.principaisCondicoesPagamento,
        prazosEntregaComercial: c.prazosEntregaComercial,
        garantiasComercial: c.garantiasComercial,
        registradaEm: autoria.agora,
      },
    },
  };
}
