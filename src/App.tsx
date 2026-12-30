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
import { MinhasAtividadesView } from './components/atividades/MinhasAtividadesView';
import { SolicitacoesView } from './components/solicitacoes/SolicitacoesView';
import { LegalOverviewView } from './components/legal/LegalOverviewView';
import { ContractsListView } from './components/legal/ContractsListView';
import { ContractDetailView } from './components/legal/ContractDetailView';
import { ControlView } from './components/legal/ControlView';
import { ProcessosView } from './components/legal/ProcessosView';
import { DemandaDetailView } from './components/legal/DemandaDetailView';
import { DemandasJuridicasView } from './components/legal/DemandasJuridicasView';
import { PlanejamentoDeEncerramentoView } from './components/legal/PlanejamentoDeEncerramentoView';
import { EncaminhamentoAosDepartamentosModal } from './components/legal/EncaminhamentoAosDepartamentosModal';
import { AcessoRestrito } from './components/ui/AcessoRestrito';
import { Botao } from './components/ui/Botao';
import { TODOS_OS_ITENS } from './components/layout/navegacao';

const WorkspaceContent: React.FC = () => {
  const { nav, navigateTo, podeOperarSuprimentos, soMinhasAtividades, currentUser } = useEstOS();

  // D-132: o Planejamento de Encerramento é uma página do contrato, na mesma tela em que ele é gerido
  const paginaDoContrato = (contractId: string) =>
    nav.planejamentoAberto ? (
      <PlanejamentoDeEncerramentoView key={contractId} contractId={contractId} />
    ) : (
      <ContractDetailView contractId={contractId} />
    );

  const renderPage = () => {
    // D-138: de todos os departamentos, com ou sem módulo próprio
    if (nav.section === 'solicitacoes') {
      return <SolicitacoesView key={currentUser.id} />;
    }

    // D-133: fora Solicitações, o departamento sem módulo próprio usa só esta tela
    if (nav.section === 'minhas-atividades' || soMinhasAtividades) {
      return <MinhasAtividadesView key={currentUser.id} />;
    }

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

    // D-123: Suprimentos opera na própria tela; as do Jurídico continuam só dele (Demandas Jurídicas tem aviso próprio)
    if (podeOperarSuprimentos && nav.section.startsWith('juridico-') && nav.section !== 'juridico-demandas') {
      return (
        <AcessoRestrito
          tela={TODOS_OS_ITENS.find((i) => i.id === nav.section)?.label ?? 'Jurídico'}
          area="Jurídico"
          descricao="Os contratos de Suprimentos ficam em Contratos de Fornecedores."
          acao={<Botao onClick={() => navigateTo('suprimentos-contratos')}>Ir para Contratos de Fornecedores</Botao>}
        />
      );
    }

    if (nav.section === 'suprimentos-contratos') {
      if (!podeOperarSuprimentos) {
        return (
          <AcessoRestrito
            tela="Contratos de Fornecedores"
            area="Suprimentos"
            descricao="Os contratos de fornecedores geridos por Suprimentos são cadastrados e acompanhados só por esse departamento."
          />
        );
      }
      // D-124: a demanda de uma rodada, aberta pelas análises do contrato, só para consulta
      if (nav.selectedDemandaId) return <DemandaDetailView key={nav.selectedDemandaId} demandaId={nav.selectedDemandaId} />;
      return nav.selectedContractId ? paginaDoContrato(nav.selectedContractId) : <ContractsListView modo="suprimentos" />;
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
        paginaDoContrato(nav.selectedContractId)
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
      <EncaminhamentoAosDepartamentosModal />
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
