import React, { useState } from 'react';
import { ArrowRight, FileDiff, FilePlus2, PowerOff } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { ContractAddendum } from '../../types/estos';
import { formatCurrency, formatDateBR } from '../../utils/formatters';
import { Modal } from '../ui/Modal';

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
  const { contracts, createAddendum, startClosureProcess } = useEstOS();
  const [selectedPath, setSelectedPath] = useState<'none' | 'aditivo' | 'encerramento'>('none');

  // Addendum state
  const [identificacao, setIdentificacao] = useState('1º Termo Aditivo');
  const [finalidade, setFinalidade] =
    useState<ContractAddendum['finalidade']>('Renovação de prazo');
  const [objeto, setObjeto] = useState('');
  const [novaDataTermino, setNovaDataTermino] = useState('2028-01-05');
  const [novoValor, setNovoValor] = useState('');
  const [documentoVinculado, setDocumentoVinculado] = useState('');
  const [situacaoFormalizacao, setSituacaoFormalizacao] =
    useState<ContractAddendum['situacaoFormalizacao']>('Em elaboração');

  // Closure state
  const [motivoEncerramento, setMotivoEncerramento] = useState(
    'Decisão de não renovação ao término do ciclo contratual.'
  );

  const contract = contractId ? contracts.find((c) => c.id === contractId) : null;
  if (!contract) return null;

  const handleCreateAddendum = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identificacao.trim() || !objeto.trim()) return;
    createAddendum(contract.id, {
      identificacao: identificacao.trim(),
      finalidade,
      objeto: objeto.trim(),
      novaDataTermino: finalidade === 'Renovação de prazo' ? novaDataTermino : undefined,
      novoValor: novoValor ? Number(novoValor) : undefined,
      documentoVinculado:
        documentoVinculado.trim() || `${contract.numero}_${identificacao.replace(/\s+/g, '_')}.pdf`,
      situacaoFormalizacao,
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
          className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
        >
          Fechar
        </button>
      }
    >
      <div className="space-y-5">
        <p className="text-sm text-slate-600">
          Selecione uma das três alternativas formais de continuidade para este contrato. O vencimento da data não encerra o contrato automaticamente.
        </p>

        {/* Three Alternatives */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <button
            type="button"
            onClick={() => {
              resetAndClose();
              onChooseNewContract(contract.id);
            }}
            className="text-left p-4 bg-white border border-slate-200 rounded-lg hover:border-[#1B56B5] hover:bg-blue-50/40 transition-colors flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-[#14366B]">
                <FilePlus2 className="w-4 h-4 text-[#1B56B5]" />
                <span>1. Novo Contrato</span>
              </div>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Inicia o cadastro de um novo contrato com identificação própria, mantendo referência e histórico do contrato anterior.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1B56B5]">
              <span>Iniciar novo contrato</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setObjeto(`Formalização de termo aditivo vinculado ao contrato ${contract.numero}`);
              setDocumentoVinculado(`${contract.numero}_TA_01.pdf`);
              setSelectedPath('aditivo');
            }}
            className={`text-left p-4 border rounded-lg transition-colors flex flex-col justify-between gap-3 ${
              selectedPath === 'aditivo'
                ? 'border-[#1B56B5] bg-blue-50/60'
                : 'bg-white border-slate-200 hover:border-[#1B56B5] hover:bg-blue-50/40'
            }`}
          >
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-[#14366B]">
                <FileDiff className="w-4 h-4 text-[#1B56B5]" />
                <span>2. Termo Aditivo</span>
              </div>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Formaliza um aditivo ao contrato original registrando sua finalidade específica (prazo, reequilíbrio, escopo etc.).
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1B56B5]">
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
            className={`text-left p-4 border rounded-lg transition-colors flex flex-col justify-between gap-3 ${
              selectedPath === 'encerramento'
                ? 'border-amber-500 bg-amber-50/60'
                : 'bg-white border-slate-200 hover:border-amber-500 hover:bg-amber-50/30'
            }`}
          >
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                <PowerOff className="w-4 h-4 text-amber-700" />
                <span>3. Encerramento</span>
              </div>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Inicia o processo formal de encerramento com checklist parametrizável. O contrato não é encerrado imediatamente.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800">
              <span>{contract.processoEncerramento ? 'Abrir checklist ativo' : 'Iniciar encerramento'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>

        {/* Sub-form: Termo Aditivo */}
        {selectedPath === 'aditivo' && (
          <form
            onSubmit={handleCreateAddendum}
            className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3.5"
          >
            <h3 className="text-sm font-semibold text-slate-900">
              Formalizar Termo Aditivo (Contrato de origem: {contract.numero})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-slate-700">Identificação do aditivo *</span>
                <input
                  type="text"
                  value={identificacao}
                  onChange={(e) => setIdentificacao(e.target.value)}
                  placeholder="Ex.: 1º Termo Aditivo"
                  className="mt-1 w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded"
                  required
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-700">Finalidade do aditivo *</span>
                <select
                  value={finalidade}
                  onChange={(e) => setFinalidade(e.target.value as ContractAddendum['finalidade'])}
                  className="mt-1 w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded"
                >
                  <option value="Renovação de prazo">Renovação de prazo</option>
                  <option value="Reajuste / Reequilíbrio">Reajuste / Reequilíbrio</option>
                  <option value="Alteração de escopo">Alteração de escopo</option>
                  <option value="Alteração societária">Alteração societária</option>
                  <option value="Outros">Outros</option>
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-700">Situação da formalização</span>
                <select
                  value={situacaoFormalizacao}
                  onChange={(e) =>
                    setSituacaoFormalizacao(
                      e.target.value as ContractAddendum['situacaoFormalizacao']
                    )
                  }
                  className="mt-1 w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded"
                >
                  <option value="Em elaboração">Em elaboração</option>
                  <option value="Em assinatura">Em assinatura</option>
                  <option value="Formalizado">Formalizado</option>
                </select>
              </label>

              <label className="block md:col-span-3">
                <span className="text-xs font-medium text-slate-700">Objeto ou finalidade detalhada *</span>
                <textarea
                  rows={2}
                  value={objeto}
                  onChange={(e) => setObjeto(e.target.value)}
                  className="mt-1 w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded"
                  required
                />
              </label>

              {finalidade === 'Renovação de prazo' && (
                <label className="block">
                  <span className="text-xs font-medium text-slate-700">Nova data de término</span>
                  <input
                    type="date"
                    value={novaDataTermino}
                    onChange={(e) => setNovaDataTermino(e.target.value)}
                    className="mt-1 w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded"
                  />
                </label>
              )}

              <label className="block">
                <span className="text-xs font-medium text-slate-700">Novo valor (opcional)</span>
                <input
                  type="number"
                  step="0.01"
                  value={novoValor}
                  onChange={(e) => setNovoValor(e.target.value)}
                  placeholder="Manter valor atual"
                  className="mt-1 w-full px-3 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700">Documento vinculado (simulado)</span>
                <input
                  type="text"
                  value={documentoVinculado}
                  onChange={(e) => setDocumentoVinculado(e.target.value)}
                  className="mt-1 w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-[#1B56B5] rounded-md hover:bg-[#164796]"
              >
                Registrar Termo Aditivo
              </button>
            </div>
          </form>
        )}

        {/* Sub-form: Encerramento */}
        {selectedPath === 'encerramento' && (
          <form
            onSubmit={handleStartClosure}
            className="p-4 bg-amber-50 border border-amber-200 rounded-lg space-y-3"
          >
            <h3 className="text-sm font-semibold text-amber-900">
              Iniciar Processo Formal de Encerramento
            </h3>
            <p className="text-xs text-amber-800">
              O contrato passará para a situação <strong>Em encerramento</strong> e o checklist parametrizável será aberto. O contrato só será encerrado após a conclusão de todos os itens obrigatórios.
            </p>
            <label className="block">
              <span className="text-xs font-medium text-amber-900">Motivo / justificativa do encerramento</span>
              <textarea
                rows={2}
                value={motivoEncerramento}
                onChange={(e) => setMotivoEncerramento(e.target.value)}
                className="mt-1 w-full px-3 py-1.5 text-sm bg-white border border-amber-300 rounded"
                required
              />
            </label>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-amber-700 rounded-md hover:bg-amber-800"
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
