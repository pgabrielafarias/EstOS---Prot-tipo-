import React from 'react';
import {
  Building2,
  ClipboardCheck,
  FileSignature,
  FileSpreadsheet,
  LayoutDashboard,
  RotateCcw,
  Truck,
  Users,
} from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { NavSection } from '../../types/estos';
import { daysUntil, hasValidDate } from '../../utils/formatters';

export const Sidebar: React.FC = () => {
  const {
    nav,
    navigateTo,
    currentUser,
    users,
    setCurrentUser,
    resetDemoData,
    contracts,
    obligations,
    controlledDocs,
    adjustments,
  } = useEstOS();

  // Real pending control counter for Jurídico badge
  const juridicoPendingCount =
    obligations.filter((o) => o.departamento === 'Jurídico' && o.situacao !== 'Concluída').length +
    adjustments.filter((a) => a.situacao === 'Pendente de análise').length +
    controlledDocs.filter(
      (d) => d.situacao === 'Próximo do vencimento' || d.situacao === 'Vencido' || d.situacao === 'Pendente de atualização'
    ).length +
    contracts.filter(
      (c) =>
        c.situacao !== 'Encerrado' &&
        c.situacao !== 'Solicitação pendente' &&
        c.situacao !== 'Em análise' &&
        (c.situacao === 'Em encerramento' ||
          (hasValidDate(c.dataTermino) && daysUntil(c.dataTermino) <= 90))
    ).length;

  const crmItems: Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'crm-clientes', label: 'Clientes', icon: Users },
    { id: 'crm-fornecedores', label: 'Fornecedores', icon: Truck },
    { id: 'crm-propostas', label: 'Propostas', icon: FileSpreadsheet },
  ];

  const legalItems: Array<{
    id: NavSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'juridico-visao-geral', label: 'Visão Geral', icon: LayoutDashboard },
    { id: 'juridico-contratos', label: 'Gestão de Contratos', icon: FileSignature },
    { id: 'juridico-controle', label: 'Controle', icon: ClipboardCheck, badge: juridicoPendingCount },
  ];

  const renderNavBtn = (item: {
    id: NavSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }) => {
    const Icon = item.icon;
    const isActive = nav.section === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => navigateTo(item.id)}
        className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
          isActive
            ? 'bg-[#255296] text-white shadow-xs'
            : 'text-slate-200 hover:bg-[#1C4583] hover:text-white'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Icon className="w-4 h-4 shrink-0 opacity-90" />
          <span className="truncate">{item.label}</span>
        </span>
        {typeof item.badge === 'number' && item.badge > 0 && (
          <span className="text-[11px] font-semibold bg-red-500 text-white px-1.5 py-0.5 rounded tabular-nums shrink-0">
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <aside className="w-64 shrink-0 bg-[#14366B] text-white flex flex-col h-screen sticky top-0 border-r border-[#0E2750] select-none">
      {/* Brand header */}
      <div className="px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true" className="shrink-0">
            <circle cx="18" cy="18" r="15" stroke="white" strokeWidth="1.8" strokeOpacity="0.9" />
            <ellipse cx="18" cy="18" rx="16" ry="6.5" transform="rotate(-24 18 18)" stroke="white" strokeWidth="1.4" strokeOpacity="0.6" />
            <path d="M18 9L24.5 12.2V18.2C24.5 22.3 21.7 25.8 18 27C14.3 25.8 11.5 22.3 11.5 18.2V12.2L18 9Z" fill="#255296" stroke="white" strokeWidth="1.5" />
            <circle cx="18" cy="17.5" r="2.3" fill="white" />
          </svg>
          <div>
            <div className="font-display font-bold text-lg tracking-tight leading-none">ESTOS</div>
            <div className="text-[11px] text-blue-200/85 mt-1">EBCO · Techscan · Seabox</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div>
          <div className="px-3 mb-2 flex items-center gap-2 text-[11px] font-semibold tracking-wider text-blue-200/75 uppercase">
            <Building2 className="w-3.5 h-3.5" />
            <span>CRM</span>
          </div>
          <div className="space-y-1">{crmItems.map(renderNavBtn)}</div>
        </div>

        <div>
          <div className="px-3 mb-2 flex items-center gap-2 text-[11px] font-semibold tracking-wider text-blue-200/75 uppercase">
            <FileSignature className="w-3.5 h-3.5" />
            <span>Contratos — Jurídico</span>
          </div>
          <div className="space-y-1">{legalItems.map(renderNavBtn)}</div>
        </div>
      </nav>

      {/* Simulated User & Reset footer */}
      <div className="p-4 border-t border-white/10 bg-[#102C59] space-y-2.5">
        <div>
          <div className="text-xs font-semibold text-white truncate">{currentUser.nome}</div>
          <div className="text-[11px] text-blue-200/80 truncate">
            {currentUser.cargo} · {currentUser.area}
          </div>
        </div>

        <label className="block">
          <span className="sr-only">Perfil em demonstração</span>
          <select
            value={currentUser.id}
            onChange={(e) => setCurrentUser(e.target.value)}
            className="w-full text-xs bg-[#19407D] border border-white/15 text-white rounded px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-300"
          >
            {users.map((u) => (
              <option key={u.id} value={u.id} className="text-slate-900 bg-white">
                {u.nome} ({u.area})
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-[10px] text-blue-200/70 leading-tight">
            Protótipo local · Dados fictícios
          </span>
          <button
            type="button"
            onClick={resetDemoData}
            title="Restaurar dados iniciais de demonstração"
            className="inline-flex items-center gap-1 text-[11px] text-blue-200 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Resetar</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
