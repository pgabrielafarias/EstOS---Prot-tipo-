import React, { useEffect, useState } from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { ControlledDocument, ControlledDocStatus } from '../../types/estos';
import { formatDateBR, formatDateTimeBR, REFERENCE_TODAY } from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';

interface ControlledDocModalProps {
  open: boolean;
  onClose: () => void;
  doc: ControlledDocument | null;
}

export const ControlledDocModal: React.FC<ControlledDocModalProps> = ({ open, onClose, doc }) => {
  const { contracts, obligations, openContract, updateControlledDocStatus } = useEstOS();
  const [newNumero, setNewNumero] = useState('');
  const [newEmissao, setNewEmissao] = useState(REFERENCE_TODAY);
  const [newVencimento, setNewVencimento] = useState('2027-12-31');
  const [newFile, setNewFile] = useState('');
  const [obs, setObs] = useState('');

  useEffect(() => {
    if (!open || !doc) return;
    setNewNumero(doc.numero);
    setNewEmissao(REFERENCE_TODAY);
    setNewVencimento('2028-01-05');
    setNewFile(doc.arquivoNome || `${doc.numero}_renovado.pdf`);
    setObs(doc.observacao || '');
  }, [open, doc]);

  if (!doc) return null;

  const contract = contracts.find((c) => c.id === doc.contratoId);
  const originObr = doc.obrigacaoOrigemId
    ? obligations.find((o) => o.id === doc.obrigacaoOrigemId)
    : null;

  const applyAction = (situacao: ControlledDocStatus, acaoLabel: string) => {
    updateControlledDocStatus(doc.id, {
      situacao,
      numero: newNumero.trim(),
      emissao: newEmissao,
      vencimento: newVencimento,
      arquivoNome: newFile.trim(),
      observacao: obs.trim() || undefined,
      acaoLabel,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={doc.documento}
      subtitle={`${doc.tipo} · Nº ${doc.numero}`}
      size="xl"
      footer={
        <div className="flex flex-wrap items-center justify-between w-full gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => applyAction('Ativo', 'Documento renovado / atualizado')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#1B56B5] rounded-md hover:bg-[#164796]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Renovar / Substituir (Ativo)</span>
            </button>
            <button
              type="button"
              onClick={() => applyAction('Baixado', 'Baixa documental registrada')}
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-300 rounded-md hover:bg-slate-200"
            >
              Registrar Baixa
            </button>
            <button
              type="button"
              onClick={() => applyAction('Cancelado', 'Documento cancelado')}
              className="px-3 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md hover:bg-red-100"
            >
              Cancelar Documento
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
          >
            Fechar
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-md text-sm">
          <div>
            <div className="text-xs text-slate-500">Contrato vinculado</div>
            {contract ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  openContract(contract.id);
                }}
                className="inline-flex items-center gap-1 font-mono font-semibold text-[#1B56B5] hover:underline"
              >
                <span>{contract.numero} — {contract.titulo}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span>—</span>
            )}
            {originObr && (
              <div className="text-xs text-slate-500 mt-0.5">
                Gerado pela obrigação: <strong className="text-slate-700">{originObr.descricao}</strong>
              </div>
            )}
          </div>
          <StatusBadge status={doc.situacao} />
        </div>

        {/* Atualização / Renovação */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <label className="block">
            <span className="text-xs font-medium text-slate-700">Número do documento</span>
            <input
              type="text"
              value={newNumero}
              onChange={(e) => setNewNumero(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-700">Arquivo vinculado (simulado)</span>
            <input
              type="text"
              value={newFile}
              onChange={(e) => setNewFile(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-700">Emissão (para renovação/atualização)</span>
            <input
              type="date"
              value={newEmissao}
              onChange={(e) => setNewEmissao(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-700">Novo vencimento</span>
            <input
              type="date"
              value={newVencimento}
              onChange={(e) => setNewVencimento(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </label>
          <label className="block md:col-span-2">
            <span className="text-xs font-medium text-slate-700">Observações</span>
            <textarea
              rows={2}
              value={obs}
              onChange={(e) => setObs(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </label>
        </div>

        {/* Histórico */}
        <div className="border-t border-slate-200 pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
            Histórico documental ({formatDateBR(doc.emissao)} — Venc. {formatDateBR(doc.vencimento)})
          </h3>
          <div className="divide-y divide-slate-100 text-xs">
            {doc.historico.map((h) => (
              <div key={h.id} className="py-2 flex items-baseline justify-between gap-2">
                <div>
                  <span className="font-medium text-slate-900">{h.acao}</span>
                  {h.detalhe && <span className="text-slate-600"> — {h.detalhe}</span>}
                </div>
                <span className="text-slate-400 tabular-nums shrink-0">
                  {h.usuario} · {formatDateTimeBR(h.data)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
};
