import type {
  AttachmentFile,
  Contract,
  ContractObligation,
  ContractStatus,
  DemandaJuridica,
  HistoryLog,
  Supplier,
  ValidacaoDeMinuta,
} from '../types/estos';
import {
  decidirMinuta,
  mudarSituacao,
  novaDemandaDeValidacao,
  trocarResponsavel,
  type AutorDaMovimentacao,
} from '../utils/demandasJuridicas';
import {
  detalheDaDecisao,
  detalheDoEncaminhamento,
  EFEITO_DA_DECISAO,
  linhaDoHistorico,
  mudancaDeSituacao,
  nomeDaMinuta,
  OBRIGACAO_DE_VALIDACAO,
  type DadosDaDecisao,
} from '../utils/validacaoDeMinuta';
import { GROUP_COMPANIES } from '../utils/formatters';

// D-123 e D-124: demonstração da validação de minutas. Três contratos cadastrados por Suprimentos: o da RL Serviços com três
// rodadas (duas demandas congeladas e a última concluída), um recém-encaminhado, ainda pendente no Jurídico, e um não
// encaminhado, que o Jurídico não vê. As demandas são montadas pelas mesmas regras das telas. Empresa, CNPJ e contatos
// são fictícios. D-128: sem vigência, renovação e reajuste, que só são definidos depois da assinatura.

const FABIO = { nome: 'Fábio Teles', cargo: 'Analista de Suprimentos' };
const BEATRIZ = 'Beatriz Lima';

const RL_SERVICOS: Supplier = {
  id: 'sup-5',
  razaoSocial: 'RL Serviços Facilities Ltda.',
  nomeFantasia: 'RL Serviços',
  cnpj: '52.000.310/0001-00',
  categoria: 'Limpeza, Conservação e Facilities',
  endereco: 'Av. dos Exemplos, 310',
  cidadeUf: 'Rio de Janeiro / RJ',
  situacao: 'Ativo',
  contatos: [
    { id: 's-6', nome: 'Renato Lopes', cargo: 'Gerente de Contratos', email: 'renato.lopes@exemplo.com.br', telefone: '(21) 3555-0310', principal: true },
  ],
  historico: [{ id: 'h-s5', data: '2026-12-01 09:30', usuario: FABIO.nome, acao: 'Fornecedor cadastrado' }],
};

type DadosDoContrato = Pick<
  Contract,
  | 'id'
  | 'numero'
  | 'fornecedorId'
  | 'empresaGrupo'
  | 'contratadaNome'
  | 'contratadaCnpj'
  | 'representantesContratada'
  | 'tipoContrato'
  | 'titulo'
  | 'descricaoFormal'
  | 'escopoContratado'
  | 'valorTotal'
  | 'principaisCondicoesPagamento'
  | 'itens'
  | 'gestorOperacional'
> &
  Partial<Contract>;

const contrato = (dados: DadosDoContrato): Contract => ({
  gestao: 'Suprimentos',
  cadastroConcluido: true,
  tipoParte: 'Fornecedor',
  responsavelJuridico: '',
  departamentoResponsavel: 'Suprimentos',
  situacao: 'Pendente de análise',
  contratanteNome: GROUP_COMPANIES[dados.empresaGrupo].razaoSocial,
  contratanteCnpj: GROUP_COMPANIES[dados.empresaGrupo].cnpj,
  representantesContratante: [{ nome: 'André Almeida', cargo: 'Diretor Administrativo', cpfMascarado: '***.000.000-**', tipo: 'Signatário' }],
  informacoesComerciaisResumo: '',
  dataInicio: '',
  dataTermino: '',
  prazoMeses: 0,
  dataEficacia: '',
  renovacaoPermitida: false,
  modalidadeRenovacao: 'Não definido',
  prazoAntecedenciaDias: 0,
  decisaoContinuidade: 'Pendente de análise',
  indiceReajuste: '',
  periodicidadeReajuste: 'Não definido',
  dataBaseReajuste: '',
  condicoesRescisao: '',
  motivosRescisao: '',
  procedimentosRescisao: '',
  multasPenalidades: '',
  condicoesAplicacaoPenalidades: '',
  arquivos: [],
  aditivos: [],
  historico: [],
  ...dados,
});

