import React from 'react';
import { EstOSProvider, useEstOS } from './context/EstOSContext';
import { Sidebar } from './components/layout/Sidebar';
import { MolduraProvider } from './components/layout/MolduraContext';
import { ToastContainer } from './components/ui/ToastContainer';
import { ClientsListView } from './components/crm/ClientsListView';
import { ClientDetailView } from './components/crm/ClientDetailView';
import { SuppliersListView } from './components/crm/SuppliersListView';
import { SupplierDetailView } from './components/crm/SupplierDetailView';
import { ProposalsListView } from './components/crm/ProposalsListView';
import { ProposalDetailView } from './components/crm/ProposalDetailView';
import { AtividadesView } from './components/crm/AtividadesView';
import { LegalOverviewView } from './components/legal/LegalOverviewView';
import { ContractsListView } from './components/legal/ContractsListView';
import { ContractDetailView } from './components/legal/ContractDetailView';
import { ControlView } from './components/legal/ControlView';
import { ProcessosView } from './components/legal/ProcessosView';
import { DemandasJuridicasView } from './components/legal/DemandasJuridicasView';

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

    if (nav.section === 'crm-atividades') {
      return <AtividadesView />;
    }

    if (nav.section === 'juridico-visao-geral') {
      return <LegalOverviewView />;
    }

    if (nav.section === 'juridico-demandas') {
      return <DemandasJuridicasView />;
    }

    // Pendentes e Gestão de Contratos usam a mesma lista e o mesmo detalhe do contrato;
    // muda só o recorte (solicitações recebidas do Comercial × contratos).
    if (nav.section === 'juridico-pendentes' || nav.section === 'juridico-contratos') {
      return nav.selectedContractId ? (
        <ContractDetailView contractId={nav.selectedContractId} />
      ) : (
        <ContractsListView modo={nav.section === 'juridico-pendentes' ? 'pendentes' : 'gestao'} />
      );
    }

    if (nav.section === 'juridico-controle') {
      return <ControlView />;
    }

    if (nav.section === 'juridico-processos-ativos') {
      return <ProcessosView area="ativos" />;
    }

    if (nav.section === 'juridico-processos-encerrados') {
      return <ProcessosView area="encerrados" />;
    }

    return <LegalOverviewView />;
  };

  return (
    // A moldura do estOS-base: o menu à esquerda e, à direita, a coluna da página, sem
    // largura máxima, com o fundo da casa (`fundo-61`) e o conteúdo a 24px das bordas.
    <div className="flex min-h-svh flex-col bg-background text-foreground md:flex-row">
      <Sidebar />
      <div className="fundo-61 relative flex min-w-0 flex-1 flex-col">
        {/* Sem `py`: o cabeçalho de cada tela gruda no topo e traz o próprio espaçamento. */}
        <main className="w-full flex-1 px-6 pb-[calc(3rem+var(--altura-da-barra-do-celular))]">
          {renderPage()}
        </main>
      </div>
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <EstOSProvider>
      <MolduraProvider>
        <WorkspaceContent />
      </MolduraProvider>
    </EstOSProvider>
  );
}
