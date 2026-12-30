import type {
  AnexoSelecionado,
  AttachmentFile,
  CampoPadrao,
  EventoDaSolicitacao,
  FormularioDeSolicitacao,
  GroupCompany,
  PrioridadeDaDemanda,
  Solicitacao,
  TemplateDeSolicitacao,
  UserProfile,
} from '../types/estos';
import { documentoAnexado, type AutorDaMovimentacao } from './demandasJuridicas';
import { hasValidDate, hojeLocal } from './formatters';
import { formularioDoTemplate } from './templatesDeSolicitacao';

// D-138: cadastro e conversa da solicitação. O andamento vem do departamento (utils/controleDasSolicitacoes).

export interface DadosDaSolicitacao {
  assunto: string;
  respostas: Record<string, string | string[]>;
  anexosDasPerguntas: Record<string, AnexoSelecionado[]>;
  prioridade: PrioridadeDaDemanda | '';
  prazo: string;
  empresa: GroupCompany | '';
  unidade: string;
  informacoes: string;
  anexos: AnexoSelecionado[];
}

export const SOLICITACAO_EM_BRANCO: DadosDaSolicitacao = {
  assunto: '',
  respostas: {},
  anexosDasPerguntas: {},
  prioridade: '',
  prazo: '',
  empresa: '',
  unidade: '',
  informacoes: '',
  anexos: [],
};

const CATEGORIA_DO_ANEXO = 'Documento da solicitação';
const CATEGORIA_DA_CONVERSA = 'Documento da conversa';

const FALTA: Record<CampoPadrao, string> = {
  prioridade: 'Selecione a prioridade.',
  prazo: 'Informe o prazo desejado.',
  empresa: 'Selecione a empresa.',
  unidade: 'Selecione a unidade.',
};

/** Por `assunto`, campo padrão ou id da pergunta. */
export function errosDaSolicitacao(f: FormularioDeSolicitacao, d: DadosDaSolicitacao): Record<string, string> {
  const erros: Record<string, string> = {};
  if (!d.assunto.trim()) erros.assunto = 'Informe o assunto.';
  (Object.keys(FALTA) as CampoPadrao[]).forEach((k) => {
    if (f.padrao[k] === 'Obrigatório' && !d[k]) erros[k] = FALTA[k];
  });
  if (f.padrao.prazo !== 'Não pedir' && d.prazo) {
    if (!hasValidDate(d.prazo)) erros.prazo = 'Informe uma data válida.';
    else if (d.prazo < hojeLocal()) erros.prazo = 'O prazo não pode ser anterior a hoje.';
  }
  f.campos.forEach((c) => {
    const valor = c.tipo === 'Anexos' ? d.anexosDasPerguntas[c.id] ?? [] : d.respostas[c.id] ?? '';
    const vazio = typeof valor === 'string' ? !valor.trim() : valor.length === 0;
    if (vazio) {
      if (c.obrigatorio) erros[c.id] = c.tipo === 'Anexos' ? 'Anexe pelo menos um documento.' : 'Resposta obrigatória.';
    } else if (c.tipo === 'Número' && !Number.isFinite(Number(valor))) erros[c.id] = 'Informe um número.';
    else if (c.tipo === 'Data' && !hasValidDate(valor as string)) erros[c.id] = 'Informe uma data válida.';
  });
  return erros;
}

const anexarTodos = (anexos: AnexoSelecionado[], categoria: string, existentes: AttachmentFile[], autor: AutorDaMovimentacao) =>
  anexos.reduce<AttachmentFile[]>((novos, a) => [...novos, documentoAnexado(a, categoria, [...existentes, ...novos], autor)], []);