const arquivo = (id: string, nome: string, categoria: string, versao: string, dataUpload: string): AttachmentFile => ({
  id,
  nome,
  categoria,
  versao,
  dataUpload,
  usuario: FABIO.nome,
  tamanho: '950 KB',
  simuladoLocal: true,
});

const MINUTA = 'Minuta enviada pelo fornecedor';

/** Autor com identificadores fixos: os exemplos são sempre os mesmos. */
const autorDe = (prefixo: string) => {
  let n = 0;
  return (usuario: string, data: string): AutorDaMovimentacao => ({ usuario, data, novoId: (p) => `${p}-${prefixo}-${++n}` });
};

const obrigacaoDe = (id: string, contratoId: string, demanda: DemandaJuridica, extra: Partial<ContractObligation>): ContractObligation => ({
  id,
  contratoId,
  descricao: OBRIGACAO_DE_VALIDACAO,
  departamento: 'Jurídico',
  responsavel: 'A definir',
  prazo: demanda.prazo,
  periodicidade: 'Única',
  situacao: 'Em andamento',
  exigeDocumento: false,
  demandaId: demanda.id,
  ...extra,
});

// ---------- RL Serviços: processo completo ----------

function processoCompleto(numero: string, codigos: string[]) {
  const autor = autorDe('rl');
  const base = contrato({
    id: 'ct-10',
    numero,
    tipoContrato: 'Prestação de Serviços Contínuos',
    fornecedorId: RL_SERVICOS.id,
    empresaGrupo: 'EBCO',
    contratadaNome: RL_SERVICOS.razaoSocial,
    contratadaCnpj: RL_SERVICOS.cnpj,
    representantesContratada: [{ nome: 'Renato Lopes', cargo: 'Gerente de Contratos', cpfMascarado: '***.000.000-**', tipo: 'Signatário' }],
    titulo: 'Serviços de facilities na unidade Rio Galeão',
    descricaoFormal: 'Limpeza, conservação e apoio predial na unidade Rio Galeão.',
    escopoContratado: 'Equipe residente de limpeza e conservação, insumos incluídos, com supervisão semanal.',
    gestorOperacional: 'Eng. Marcos Vieira',
    valorTotal: 216000,
    principaisCondicoesPagamento: 'Faturamento mensal, 30 dias após a medição aprovada',
    itens: [
      { id: 'ci-sup-1', categoria: 'Serviço', descricao: 'Limpeza e conservação predial', quantidade: 12, unidade: 'MÊS', valorUnitario: 18000, descontoPercentual: 0 },
    ],
    arquivos: [
      arquivo('ca-rl-v3', 'Minuta_RL_Servicos_v3.docx', MINUTA, 'v3.0', '2026-12-16'),
      arquivo('ca-rl-v2', 'Minuta_RL_Servicos_v2.docx', MINUTA, 'v2.0', '2026-12-11'),
      arquivo('ca-rl-proposta', 'Proposta_Tecnica_RL_Servicos.pdf', 'Anexos complementares', 'v1.0', '2026-12-07'),
      arquivo('ca-rl-v1', 'Minuta_RL_Servicos_v1.docx', MINUTA, 'v1.0', '2026-12-07'),
    ],
  });

  const rodadas: Array<{ enviada: string; prazo: string; observacoes: string; analise: string; decidida: string; decisao: DadosDaDecisao }> = [
    {
      enviada: '2026-12-07 10:20',
      prazo: '2026-12-14',
      observacoes: 'Conferir as cláusulas de responsabilidade trabalhista e de rescisão.',
      analise: '2026-12-08 09:00',
      decidida: '2026-12-09 16:40',
      decisao: {
        resultado: 'Reprovada',
        justificativa:
          'A minuta transfere à contratante a responsabilidade por encargos trabalhistas e não prevê multa por rescisão antecipada. Ajustar a cláusula 7 (encargos trabalhistas) e a cláusula 12 (rescisão).',
        documentos: [],
      },
    },
    {
      enviada: '2026-12-11 14:05',
      prazo: '2026-12-16',
      observacoes: 'O fornecedor aceitou a multa; a cláusula trabalhista foi reescrita.',
      analise: '2026-12-11 15:20',
      decidida: '2026-12-14 11:30',
      decisao: {
        resultado: 'Reprovada',
        justificativa:
          'A rescisão foi corrigida, mas falta garantia para as verbas trabalhistas da equipe residente. Incluir retenção ou garantia na cláusula 9.',
        documentos: [],
      },
    },
    {
      enviada: '2026-12-16 09:15',
      prazo: '2026-12-18',
      observacoes: 'Garantia trabalhista incluída na cláusula 9.',
      analise: '2026-12-16 10:40',
      decidida: '2026-12-17 15:10',
      decisao: { resultado: 'Aprovada', justificativa: 'Minuta adequada. Liberada para formalização e assinatura.', documentos: [] },
    },
  ];

  const historico: HistoryLog[] = [];
  const registrar = (data: string, usuario: string, acao: string, detalhe?: string) =>
    historico.unshift({ id: `hc-rl-${historico.length + 1}`, data, usuario, acao, detalhe });
  registrar('2026-12-07 09:50', FABIO.nome, 'Contrato cadastrado por Suprimentos', `${numero} — ${base.titulo}`);

  let situacao: ContractStatus = 'Pendente de análise';
  const demandas = rodadas.map((r, i) => {
    const codigo = codigos[i];
    const validacao: ValidacaoDeMinuta = {
      rodada: i + 1,
      obrigacaoId: 'obr-sup-1',
      minutaId: `ca-rl-v${i + 1}`,
      complementaresIds: ['ca-rl-proposta'],
      observacoes: r.observacoes,
    };
    const minuta = nomeDaMinuta(validacao, base);
    const envio = { prioridade: 'Média' as const, prazo: r.prazo, unidade: 'Rio Galeão' };
    registrar(
      r.enviada,
      FABIO.nome,
      `${minuta} encaminhada ao Jurídico`,
      linhaDoHistorico(
        `Demanda ${codigo}`,
        `Rodada ${i + 1}`,
        detalheDoEncaminhamento(validacao, envio, base),
        mudancaDeSituacao(situacao, 'Aguardando aprovação')
      )
    );
    const gerada = novaDemandaDeValidacao(base, validacao, envio, codigo, FABIO, autor(FABIO.nome, r.enviada));
    // D-134: assumir e iniciar são dois passos
    const beatriz = autor(BEATRIZ, r.analise);
    const emAnalise = mudarSituacao(trocarResponsavel(gerada, BEATRIZ, '', beatriz), 'Em análise', '', beatriz);
    registrar(r.analise, BEATRIZ, 'Análise da minuta iniciada pelo Jurídico', `${codigo} · Responsável: ${BEATRIZ}`);
    const decidida = decidirMinuta(emAnalise, base, r.decisao, autor(BEATRIZ, r.decidida));
    situacao = EFEITO_DA_DECISAO[r.decisao.resultado].contrato;
    registrar(
      r.decidida,
      BEATRIZ,
      `${minuta} ${r.decisao.resultado.toLowerCase()} pelo Jurídico`,
      linhaDoHistorico(`Demanda ${codigo}`, detalheDaDecisao(decidida.validacao!, []), mudancaDeSituacao('Aguardando aprovação', situacao))
    );
    return decidida;
  });

  return {
    contrato: { ...base, situacao, cadastroComplementar: { situacao: 'Pendente' as const }, historico },
    demandas,
    obrigacao: obrigacaoDe('obr-sup-1', base.id, demandas[2], { situacao: 'Concluída', dataConclusao: '2026-12-17' }),
  };
}

