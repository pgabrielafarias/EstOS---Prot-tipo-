import type {
  CampoDoTemplate,
  CampoPadrao,
  ExigenciaDoCampo,
  FormularioDeSolicitacao,
  ObligationDepartment,
  TemplateDeSolicitacao,
  TipoDeCampo,
  UserProfile,
} from '../types/estos';
import { gerenciaDepartamento } from './atribuicaoDeAtividades';
import type { AutorDaMovimentacao } from './demandasJuridicas';
import { DEPARTAMENTOS_DO_ESTOS } from './pendenciasDoContrato';

// D-138: formulários das solicitações, configurados por departamento. Cada mudança no formulário é uma versão nova.

export const TIPOS_DE_CAMPO: TipoDeCampo[] = [
  'Texto curto',
  'Texto longo',
  'Número',
  'Data',
  'Seleção única',
  'Seleção múltipla',
  'Lista suspensa',
  'Anexos',
  'Informação complementar',
];

export const temOpcoes = (tipo: TipoDeCampo): boolean =>
  tipo === 'Seleção única' || tipo === 'Seleção múltipla' || tipo === 'Lista suspensa';

export const EXIGENCIAS: ExigenciaDoCampo[] = ['Não pedir', 'Opcional', 'Obrigatório'];

export const CAMPOS_PADRAO: Array<{ id: CampoPadrao; rotulo: string }> = [
  { id: 'prioridade', rotulo: 'Prioridade' },
  { id: 'prazo', rotulo: 'Prazo desejado' },
  { id: 'empresa', rotulo: 'Empresa' },
  { id: 'unidade', rotulo: 'Unidade operacional' },
];

/** O administrador configura todos; o gestor, só os do próprio departamento (a mesma regra da D-134). */
export const departamentosConfiguraveis = (p: UserProfile): ObligationDepartment[] =>
  DEPARTAMENTOS_DO_ESTOS.filter((d) => gerenciaDepartamento(p, d));

export type DadosDoTemplate = FormularioDeSolicitacao & Pick<TemplateDeSolicitacao, 'ativo'>;

export const novoCampo = (id: string): CampoDoTemplate => ({
  id,
  pergunta: '',
  orientacao: '',
  tipo: 'Texto curto',
  obrigatorio: false,
  opcoes: [],
});

export const formularioDoTemplate = (t: FormularioDeSolicitacao): FormularioDeSolicitacao => ({
  nome: t.nome,
  descricao: t.descricao,
  departamento: t.departamento,
  tipo: t.tipo,
  campos: t.campos,
  padrao: t.padrao,
});

/** Como o template é gravado: sem espaços sobrando nem opções vazias ou repetidas. */
export const limparTemplate = (d: DadosDoTemplate): DadosDoTemplate => ({
  ...d,
  nome: d.nome.trim(),
  descricao: d.descricao.trim(),
  tipo: d.tipo.trim(),
  campos: d.campos.map((c) => ({
    ...c,
    pergunta: c.pergunta.trim(),
    orientacao: c.orientacao.trim(),
    opcoes: temOpcoes(c.tipo) ? [...new Set(c.opcoes.map((o) => o.trim()).filter(Boolean))] : [],
  })),
});

/** Por campo do cadastro; nas perguntas, `pergunta:<id>` e `opcoes:<id>`. */
export function errosDoTemplate(dados: DadosDoTemplate): Record<string, string> {
  const d = limparTemplate(dados);
  const erros: Record<string, string> = {};
  if (!d.nome) erros.nome = 'Informe o nome do template.';
  if (!d.tipo) erros.tipo = 'Informe o tipo de solicitação.';
  d.campos.forEach((c) => {
    if (!c.pergunta) erros[`pergunta:${c.id}`] = 'Escreva a pergunta.';
    if (temOpcoes(c.tipo) && c.opcoes.length < 2) erros[`opcoes:${c.id}`] = 'Informe pelo menos duas opções diferentes.';
  });
  return erros;
}

type Autor = Pick<AutorDaMovimentacao, 'usuario' | 'data'>;

export const criarTemplate = (dados: DadosDoTemplate, id: string, autor: Autor): TemplateDeSolicitacao => ({
  ...limparTemplate(dados),
  id,
  versao: 1,
  atualizadoEm: autor.data,
  atualizadoPor: autor.usuario,
});

/** Só a mudança no formulário gera versão; ativar ou desativar, não. Devolve o mesmo template quando nada mudou. */
export function editarTemplate(t: TemplateDeSolicitacao, dados: DadosDoTemplate, autor: Autor): TemplateDeSolicitacao {
  const novo = limparTemplate(dados);
  const mudou = JSON.stringify(formularioDoTemplate(t)) !== JSON.stringify(formularioDoTemplate(novo));
  if (!mudou && t.ativo === novo.ativo) return t;
  return { ...t, ...novo, versao: mudou ? t.versao + 1 : t.versao, atualizadoEm: autor.data, atualizadoPor: autor.usuario };
}

/** Templates que o solicitante encontra ao escolher o departamento. */
export const templatesDisponiveis = (templates: TemplateDeSolicitacao[], departamento: string): TemplateDeSolicitacao[] =>
  templates.filter((t) => t.ativo && t.departamento === departamento).sort((a, b) => a.tipo.localeCompare(b.tipo) || a.nome.localeCompare(b.nome));
