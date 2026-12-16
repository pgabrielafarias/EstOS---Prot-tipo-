import {
  Client,
  ConferenciaSignatarios,
  ContactPerson,
  Contract,
  ContractStatus,
  HistoryLog,
  LegalRepresentative,
  SignatarioIndicado,
} from '../types/estos';

// Signatários do cliente: indicados pelo Comercial na proposta (a partir dos contatos do cliente)
// e conferidos pelo Jurídico no cadastro do contrato.

const digitos = (valor?: string) => (valor || '').replace(/\D/g, '');

// Máscara progressiva 000.000.000-00, no máximo 11 dígitos
export const formatarCpf = (valor: string): string => {
  const d = digitos(valor).slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
};

// CPF é opcional; se informado, precisa estar completo
export const cpfIncompleto = (cpf?: string): boolean => {
  const n = digitos(cpf).length;
  return n > 0 && n !== 11;
};

// Mesmo formato mascarado já usado nos representantes do contrato
export const mascararCpf = (cpf?: string): string => {
  const d = digitos(cpf);
  return d.length === 11 ? `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**` : '—';
};

export const signatarioDoContato = (c: ContactPerson): SignatarioIndicado => ({
  contatoId: c.id,
  nome: c.nome,
  cpf: c.cpf || undefined,
  email: c.email,
  telefone: c.telefone,
  cargo: c.cargo,
});

// RN10: mantém só signatários que são contatos do cliente informado, com os dados atuais do cadastro
export const signatariosDoCliente = (
  lista: SignatarioIndicado[] | undefined,
  cliente: Client | undefined
): SignatarioIndicado[] => {
  if (!cliente || !lista) return [];
  return lista.flatMap((s) => {
    const contato = cliente.contatos.find((c) => c.id === s.contatoId);
    return contato ? [signatarioDoContato(contato)] : [];
  });
};

const normalizarNome = (nome: string) => nome.trim().replace(/\s+/g, ' ').toLowerCase();

// Cadastro único: mesmo CPF, mesmo e-mail ou mesmo nome (ignorando maiúsculas e espaços)
export const contatoDuplicado = (
  contatos: ContactPerson[],
  novo: Pick<ContactPerson, 'nome' | 'email' | 'cpf'>
): { contato: ContactPerson; campo: 'CPF' | 'e-mail' | 'nome' } | undefined => {
  const cpf = digitos(novo.cpf);
  const email = novo.email.trim().toLowerCase();
  const nome = normalizarNome(novo.nome);
  for (const c of contatos) {
    if (cpf && digitos(c.cpf) === cpf) return { contato: c, campo: 'CPF' };
    if (email && c.email.trim().toLowerCase() === email) return { contato: c, campo: 'e-mail' };
    if (nome && normalizarNome(c.nome) === nome) return { contato: c, campo: 'nome' };
  }
  return undefined;
};

export const nomesDosSignatarios = (lista: SignatarioIndicado[] | undefined): string =>
  lista && lista.length > 0 ? lista.map((s) => s.nome).join(', ') : 'nenhum signatário';

// Dados completos de cada signatário, para o histórico preservar o que foi recebido ou corrigido
export const descreverSignatarios = (lista: SignatarioIndicado[] | undefined): string =>
  lista && lista.length > 0
    ? lista
        .map(
          (s) =>
            `${s.nome} (CPF ${s.cpf || 'não informado'} · ${s.email || 'sem e-mail'} · ${s.telefone || 'sem telefone'} · ${s.cargo || 'sem cargo'})`
        )
        .join('; ')
    : 'nenhum signatário';

export const mesmosSignatarios = (a?: SignatarioIndicado[], b?: SignatarioIndicado[]): boolean =>
  JSON.stringify(a || []) === JSON.stringify(b || []);

// ---------------------------------------------------------------------------------------------
// Conferência pelo Jurídico