export function novaSolicitacao(
  t: TemplateDeSolicitacao,
  d: DadosDaSolicitacao,
  codigo: string,
  solicitante: UserProfile,
  autor: AutorDaMovimentacao
): Solicitacao {
  const arquivos: AttachmentFile[] = [];
  const guardar = (anexos: AnexoSelecionado[], categoria: string) => {
    const novos = anexarTodos(anexos, categoria, arquivos, autor);
    arquivos.push(...novos);
    return novos.map((a) => a.id);
  };
  const respostas: Solicitacao['respostas'] = {};
  t.campos.forEach((c) => {
    const bruta = d.respostas[c.id] ?? '';
    const valor = c.tipo === 'Anexos' ? guardar(d.anexosDasPerguntas[c.id] ?? [], c.pergunta) : typeof bruta === 'string' ? bruta.trim() : bruta;
    if (valor.length > 0) respostas[c.id] = valor;
  });
  guardar(d.anexos, CATEGORIA_DO_ANEXO);
  // Só vale o que o formulário pede, mesmo que a pessoa tenha preenchido antes de trocar de tipo
  const pedido = <K extends CampoPadrao>(k: K) => (t.padrao[k] === 'Não pedir' ? '' : d[k]);
  return {
    id: autor.novoId('sol'),
    codigo,
    solicitanteId: solicitante.id,
    solicitanteNome: solicitante.nome,
    solicitanteCargo: solicitante.cargo,
    solicitanteArea: solicitante.area,
    templateId: t.id,
    templateVersao: t.versao,
    formulario: formularioDoTemplate(t),
    assunto: d.assunto.trim(),
    respostas,
    informacoes: d.informacoes.trim(),
    prioridade: pedido('prioridade') as Solicitacao['prioridade'],
    prazo: pedido('prazo'),
    empresa: pedido('empresa') as Solicitacao['empresa'],
    unidade: pedido('unidade'),
    criadaEm: autor.data,
    arquivos,
    historico: [
      {
        id: autor.novoId('hs'),
        data: autor.data,
        usuario: autor.usuario,
        tipo: 'Cadastro',
        acao: 'Solicitação cadastrada',
        detalhe: `Para ${t.departamento} · ${t.tipo} · formulário "${t.nome}", versão ${t.versao}`,
        anexoIds: arquivos.length > 0 ? arquivos.map((a) => a.id) : undefined,
      },
    ],
  };
}

type TipoDeMensagem = Exclude<EventoDaSolicitacao['tipo'], 'Cadastro' | 'Cancelamento'>;

const ACAO_DA_MENSAGEM: Record<TipoDeMensagem, string> = {
  'Pedido de informações': 'Informações complementares solicitadas',
  'Resposta do departamento': 'Resposta do departamento',
  'Resposta do solicitante': 'Informações enviadas pelo solicitante',
  'Comentário do solicitante': 'Comentário do solicitante',
};

/** Mensagem da conversa, com os documentos dela. Nenhuma é editada nem excluída. */
export function escreverNaSolicitacao(
  s: Solicitacao,
  tipo: TipoDeMensagem,
  texto: string,
  anexos: AnexoSelecionado[],
  autor: AutorDaMovimentacao
): Solicitacao {
  const novos = anexarTodos(anexos, CATEGORIA_DA_CONVERSA, s.arquivos, autor);
  return {
    ...s,
    arquivos: [...s.arquivos, ...novos],
    historico: [
      {
        id: autor.novoId('hs'),
        data: autor.data,
        usuario: autor.usuario,
        tipo,
        acao: ACAO_DA_MENSAGEM[tipo],
        detalhe: texto.trim(),
        anexoIds: novos.length > 0 ? novos.map((a) => a.id) : undefined,
      },
      ...s.historico,
    ],
  };
}

export const mensagensDaSolicitacao = (s: Solicitacao): EventoDaSolicitacao[] => s.historico.filter((e) => e.tipo in ACAO_DA_MENSAGEM);

/** D-139: cancelamento da solicitação que ainda não tem registro em uma tela de controle. */
export const cancelarSemControle = (s: Solicitacao, motivo: string, autor: AutorDaMovimentacao): Solicitacao => ({
  ...s,
  historico: [
    {
      id: autor.novoId('hs'),
      data: autor.data,
      usuario: autor.usuario,
      tipo: 'Cancelamento',
      acao: 'Situação: Pendente → Cancelada',
      detalhe: motivoDoSolicitante(motivo),
    },
    ...s.historico,
  ],
});

export const canceladaSemControle = (s: Solicitacao): boolean => s.historico.some((e) => e.tipo === 'Cancelamento');

/** Igual na solicitação e no registro do departamento: diz de quem partiu o cancelamento. */
export const motivoDoSolicitante = (motivo: string): string => `Cancelada pelo solicitante. Motivo: ${motivo.trim()}`;

/** Pedido do departamento que o solicitante ainda não respondeu. O comentário não conta como resposta. */
export const pedidoSemResposta = (s: Solicitacao): EventoDaSolicitacao | undefined => {
  const ultimo = s.historico.find((e) => e.tipo === 'Pedido de informações' || e.tipo === 'Resposta do solicitante');
  return ultimo?.tipo === 'Pedido de informações' ? ultimo : undefined;
};

export const arquivosDoEvento = (arquivos: AttachmentFile[], e: Pick<EventoDaSolicitacao, 'anexoIds'>): AttachmentFile[] =>
  e.anexoIds ? arquivos.filter((a) => e.anexoIds!.includes(a.id)) : [];
