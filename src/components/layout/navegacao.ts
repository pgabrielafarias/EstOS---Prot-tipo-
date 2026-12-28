import {
  Archive,
  BriefcaseBusiness,
  ClipboardCheck,
  ClipboardList,
  FileSignature,
  FileSpreadsheet,
  FileStack,
  FolderOpen,
  Gavel,
  Handshake,
  Inbox,
  LayoutDashboard,
  Scale,
  Truck,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { NavSection } from '../../types/estos';

// Itens do menu lateral, agrupados por departamento (menu.ts do estOS-base). O mesmo
// ícone abre o cabeçalho da tela (ladrilho de 40px), por isso a lista mora num lugar só.
// `naBarra`: o item tem atalho na barra do pé do celular; os outros ficam no "Menu".
//
// Um departamento tem itens diretos (1º nível abaixo dele) e, se precisar, subgrupos que
// abrem e fecham, com os próprios itens (Jurídico › Contratos › Pendentes).
export interface ItemDoMenu {
  id: NavSection;
  label: string;
  icone: LucideIcon;
  naBarra?: boolean;
}

export interface SubgrupoDoMenu {
  id: string;
  label: string;
  icone: LucideIcon;
  itens: ItemDoMenu[];
}

export interface GrupoDoMenu {
  id: string;
  label: string;
  icone: LucideIcon;
  itens: ItemDoMenu[];
  subgrupos?: SubgrupoDoMenu[];
}

export const GRUPOS_DO_MENU: GrupoDoMenu[] = [
  {
    id: 'crm',
    label: 'CRM',
    icone: Handshake,
    itens: [
      { id: 'crm-clientes', label: 'Clientes', icone: Users },
      { id: 'crm-fornecedores', label: 'Fornecedores', icone: Truck },
      { id: 'crm-propostas', label: 'Propostas', icone: FileSpreadsheet, naBarra: true },
      { id: 'crm-atividades', label: 'Atividades', icone: ClipboardList },
    ],
  },
  {
    id: 'juridico',
    label: 'Jurídico',
    icone: Scale,
    itens: [
      { id: 'juridico-visao-geral', label: 'Visão Geral', icone: LayoutDashboard, naBarra: true },
      { id: 'juridico-demandas', label: 'Demandas Jurídicas', icone: BriefcaseBusiness },
    ],
    subgrupos: [
      {
        id: 'juridico-grupo-contratos',
        label: 'Contratos',
        icone: FileStack,
        itens: [
          { id: 'juridico-pendentes', label: 'Pendentes', icone: Inbox },
          { id: 'juridico-contratos', label: 'Gestão de Contratos', icone: FileSignature, naBarra: true },
          { id: 'juridico-controle', label: 'Controle', icone: ClipboardCheck, naBarra: true },
        ],
      },
      {
        id: 'juridico-grupo-processos',
        label: 'Processos',
        icone: Gavel,
        itens: [
          { id: 'juridico-processos-ativos', label: 'Ativos', icone: FolderOpen },
          { id: 'juridico-processos-encerrados', label: 'Encerrados', icone: Archive },
        ],
      },
    ],
  },
];

/** Todos os itens do departamento, os diretos e os dos subgrupos. */
export const itensDoGrupo = (g: GrupoDoMenu): ItemDoMenu[] => [
  ...g.itens,
  ...(g.subgrupos ?? []).flatMap((s) => s.itens),
];

export const TODOS_OS_ITENS: ItemDoMenu[] = GRUPOS_DO_MENU.flatMap(itensDoGrupo);

export const iconeDaSecao = (secao: NavSection): LucideIcon =>
  TODOS_OS_ITENS.find((i) => i.id === secao)?.icone ?? LayoutDashboard;
