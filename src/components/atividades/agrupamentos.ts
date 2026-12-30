import {
  BriefcaseBusiness,
  FileCheck2,
  FilePlus2,
  FileSignature,
  FileSpreadsheet,
  MessageSquareReply,
  PowerOff,
  Send,
  Target,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import type { ObligationDepartment, UserProfile } from '../../types/estos';
import { Atividade, ProcessoDaAtividade } from '../../utils/minhasAtividades';

// D-137: agrupamentos de Minhas Atividades. Cada um reúne as atividades de um processo, seja obrigação, pendência ou análise.
// A apresentação é uma só para todos; o que muda por departamento é em que agrupamento cada processo entra (DO_DEPARTAMENTO).
// Um processo novo precisa de uma linha em GERAL, e o TypeScript acusa a que faltar.

export interface Agrupamento {
  id: string;
  titulo: string;
  descricao: string;
  icone: LucideIcon;
}

/** Na ordem em que aparecem. */
const AGRUPAMENTOS = [
  { id: 'contratos', titulo: 'Contratos', descricao: 'Elaboração, obrigações, pendências e renovações', icone: FileSignature },
  { id: 'reajustes', titulo: 'Reajustes', descricao: 'A iniciar, em negociação e a formalizar', icone: TrendingUp },
  { id: 'aditivos', titulo: 'Termos aditivos', descricao: 'Tramitação e pendências dos aditivos', icone: FilePlus2 },
  { id: 'encerramentos', titulo: 'Encerramentos', descricao: 'Planejamento, obrigações e checklist', icone: PowerOff },
  { id: 'demandas', titulo: 'Demandas jurídicas', descricao: 'Solicitações e validações de minuta', icone: BriefcaseBusiness },
  { id: 'documentos', titulo: 'Documentos controlados', descricao: 'Vencidos, a vencer ou a atualizar', icone: FileCheck2 },
  { id: 'oportunidades', titulo: 'Oportunidades', descricao: 'Negócios em prospecção com clientes', icone: Target },
  { id: 'propostas', titulo: 'Propostas', descricao: 'Da elaboração à resposta do cliente', icone: FileSpreadsheet },
  { id: 'solicitacoes', titulo: 'Solicitações', descricao: 'Informações pedidas sobre o que você solicitou', icone: Send },
  { id: 'pendencias-comerciais', titulo: 'Pendências comerciais', descricao: 'Informações pedidas sobre os contratos', icone: MessageSquareReply },
] as const satisfies readonly Agrupamento[];

type AgrupamentoId = (typeof AGRUPAMENTOS)[number]['id'];

const GERAL: Record<ProcessoDaAtividade, AgrupamentoId> = {
  contratos: 'contratos',
  pendencias: 'contratos',
  reajustes: 'reajustes',
  renovacoes: 'contratos', // D-142: a decisão de continuidade é do contrato; sem cartão próprio, a grade fica nos seis
  aditivos: 'aditivos',
  encerramentos: 'encerramentos',
  demandas: 'demandas',
  documentos: 'documentos',
  oportunidades: 'oportunidades',
  propostas: 'propostas',
  solicitacoes: 'solicitacoes',
};

/** Só o que o departamento agrupa de outro jeito. */
const DO_DEPARTAMENTO: Partial<Record<ObligationDepartment, Partial<Record<ProcessoDaAtividade, AgrupamentoId>>>> = {
  Comercial: { pendencias: 'pendencias-comerciais' },
};

export const agrupamentoDaAtividade = (a: Pick<Atividade, 'processo' | 'departamento'>): Agrupamento => {
  const id = DO_DEPARTAMENTO[a.departamento]?.[a.processo] ?? GERAL[a.processo];
  return AGRUPAMENTOS.find((x) => x.id === id)!;
};

/** Os que o departamento vê sempre, mesmo sem atividade: a grade de três por dois. */
const FIXOS: Partial<Record<UserProfile['area'], AgrupamentoId[]>> = {
  Jurídico: ['contratos', 'reajustes', 'aditivos', 'encerramentos', 'demandas', 'documentos'],
};

export type AgrupamentoComAtividades = Agrupamento & { atividades: Atividade[] };

/** Os fixos do departamento e, depois deles, os demais que têm atividade: nenhuma atividade fica fora da tela. */
export const agrupar = (atividades: Atividade[], area: UserProfile['area']): AgrupamentoComAtividades[] => {
  const fixos = FIXOS[area] ?? [];
  const todos = AGRUPAMENTOS.map((g) => ({ ...g, atividades: atividades.filter((a) => agrupamentoDaAtividade(a).id === g.id) }));
  return [
    ...todos.filter((g) => fixos.includes(g.id)),
    ...todos.filter((g) => !fixos.includes(g.id) && g.atividades.length > 0),
  ];
};
