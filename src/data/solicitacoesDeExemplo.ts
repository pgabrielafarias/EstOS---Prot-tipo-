import type {
  AnexoSelecionado,
  CampoDoTemplate,
  CampoPadrao,
  DemandaJuridica,
  ExigenciaDoCampo,
  ObligationDepartment,
  Solicitacao,
  TemplateDeSolicitacao,
  TipoDeCampo,
  UserProfile,
} from '../types/estos';
import { anexar, concluir, mudarSituacao, trocarResponsavel, type AutorDaMovimentacao } from '../utils/demandasJuridicas';
import { registrarNoDepartamento } from '../utils/controleDasSolicitacoes';
import { escreverNaSolicitacao, novaSolicitacao, SOLICITACAO_EM_BRANCO, type DadosDaSolicitacao } from '../utils/solicitacoes';

// D-138: templates e solicitações de demonstração. As solicitações passam pelas mesmas funções do cadastro e do atendimento,
// então o vínculo com a demanda e os históricos saem iguais aos de um registro feito na tela.

type Campo = [tipo: TipoDeCampo, pergunta: string, obrigatorio?: boolean, opcoes?: string[], orientacao?: string];

const template = (
  id: string,
  departamento: ObligationDepartment,
  tipo: string,
  descricao: string,
  padrao: Partial<Record<CampoPadrao, ExigenciaDoCampo>>,
  campos: Campo[],
  autor: string
): TemplateDeSolicitacao => ({
  id,
  nome: tipo,
  descricao,
  departamento,
  tipo,
  padrao: { prioridade: 'Obrigatório', prazo: 'Opcional', empresa: 'Obrigatório', unidade: 'Opcional', ...padrao },
  campos: campos.map(
    ([tipoDoCampo, pergunta, obrigatorio = false, opcoes = [], orientacao = ''], i): CampoDoTemplate => ({
      id: `${id}-c${i + 1}`,
      tipo: tipoDoCampo,
      pergunta,
      orientacao,
      obrigatorio,
      opcoes,
    })
  ),
  ativo: true,
  versao: 1,
  atualizadoEm: '2026-12-07 09:00',
  atualizadoPor: autor,
});