// ---------- Vigília: recém-encaminhado ----------

function processoPendente(numero: string, codigo: string) {
  const base = contrato({
    id: 'ct-11',
    numero,
    situacao: 'Aguardando aprovação',
    tipoContrato: 'Prestação de Serviços Contínuos',
    fornecedorId: 'sup-3',
    empresaGrupo: 'Seabox',
    contratadaNome: 'Vigília Segurança Patrimonial Ltda.',
    contratadaCnpj: '19.802.110/0001-07',
    representantesContratada: [{ nome: 'Roberto Cardoso', cargo: 'Supervisor Operacional', cpfMascarado: '***.000.000-**', tipo: 'Signatário' }],
    titulo: 'Monitoramento eletrônico da Base Itajaí',
    descricaoFormal: 'Instalação e monitoramento remoto de câmeras e alarmes na Base Itajaí.',
    escopoContratado: 'Monitoramento 24 horas, manutenção dos equipamentos e atendimento a ocorrências.',
    gestorOperacional: 'Eng. Marcos Vieira',
    valorTotal: 90000,
    principaisCondicoesPagamento: 'Faturamento mensal em 30 dias',
    itens: [
      { id: 'ci-sup-2', categoria: 'Serviço', descricao: 'Monitoramento eletrônico 24 horas', quantidade: 12, unidade: 'MÊS', valorUnitario: 7500, descontoPercentual: 0 },
    ],
    arquivos: [arquivo('ca-vig-v1', 'Minuta_Vigilia_Monitoramento.docx', MINUTA, 'v1.0', '2026-12-23')],
  });
  const quando = '2026-12-23 11:10';
  const envio = { prioridade: 'Média' as const, prazo: '2027-01-08', unidade: 'Base Itajaí' };
  const validacao: ValidacaoDeMinuta = {
    rodada: 1,
    obrigacaoId: 'obr-sup-2',
    minutaId: 'ca-vig-v1',
    complementaresIds: [],
    observacoes: 'Confirmar o prazo de atendimento a ocorrências e a multa por falha.',
  };
  const demanda = novaDemandaDeValidacao(base, validacao, envio, codigo, FABIO, autorDe('vig')(FABIO.nome, quando));
  const historico: HistoryLog[] = [
    {
      id: 'hc-vig-2',
      data: quando,
      usuario: FABIO.nome,
      acao: 'Minuta v1.0 encaminhada ao Jurídico',
      detalhe: linhaDoHistorico(
        `Demanda ${codigo}`,
        'Rodada 1',
        detalheDoEncaminhamento(validacao, envio, base),
        mudancaDeSituacao('Pendente de análise', 'Aguardando aprovação')
      ),
    },
    { id: 'hc-vig-1', data: '2026-12-23 10:40', usuario: FABIO.nome, acao: 'Contrato cadastrado por Suprimentos', detalhe: `${numero} — ${base.titulo}` },
  ];
  return { contrato: { ...base, historico }, demanda, obrigacao: obrigacaoDe('obr-sup-2', base.id, demanda, {}) };
}

