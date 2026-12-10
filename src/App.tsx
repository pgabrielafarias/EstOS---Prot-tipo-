import React from 'react';
import { EstOSProvider, useEstOS } from './context/EstOSContext';
import { Sidebar } from './components/layout/Sidebar';
import { ToastContainer } from './components/ui/ToastContainer';
import { ClientsListView } from './components/crm/ClientsListView';
import { ClientDetailView } from './components/crm/ClientDetailView';
import { SuppliersListView } from './components/crm/SuppliersListView';
import { SupplierDetailView } from './components/crm/SupplierDetailView';
import { ProposalsListView } from './components/crm/ProposalsListView';
import { ProposalDetailView } from './components/crm/ProposalDetailView';
import { LegalOverviewView } from './components/legal/LegalOverviewView';
import { ContractsListView } from './components/legal/ContractsListView';
import { ContractDetailView } from './components/legal/ContractDetailView';
import { ControlView } from './components/legal/ControlView';

const WorkspaceContent: React.FC = () => {
  const { nav } = useEstOS();

  const renderPage = () => {
    if (nav.section === 'crm-clientes') {
      return nav.selectedClientId ? (
        <ClientDetailView clientId={nav.selectedClientId} />
      ) : (
        <ClientsListView />
      );
    }

    if (nav.section === 'crm-fornecedores') {
      return nav.selectedSupplierId ? (
        <SupplierDetailView supplierId={nav.selectedSupplierId} />
      ) : (
        <SuppliersListView />
      );
    }

    if (nav.section === 'crm-propostas') {
      return nav.selectedProposalId ? (
        <ProposalDetailView proposalId={nav.selectedProposalId} />
      ) : (
        <ProposalsListView />
      );
    }

    if (nav.section === 'juridico-visao-geral') {
      return <LegalOverviewView />;
    }

    if (nav.section === 'juridico-contratos') {
      return nav.selectedContractId ? (
        <ContractDetailView contractId={nav.selectedContractId} />
      ) : (
        <ContractsListView />
      );
    }

    if (nav.section === 'juridico-controle') {
      return <ControlView />;
    }

    return <LegalOverviewView />;
  };

  return (
    <div className="min-h-screen flex bg-[#F4F6F9] text-slate-900">
      <Sidebar />
      <main className="flex-1 min-w-0 px-6 lg:px-8 py-6 max-w-[1440px]">
        {renderPage()}
      </main>
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <EstOSProvider>
      <WorkspaceContent />
    </EstOSProvider>
  );
}