const registro = (data: string, usuario: string, acao: string, detalhe?: string): HistoryLog => ({
  id: `hs-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  data,
  usuario,
  acao,
  detalhe,
});

// Recebimento (ou novo recebimento) dos signatários do CRM: volta para "Aguardando confirmação"
// e preserva o histórico da conferência anterior.
export const receberSignatarios = (
  lista: SignatarioIndicado[],
  origem: string,
  usuario: string,
  quando: string,
  acao: string,
  anterior?: ConferenciaSignatarios
): ConferenciaSignatarios => ({
  situacao: 'Aguardando confirmação',
  recebidos: lista.map((s) => ({ ...s })),
  recebidosEm: quando,
  recebidosDe: origem,
  signatarios: lista.map((s) => ({ ...s })),
  historico: [
    registro(quando, usuario, acao, `${origem} · ${descreverSignatarios(lista)}`),
    ...(anterior?.historico || []),
  ],
});

export const confirmarSignatarios = (
  conf: ConferenciaSignatarios,
  usuario: string,
  quando: string
): ConferenciaSignatarios => ({
  ...conf,
  situacao: 'Confirmado',
  confirmadoPor: usuario,
  confirmadoEm: quando,
  historico: [
    registro(quando, usuario, 'Signatários confirmados pelo Jurídico', descreverSignatarios(conf.signatarios)),
    ...conf.historico,
  ],
});

// Signatário incluído pelo Jurídico que não está entre os contatos do cliente
export const PREFIXO_SIGNATARIO_MANUAL = 'manual-';

export const novoSignatarioManual = (): SignatarioIndicado => ({
  contatoId: `${PREFIXO_SIGNATARIO_MANUAL}${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  nome: '',
  cpf: undefined,
  email: '',
  telefone: '',
  cargo: '',
});

const CAMPOS_DO_SIGNATARIO: { campo: keyof Omit<SignatarioIndicado, 'contatoId'>; rotulo: string }[] = [
  { campo: 'nome', rotulo: 'nome' },
  { campo: 'cpf', rotulo: 'CPF' },
  { campo: 'email', rotulo: 'e-mail' },
  { campo: 'telefone', rotulo: 'telefone' },
  { campo: 'cargo', rotulo: 'cargo' },
];

const valorNoHistorico = (valor?: string) => (valor && valor.trim() ? `"${valor}"` : 'vazio');

// O que mudou entre a lista anterior e a corrigida, para o histórico da conferência
export const descreverAlteracoesDosSignatarios = (
  antes: SignatarioIndicado[],
  depois: SignatarioIndicado[]
): string => {
  const partes: string[] = [];
  depois.forEach((novo) => {
    const anterior = antes.find((s) => s.contatoId === novo.contatoId);
    if (!anterior) {
      partes.push(`incluído ${descreverSignatarios([novo])}`);
      return;
    }
    const mudancas = CAMPOS_DO_SIGNATARIO.filter(({ campo }) => (anterior[campo] || '') !== (novo[campo] || '')).map(
      ({ campo, rotulo }) => `${rotulo} de ${valorNoHistorico(anterior[campo])} para ${valorNoHistorico(novo[campo])}`
    );
    if (mudancas.length > 0) partes.push(`${anterior.nome || novo.nome}: ${mudancas.join(', ')}`);
  });
  antes
    .filter((s) => !depois.some((d) => d.contatoId === s.contatoId))
    .forEach((s) => partes.push(`retirado ${s.nome}`));
  return partes.join('; ');
};

// Correção feita diretamente pelo Jurídico no contrato: a lista recebida do CRM (e a proposta)
// ficam preservadas, e a lista corrigida precisa ser confirmada de novo.
export const corrigirSignatarios = (
  conf: ConferenciaSignatarios,
  lista: SignatarioIndicado[],
  usuario: string,
  quando: string
): ConferenciaSignatarios => ({
  ...conf,
  situacao: 'Aguardando confirmação',
  signatarios: lista.map((s) => ({ ...s })),
  confirmadoPor: undefined,
  confirmadoEm: undefined,
  historico: [
    registro(
      quando,
      usuario,
      'Signatários corrigidos pelo Jurídico',
      `${descreverAlteracoesDosSignatarios(conf.signatarios, lista)} · Lista após a correção: ${descreverSignatarios(lista)}`
    ),
    ...conf.historico,
  ],
});

// Lista em conferência diferente da recebida do CRM
export const signatariosCorrigidosPeloJuridico = (conf?: ConferenciaSignatarios): boolean =>
  Boolean(conf) && !mesmosSignatarios(conf!.recebidos, conf!.signatarios);

// Signatários do contrato: cópia própria dos confirmados (não muda se o contato for alterado depois)
export const representantesDaConferencia = (conf: ConferenciaSignatarios): LegalRepresentative[] =>
  conf.signatarios.map((s) => ({
    nome: s.nome,
    cargo: s.cargo,
    cpfMascarado: mascararCpf(s.cpf),
    tipo: 'Signatário',
    contatoId: s.contatoId.startsWith(PREFIXO_SIGNATARIO_MANUAL) ? undefined : s.contatoId,
    email: s.email,
    telefone: s.telefone,
  }));

// A confirmação é exigida antes da etapa de assinatura, só nos contratos que receberam signatários do CRM
export const ETAPAS_DE_ASSINATURA: ContractStatus[] = ['Pendente de assinatura', 'Assinado', 'Vigente'];

export const assinaturaBloqueadaPorSignatarios = (
  contrato: Pick<Contract, 'situacao' | 'conferenciaSignatarios'>,
  destino: ContractStatus,
  conferencia: ConferenciaSignatarios | undefined = contrato.conferenciaSignatarios
): boolean =>
  ETAPAS_DE_ASSINATURA.includes(destino) &&
  !ETAPAS_DE_ASSINATURA.includes(contrato.situacao) &&
  Boolean(conferencia) &&
  conferencia!.situacao !== 'Confirmado';

// Etapas em que o Jurídico ainda edita os signatários no cadastro e em que a atualização pelo
// Comercial ainda chega ao contrato (se o Jurídico não corrigiu nem confirmou a lista)
export const ETAPAS_QUE_RECEBEM_ATUALIZACAO: ContractStatus[] = [
  'Solicitação pendente',
  'Em análise',
  'Informações pendentes',
  'Em elaboração',
  'Em análise do cliente',
];