// ---------- TechParts: não encaminhado ----------

const semEncaminhamento = (numero: string): Contract =>
  contrato({
    id: 'ct-12',
    numero,
    tipoContrato: 'Fornecimento de Componentes',
    fornecedorId: 'sup-2',
    empresaGrupo: 'EBCO',
    contratadaNome: 'TechParts Suprimentos Industriais Ltda.',
    contratadaCnpj: '44.918.230/0001-25',
    representantesContratada: [{ nome: 'Juliana Silveira', cargo: 'Gerente de Contas Corporativas', cpfMascarado: '***.000.000-**', tipo: 'Signatário' }],
    titulo: 'Fornecimento de cabos e conectores de reposição',
    descricaoFormal: 'Fornecimento sob demanda de cabos e conectores para manutenção.',
    escopoContratado: 'Entregas parceladas mediante pedido de compra.',
    gestorOperacional: 'Eng. Marcos Vieira',
    valorTotal: 48000,
    principaisCondicoesPagamento: '30 dias após o recebimento',
    itens: [
      { id: 'ci-sup-3', categoria: 'Produto', descricao: 'Kit de cabos e conectores', quantidade: 40, unidade: 'UN', valorUnitario: 1200, descontoPercentual: 0 },
    ],
    historico: [
      { id: 'hc-tec-1', data: '2026-12-22 15:20', usuario: FABIO.nome, acao: 'Contrato cadastrado por Suprimentos', detalhe: `${numero} — Fornecimento de cabos e conectores de reposição` },
    ],
  });