export const SEED_TEMPLATES: TemplateDeSolicitacao[] = [
  template(
    'tp-contrato',
    'Jurídico',
    'Análise de contrato',
    'Revisão de minutas e contratos antes da assinatura.',
    { prazo: 'Obrigatório' },
    [
      ['Texto curto', 'Nome da outra parte', true, [], 'Razão social do cliente, fornecedor ou parceiro.'],
      ['Seleção única', 'O documento é', true, ['Contrato novo', 'Alteração de contrato existente', 'Renovação']],
      ['Número', 'Valor estimado (R$)', false, [], 'Se ainda não houver valor definido, deixe em branco.'],
      ['Data', 'Data prevista para a assinatura'],
      ['Texto longo', 'Pontos que precisam de atenção', true, [], 'Cláusulas, multas, prazos ou condições que geram dúvida.'],
      ['Anexos', 'Minuta ou contrato', true, [], 'Envie a versão mais recente recebida.'],
    ],
    'Renata Moura'
  ),
  template(
    'tp-parecer',
    'Jurídico',
    'Parecer jurídico',
    'Orientação do Jurídico sobre uma situação ou decisão da área.',
    {},
    [
      ['Texto longo', 'Descreva a situação', true, [], 'O que aconteceu, quando e quem está envolvido.'],
      ['Texto longo', 'Qual é a dúvida a ser respondida?', true],
      ['Lista suspensa', 'Assunto principal', true, ['Contratual', 'Trabalhista', 'Tributário', 'Regulatório', 'Outro']],
      ['Anexos', 'Documentos de apoio'],
      ['Informação complementar', 'O que já foi feito até aqui'],
    ],
    'Renata Moura'
  ),
  template(
    'tp-documental',
    'Jurídico',
    'Análise documental',
    'Conferência de documentos recebidos ou que serão enviados a terceiros.',
    { prazo: 'Obrigatório' },
    [
      ['Seleção múltipla', 'Documentos para análise', true, ['Certidões', 'Atos societários', 'Licenças', 'Declarações', 'Outros']],
      ['Texto curto', 'Finalidade da análise', true, [], 'Ex.: habilitação em licitação, cadastro em cliente.'],
      ['Anexos', 'Arquivos para conferência', true],
    ],
    'Renata Moura'
  ),
  template(
    'tp-procuracao',
    'Jurídico',
    'Procuração',
    'Elaboração de procuração para representação da empresa.',
    { prazo: 'Obrigatório', unidade: 'Não pedir' },
    [
      ['Texto curto', 'Nome completo do outorgado', true],
      ['Lista suspensa', 'Finalidade', true, ['Licitação', 'Órgão público', 'Banco', 'Assinatura de contrato', 'Outra']],
      ['Texto longo', 'Poderes necessários', true, [], 'Descreva o que a pessoa poderá fazer em nome da empresa.'],
      ['Data', 'Válida até', true],
      ['Seleção única', 'Reconhecimento de firma?', true, ['Sim', 'Não']],
    ],
    'Renata Moura'
  ),
  template(
    'tp-compra',
    'Suprimentos',
    'Solicitação de compra',
    'Compra de materiais, equipamentos ou serviços.',
    { prazo: 'Obrigatório', unidade: 'Obrigatório' },
    [
      ['Texto curto', 'Item ou serviço', true],
      ['Número', 'Quantidade', true],
      ['Texto longo', 'Especificação', true, [], 'Medidas, marca de referência, normas ou modelo.'],
      ['Seleção única', 'Já existe orçamento?', true, ['Sim', 'Não']],
      ['Anexos', 'Orçamento ou especificação técnica'],
    ],
    'Helena Duarte'
  ),
  template(
    'tp-cotacao',
    'Suprimentos',
    'Cotação',
    'Levantamento de preços, sem compromisso de compra.',
    {},
    [
      ['Texto longo', 'O que deve ser cotado', true],
      ['Número', 'Quantidade de fornecedores desejada'],
      ['Texto curto', 'Fornecedores sugeridos'],
    ],
    'Helena Duarte'
  ),
  template(
    'tp-fornecedor',
    'Suprimentos',
    'Cadastro de fornecedor',
    'Inclusão de um fornecedor para compras e contratos.',
    { prioridade: 'Opcional', unidade: 'Não pedir' },
    [
      ['Texto curto', 'Razão social', true],
      ['Texto curto', 'CNPJ', true],
      ['Seleção múltipla', 'O que o fornecedor oferece', true, ['Materiais', 'Equipamentos', 'Serviços', 'Locação']],
      ['Texto curto', 'Contato do fornecedor', true, [], 'Nome, e-mail ou telefone.'],
      ['Anexos', 'Documentos do fornecedor'],
    ],
    'Helena Duarte'
  ),
  template(
    'tp-desenvolvimento',
    'TI',
    'Desenvolvimento',
    'Criação de um sistema, relatório ou integração.',
    { empresa: 'Não pedir', unidade: 'Não pedir' },
    [
      ['Texto longo', 'Que problema precisa ser resolvido?', true],
      ['Texto longo', 'Resultado esperado', true],
      ['Texto curto', 'Quem vai usar', true],
      ['Anexos', 'Exemplos ou telas de referência'],
    ],
    'André Valente'
  ),
  template(
    'tp-melhoria',
    'TI',
    'Melhoria',
    'Aperfeiçoamento de um sistema que já existe.',
    { empresa: 'Não pedir', unidade: 'Não pedir' },
    [
      ['Texto curto', 'Sistema', true],
      ['Texto longo', 'Como funciona hoje', true],
      ['Texto longo', 'Como deveria funcionar', true],
    ],
    'André Valente'
  ),
  template(
    'tp-alteracao',
    'TI',
    'Alteração de sistema',
    'Mudança de regra, campo ou acesso em um sistema em uso.',
    { empresa: 'Não pedir', unidade: 'Não pedir' },
    [
      ['Texto curto', 'Sistema', true],
      ['Lista suspensa', 'O que muda', true, ['Regra', 'Campo ou tela', 'Acesso de usuário', 'Relatório']],
      ['Texto longo', 'Descreva a alteração', true],
    ],
    'André Valente'
  ),
];

const arquivo = (nome: string, tamanho = '480 KB'): AnexoSelecionado => ({ nome, tamanho });

interface Pedido {
  solicitante: string;
  template: string;
  em: string;
  dados: Partial<Omit<DadosDaSolicitacao, 'respostas' | 'anexosDasPerguntas'>>;
  respostas: Array<string | string[] | AnexoSelecionado[] | undefined>; // na ordem das perguntas
  // Atendimento no Jurídico, do mais antigo para o mais recente
  atendimento?: Array<{
    em: string;
    quem: string;
    demanda?: (d: DemandaJuridica, autor: AutorDaMovimentacao) => DemandaJuridica;
    solicitacao?: (s: Solicitacao, autor: AutorDaMovimentacao) => Solicitacao;
  }>;
}

