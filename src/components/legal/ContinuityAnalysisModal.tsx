import React, { useState } from 'react';
import { ArrowRight, FileDiff, FilePlus2, PowerOff, SearchCheck } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { AddendumDocumentType, ContractAddendum } from '../../types/estos';
import { formatCurrency, formatDateBR, getContractDisplayCode } from '../../utils/formatters';
import { naturezaDoCliente } from '../../utils/situacoesDoContrato';
import { Modal } from '../ui/Modal';
import { CampoNumerico } from '../ui/CampoNumerico';

interface ContinuityAnalysisModalProps {
  open: boolean;
  onClose: () => void;
  contractId: string | null;
  onChooseNewContract: (originContractId: string) => void;
  onChooseOpenClosure: (contractId: string) => void;
}

export const ContinuityAnalysisModal: React.FC<ContinuityAnalysisModalProps> = ({
  open,
  onClose,
  contractId,
  onChooseNewContract,
  onChooseOpenClosure,
}) => {
  const { contracts, clients, createAddendum, startClosureProcess, startContinuityAnalysis } = useEstOS();
  const [selectedPath, setSelectedPath] = useState<'none' | 'aditivo' | 'encerramento'>('none');

  // Addendum state
  const [identificacao, setIdentificacao] = useState('1º Termo Aditivo');
  const [finalidade, setFinalidade] =
    useState<ContractAddendum['finalidade']>('Renovação de prazo');
  const [objeto, setObjeto] = useState('');
  const [novaDataTermino, setNovaDataTermino] = useState('2028-01-05');
  const [novoValor, setNovoValor] = useState<number | null>(null);
  const [documentoVinculado, setDocumentoVinculado] = useState('');
  // Fornecedor: o Jurídico escolhe o documento da negociação (aditivo ou ofício)
  const [tipoFornecedor, setTipoFornecedor] = useState<AddendumDocumentType>('Aditivo');

  // Closure state
  const [motivoEncerramento, setMotivoEncerramento] = useState(
    'Decisão de não renovação ao término do ciclo contratual.'
  );

  const contract = contractId ? contracts.find((c) => c.id === contractId) : null;
  if (!contract) return null;

  const codigo = getContractDisplayCode(contract);
  const cliente = contract.clienteId ? clients.find((c) => c.id === contract.clienteId) : null;
  const natureza = naturezaDoCliente(cliente);
  // Cliente privado → proposta; cliente público → ofício (classificação do cadastro do cliente)
  const tipoDocumento: AddendumDocumentType =
    contract.tipoParte === 'Cliente' ? (natureza === 'Pública' ? 'Ofício' : 'Proposta') : tipoFornecedor;
  const sequenciaAditivo = String(contract.aditivos.length + 1).padStart(2, '0');
  const documentoNegociacao = `${codigo}_TA_${sequenciaAditivo}_${tipoDocumento === 'Ofício' ? 'Oficio' : tipoDocumento}.pdf`;
  const podeIniciarAnalise = contract.situacao === 'Vigente';

  const handleCreateAddendum = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identificacao.trim() || !objeto.trim()) return;
    createAddendum(contract.id, {
      identificacao: identificacao.trim(),
      finalidade,
      objeto: objeto.trim(),
      novaDataTermino: finalidade === 'Renovação de prazo' ? novaDataTermino : undefined,
      novoValor: novoValor || undefined,
      documentoVinculado:
        documentoVinculado.trim() || `${codigo}_${identificacao.replace(/\s+/g, '_')}.pdf`,
      tipoDocumento,
      documentoNegociacao,
    });
    setSelectedPath('none');
    onClose();
  };

  const handleStartClosure = (e: React.FormEvent) => {
    e.preventDefault();
    startClosureProcess(contract.id, motivoEncerramento.trim());
    setSelectedPath('none');
    onClose();
    onChooseOpenClosure(contract.id);
  };

  const resetAndClose = () => {
    setSelectedPath('none');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title={`Análise de Continuidade — ${contract.numero}`}
      subtitle={`${contract.titulo} · Vencimento: ${formatDateBR(contract.dataTermino)} · Valor: ${formatCurrency(contract.valorTotal)}`}
      size="xl"
      footer={
        <button
          type="button"
          onClick={resetAndClose}
          className="px-4 py-2 text-sm font-medium text-foreground bg-card border border-input rounded-xl"
        >
          Fechar
        </button>
      }
    >
      <div className="space-y-5">
        <p className="text-sm text-muted-foreground">
          Selecione uma das três alternativas formais de continuidade para este contrato. O vencimento da data não encerra o contrato automaticamente.
        </p>

        {podeIniciarAnalise && (
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-primary/5 border border-primary/20 rounded-xl">
            <p className="text-xs text-foreground">
              Situação atual: <strong>{contract.situacao}</strong>. Registre o início da análise para que o contrato
              apareça como <strong>Análise de continuidade</strong> na Gestão de Contratos.
            </p>
            <button
              type="button"
              onClick={() => startContinuityAnalysis(contract.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-primary-foreground bg-primary rounded-xl hover:bg-primary/90 shrink-0"
            >
              <SearchCheck className="w-3.5 h-3.5" />
              <span>Iniciar análise de continuidade</span>
            </button>
          </div>
        )}

        {/* Three Alternatives */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <button
            type="button"
            onClick={() => {
              resetAndClose();
              onChooseNewContract(contract.id);
            }}
            className="text-left p-4 bg-card border border-border rounded-xl hover:border-primary hover:bg-primary/5 transition-colors flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                <FilePlus2 className="w-4 h-4 text-primary" />
                <span>1. Novo Contrato</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                Inicia um novo contrato com identificação e tramitação próprias (a partir de Solicitação pendente, em Pendentes), mantendo referência e histórico do contrato anterior, que passa a Solicitar encerramento.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
              <span>Iniciar novo contrato</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setObjeto(`Formalização de termo aditivo vinculado ao contrato ${codigo}`);
              setDocumentoVinculado(`${codigo}_TA_${sequenciaAditivo}.pdf`);
              setSelectedPath('aditivo');
            }}
            className={`text-left p-4 border rounded-xl transition-colors flex flex-col justify-between gap-3 ${
              selectedPath === 'aditivo'
                ? 'border-primary bg-primary/5'
                : 'bg-card border-border hover:border-primary hover:bg-primary/5'
            }`}
          >
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                <FileDiff className="w-4 h-4 text-primary" />
                <span>2. Termo Aditivo</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                Abre a negociação e a tramitação de um aditivo vinculado a este contrato, que permanece na Gestão de Contratos e só é atualizado na assinatura.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
              <span>Selecionar Termo Aditivo</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (contract.processoEncerramento) {
                resetAndClose();
                onChooseOpenClosure(contract.id);
              } else {
                setSelectedPath('encerramento');
              }
            }}
            className={`text-left p-4 border rounded-xl transition-colors flex flex-col justify-between gap-3 ${
              selectedPath === 'encerramento'
                ? 'border-atencao bg-atencao-suave/60'
                : 'bg-card border-border hover:border-atencao hover:bg-atencao-suave/30'
            }`}
          >
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-atencao-forte">
                <PowerOff className="w-4 h-4 text-atencao-forte" />
                <span>3. Encerramento</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                Inicia o processo formal de encerramento com checklist parametrizável. O contrato não é encerrado imediatamente.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-atencao-forte">
              <span>{contract.processoEncerramento ? 'Abrir checklist ativo' : 'Iniciar encerramento'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>

        {/* Sub-form: Termo Aditivo */}
        {selectedPath === 'aditivo' && (
          <form
            onSubmit={handleCreateAddendum}
            className="p-4 bg-muted/50 border border-border rounded-xl space-y-3.5"
          >
            <h3 className="text-sm font-semibold text-foreground">
              Iniciar negociação de Termo Aditivo (Contrato de origem: {codigo})
            </h3>
            <p className="text-xs text-muted-foreground">
              A tramitação começa em <strong>Termo aditivo pendente</strong>, em Contratos Pendentes, onde a demanda é
              assumida; segue Em análise, Em elaboração e Em análise do cliente (na aba Continuidade e aditivos),
              Pendente de assinatura (com a Gestão de Contratos) e Assinado, sempre no próprio contrato. Prazo e valor só
              são alterados no contrato quando a assinatura for confirmada.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-foreground">Identificação do aditivo *</span>
                <input
                  type="text"
                  value={identificacao}
                  onChange={(e) => setIdentificacao(e.target.value)}
                  placeholder="Ex.: 1º Termo Aditivo"
                  className="mt-1 w-full px-3 py-1.5 text-sm bg-card border border-input rounded-lg"
                  required
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-foreground">Finalidade do aditivo *</span>
                <select
                  value={finalidade}
                  onChange={(e) => setFinalidade(e.target.value as ContractAddendum['finalidade'])}
                  className="mt-1 w-full px-3 py-1.5 text-sm bg-card border border-input rounded-lg"
                >
                  <option value="Renovação de prazo">Renovação de prazo</option>
                  <option value="Reajuste / Reequilíbrio">Reajuste / Reequilíbrio</option>
                  <option value="Alteração de escopo">Alteração de escopo</option>
                  <option value="Alteração societária">Alteração societária</option>
                  <option value="Outros">Outros</option>
                </select>
              </label>
              {contract.tipoParte === 'Cliente' ? (
                <div className="block">
                  <span className="text-xs font-medium text-foreground">Documento da negociação</span>
                  <div className="mt-1 px-3 py-1.5 text-sm bg-card border border-input rounded-lg">
                    {tipoDocumento}{' '}
                    <span className="text-muted-foreground">
                      (cliente {natureza === 'Pública' ? 'público' : 'privado'})
                    </span>
                  </div>
                </div>
              ) : (
                <label className="block">
                  <span className="text-xs font-medium text-foreground">Documento da negociação *</span>
                  <select
                    value={tipoFornecedor}
                    onChange={(e) => setTipoFornecedor(e.target.value as AddendumDocumentType)}
                    className="mt-1 w-full px-3 py-1.5 text-sm bg-card border border-input rounded-lg"
                  >
                    <option value="Aditivo">Aditivo</option>
                    <option value="Ofício">Ofício</option>
                  </select>
                </label>
              )}

              <label className="block md:col-span-3">
                <span className="text-xs font-medium text-foreground">Objeto ou finalidade detalhada *</span>
                <textarea
                  rows={2}
                  value={objeto}
                  onChange={(e) => setObjeto(e.target.value)}
                  className="mt-1 w-full px-3 py-1.5 text-sm bg-card border border-input rounded-lg"
                  required
                />
              </label>

              {finalidade === 'Renovação de prazo' && (
                <label className="block">
                  <span className="text-xs font-medium text-foreground">Nova data de término</span>
                  <input
                    type="date"
                    value={novaDataTermino}
                    onChange={(e) => setNovaDataTermino(e.target.value)}
                    className="mt-1 w-full px-3 py-1.5 text-sm bg-card border border-input rounded-lg"
                  />
                </label>
              )}

              <label className="block">
                <span className="text-xs font-medium text-foreground">Novo valor (opcional)</span>
                <CampoNumerico
                  formato="moeda"
                  value={novoValor}
                  onValueChange={setNovoValor}
                  placeholder="Manter valor atual"
                  className="mt-1 w-full px-3 py-1.5 text-sm font-mono bg-card border border-input rounded-lg"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-foreground">Termo aditivo (simulado)</span>
                <input
                  type="text"
                  value={documentoVinculado}
                  onChange={(e) => setDocumentoVinculado(e.target.value)}
                  className="mt-1 w-full px-3 py-1.5 text-sm bg-card border border-input rounded-lg"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-primary-foreground bg-primary rounded-xl hover:bg-primary/90"
              >
                Iniciar tramitação do aditivo
              </button>
            </div>
          </form>
        )}

        {/* Sub-form: Encerramento */}
        {selectedPath === 'encerramento' && (
          <form
            onSubmit={handleStartClosure}
            className="p-4 bg-atencao-suave border border-atencao/30 rounded-xl space-y-3"
          >
            <h3 className="text-sm font-semibold text-atencao-forte">
              Iniciar Processo Formal de Encerramento
            </h3>
            <p className="text-xs text-atencao-forte">
              O contrato passará para a situação <strong>Em encerramento</strong> e o checklist parametrizável será aberto. O contrato só será encerrado após a conclusão de todos os itens obrigatórios.
            </p>
            <label className="block">
              <span className="text-xs font-medium text-atencao-forte">Motivo / justificativa do encerramento</span>
              <textarea
                rows={2}
                value={motivoEncerramento}
                onChange={(e) => setMotivoEncerramento(e.target.value)}
                className="mt-1 w-full px-3 py-1.5 text-sm bg-card border border-atencao/45 rounded-lg"
                required
              />
            </label>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-primary-foreground bg-atencao-forte rounded-xl hover:bg-atencao-forte"
              >
                Confirmar início e abrir checklist
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
};