interface ComContratos {
  suppliers: Supplier[];
  contracts: Contract[];
  obligations: ContractObligation[];
  demandas: DemandaJuridica[];
}

const EXEMPLOS = ['ct-10', 'ct-11', 'ct-12'];
const SO_EVENTOS_DE_ORIGEM = /^h[cd]-(rl|vig|tec)-\d+$/;

/** Os exemplos da D-123 (rodadas numa demanda só) e da D-124 (com Em tratativa), enquanto ninguém os usou. */
const exemplosAntigosSemUso = (demandas: DemandaJuridica[], contratos: Contract[]): boolean =>
  demandas.some((d) => d.validacao && (!('rodada' in d.validacao) || d.historico.some((h) => h.situacao === 'Em tratativa'))) &&
  [...demandas, ...contratos].every((x) => x.historico.every((h) => SO_EVENTOS_DE_ORIGEM.test(h.id)));

/**
 * Acrescenta os exemplos uma única vez, sem tocar no que já existe. Os números vêm da sequência de quem recebe: contratos e
 * demandas já cadastrados neste computador nunca ficam com número repetido. Os antigos ainda sem uso dão lugar aos atuais,
 * com os mesmos números.
 */
export function incluirExemplosDeSuprimentos<T extends ComContratos>(
  salvo: T,
  proximoCodigo: (prefixo: string, usados: string[], casas: number) => string
): T {
  const contratosAntigos = salvo.contracts.filter((c) => EXEMPLOS.includes(c.id));
  const demandasAntigas = salvo.demandas.filter((d) => EXEMPLOS.includes(d.contratoId));
  if (contratosAntigos.length > 0 && !exemplosAntigosSemUso(demandasAntigas, contratosAntigos)) return salvo;
  const estado: T = {
    ...salvo,
    contracts: salvo.contracts.filter((c) => !contratosAntigos.includes(c)),
    obligations: salvo.obligations.filter((o) => !EXEMPLOS.includes(o.contratoId)),
    demandas: salvo.demandas.filter((d) => !demandasAntigas.includes(d)),
  };
  const numeros = salvo.contracts.map((c) => c.numero);
  const codigos = salvo.demandas.map((d) => d.codigo);
  const livres = [...contratosAntigos.map((c) => c.numero), ...demandasAntigas.map((d) => d.codigo)].sort();
  const reservar = (prefixo: string, usados: string[]) => {
    const livre = livres.findIndex((n) => n.startsWith(prefixo));
    if (livre >= 0) return livres.splice(livre, 1)[0];
    const novo = proximoCodigo(prefixo, usados, 4);
    usados.push(novo);
    return novo;
  };
  const completo = processoCompleto(
    reservar('CF-2026', numeros),
    [1, 2, 3].map(() => reservar('DJ-2026', codigos))
  );
  const pendente = processoPendente(reservar('CF-2026', numeros), reservar('DJ-2026', codigos));
  return {
    ...estado,
    suppliers: estado.suppliers.some((s) => s.id === RL_SERVICOS.id) ? estado.suppliers : [...estado.suppliers, RL_SERVICOS],
    contracts: [...estado.contracts, completo.contrato, pendente.contrato, semEncaminhamento(reservar('CF-2026', numeros))],
    obligations: [...estado.obligations, completo.obrigacao, pendente.obrigacao],
    demandas: [...estado.demandas, ...completo.demandas, pendente.demanda],
  };
}