const assumir = (em: string, quem: string, responsavel = quem) => ({
  em,
  quem,
  demanda: (d: DemandaJuridica, a: AutorDaMovimentacao) => trocarResponsavel(d, responsavel, '', a),
});
const passar = (em: string, quem: string, situacao: DemandaJuridica['situacao'], texto = '') => ({
  em,
  quem,
  demanda: (d: DemandaJuridica, a: AutorDaMovimentacao) => mudarSituacao(d, situacao, texto, a),
});
const escrever = (em: string, quem: string, tipo: Parameters<typeof escreverNaSolicitacao>[1], texto: string, anexos: AnexoSelecionado[] = []) => ({
  em,
  quem,
  solicitacao: (s: Solicitacao, a: AutorDaMovimentacao) => escreverNaSolicitacao(s, tipo, texto, anexos, a),
});

const PEDIDOS: Pedido[] = [
  {
    solicitante: 'u-5',
    template: 'tp-procuracao',
    em: '2026-12-08 09:40',
    dados: { assunto: 'Procuração para licitação da Receita Federal', prioridade: 'Alta', prazo: '2026-12-15', empresa: 'EBCO' },
    respostas: ['Carlos Eduardo', 'Licitação', 'Representar a empresa na sessão pública, assinar propostas e interpor recursos.', '2027-06-30', 'Sim'],
    atendimento: [
      assumir('2026-12-08 10:15', 'Thiago Ramos'),
      passar('2026-12-08 10:20', 'Thiago Ramos', 'Em análise'),
      passar('2026-12-09 14:00', 'Thiago Ramos', 'Em tratativa'),
      {
        em: '2026-12-10 11:30',
        quem: 'Thiago Ramos',
        demanda: (d, a) => anexar(d, { nome: 'Procuracao_Carlos_Eduardo.pdf', categoria: 'Documento' }, a),
      },
      {
        em: '2026-12-10 11:35',
        quem: 'Thiago Ramos',
        demanda: (d, a) =>
          concluir(d, { solucao: 'Procuração elaborada, assinada pela diretoria e com firma reconhecida.', respostaEncaminhada: '', documentoFinal: '' }, a),
      },
    ],
  },
  {
    solicitante: 'u-6',
    template: 'tp-documental',
    em: '2026-12-16 15:10',
    dados: { assunto: 'Conferência das licenças da transportadora', prioridade: 'Média', prazo: '2027-01-12', empresa: 'Techscan Distribuidora', unidade: 'Terminal Paranaguá' },
    respostas: [['Licenças', 'Certidões'], 'Homologação da transportadora para o terminal', [arquivo('Licencas_Transportadora.pdf', '1,2 MB')]],
    atendimento: [
      assumir('2026-12-16 16:00', 'Renata Moura', 'Beatriz Lima'),
      passar('2026-12-17 09:10', 'Beatriz Lima', 'Em análise'),
      escrever('2026-12-17 09:30', 'Beatriz Lima', 'Pedido de informações', 'Falta a certidão negativa federal. Pode enviar a versão vigente?'),
      escrever('2026-12-18 14:20', 'Fábio Teles', 'Resposta do solicitante', 'Segue a certidão emitida hoje pela transportadora.', [arquivo('CND_Federal_Transportadora.pdf')]),
      passar('2026-12-21 10:00', 'Beatriz Lima', 'Em tratativa'),
    ],
  },
  {
    solicitante: 'u-5',
    template: 'tp-contrato',
    em: '2026-12-21 11:05',
    dados: { assunto: 'Minuta de locação de scanner para o porto seco', prioridade: 'Alta', prazo: '2027-01-08', empresa: 'Techscan Comércio', informacoes: 'O cliente pretende assinar ainda em janeiro.' },
    respostas: [
      'Porto Seco Serra Azul Ltda.',
      'Contrato novo',
      '480000',
      '2027-01-15',
      'O cliente pede multa de 20% por indisponibilidade e foro em outra cidade.',
      [arquivo('Minuta_Porto_Seco_Serra_Azul.docx', '310 KB')],
    ],
    atendimento: [
      assumir('2026-12-21 14:00', 'Beatriz Lima'),
      passar('2026-12-22 09:00', 'Beatriz Lima', 'Em análise'),
      escrever('2026-12-23 10:45', 'Beatriz Lima', 'Pedido de informações', 'Qual é o índice de disponibilidade combinado com o cliente? A minuta cita a multa, mas não a meta.'),
    ],
  },
  {
    solicitante: 'u-5',
    template: 'tp-parecer',
    em: '2026-12-22 16:30',
    dados: { assunto: 'Uso da marca do cliente em material de divulgação', prioridade: 'Baixa', empresa: 'Seabox' },
    respostas: ['O Comercial quer citar um cliente em uma apresentação institucional.', 'É necessária autorização por escrito?', 'Contratual'],
    atendimento: [
      assumir('2026-12-23 08:50', 'Thiago Ramos'),
      passar('2026-12-23 09:00', 'Thiago Ramos', 'Cancelada', 'O cliente não será mais citado na apresentação, conforme aviso da área.'),
    ],
  },
  {
    solicitante: 'u-7',
    template: 'tp-parecer',
    em: '2026-12-28 09:25',
    dados: { assunto: 'Responsabilidade por projeto alterado pelo cliente', prioridade: 'Média', prazo: '2027-01-14', empresa: 'EBCO', unidade: 'Unidade Santos / Operações' },
    respostas: [
      'O cliente alterou a fundação do equipamento depois da aprovação do projeto executivo.',
      'A empresa responde por recalque causado pela alteração?',
      'Contratual',
      [arquivo('Projeto_Executivo_Rev03.pdf', '4,8 MB'), arquivo('Email_Alteracao_Fundacao.pdf')],
      'A Engenharia já registrou a ressalva por e-mail.',
    ],
  },
  {
    solicitante: 'u-7',
    template: 'tp-compra',
    em: '2026-12-29 10:00',
    dados: { assunto: 'Sensores de temperatura para teste em campo', prioridade: 'Média', prazo: '2027-01-20', empresa: 'EBCO', unidade: 'Base Itajaí' },
    respostas: ['Sensor de temperatura industrial', '6', 'Faixa de -40 °C a 85 °C, saída digital, grau de proteção IP67.', 'Não'],
  },
  {
    solicitante: 'u-1',
    template: 'tp-melhoria',
    em: '2026-12-29 14:15',
    dados: { assunto: 'Aviso de vencimento de documentos por e-mail', prioridade: 'Baixa' },
    respostas: ['EstOS', 'O vencimento dos documentos é acompanhado só pela tela de Controle.', 'O responsável receber um e-mail trinta dias antes do vencimento.'],
  },
];

const ehAnexo = (v: unknown): v is AnexoSelecionado[] => Array.isArray(v) && typeof v[0] === 'object';

/** Acrescenta as solicitações de demonstração e as demandas delas, com os próximos números livres. Nada existente muda. */
export function incluirExemplosDeSolicitacoes<T extends { demandas: DemandaJuridica[] }>(
  estado: T,
  proximoCodigo: (prefixo: string, usados: string[], casas: number) => string,
  pessoas: UserProfile[]
): T & { solicitacoes: Solicitacao[] } {
  let demandas = estado.demandas;
  const solicitacoes: Solicitacao[] = [];
  PEDIDOS.forEach((p, n) => {
    let sequencia = 0;
    const autor = (usuario: string, data: string): AutorDaMovimentacao => ({
      usuario,
      data,
      novoId: (prefixo) => `${prefixo}-ex${n + 1}-${(sequencia += 1)}`,
    });
    const solicitante = pessoas.find((u) => u.id === p.solicitante)!;
    const modelo = SEED_TEMPLATES.find((t) => t.id === p.template)!;
    const dados: DadosDaSolicitacao = { ...SOLICITACAO_EM_BRANCO, ...p.dados, respostas: {}, anexosDasPerguntas: {} };
    modelo.campos.forEach((c, i) => {
      const r = p.respostas[i];
      if (ehAnexo(r)) dados.anexosDasPerguntas[c.id] = r;
      else if (r) dados.respostas[c.id] = r;
    });
    const quem = autor(solicitante.nome, p.em);
    const codigo = `SOL-2026-${String(n + 1).padStart(4, '0')}`;
    const criada = registrarNoDepartamento(novaSolicitacao(modelo, dados, codigo, solicitante, quem), { demandas }, proximoCodigo, quem);
    let s = criada.solicitacao;
    demandas = criada.gravar({ demandas }).demandas ?? demandas;
    p.atendimento?.forEach((passo) => {
      const a = autor(passo.quem, passo.em);
      if (passo.demanda) demandas = demandas.map((d) => (d.id === s.registroId ? passo.demanda!(d, a) : d));
      if (passo.solicitacao) s = passo.solicitacao(s, a);
    });
    solicitacoes.unshift(s);
  });
  return { ...estado, demandas, solicitacoes };
}
