import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { ContractClosureChecklistItem } from '../../types/estos';
import { formatDateBR } from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';

interface ClosureChecklistModalProps {
  open: boolean;
  onClose: () => void;
  contractId: string | null;
}

export const ClosureChecklistModal: React.FC<ClosureChecklistModalProps> = ({
  open,
  onClose,
  contractId,
}) => {
  const {
    contracts,
    obligations,
    controlledDocs,
    updateClosureItem,
    toggleClosureDocBaixa,
    finalizeClosureProcess,
  } = useEstOS();

  const contract = contractId ? contracts.find((c) => c.id === contractId) : null;
  const [decisaoFinal, setDecisaoFinal] = useState(
    'Encerramento formal concluído após verificação integral das pendências.'
  );
  const [blockMessage, setBlockMessage] = useState<string | null>(null);

  if (!contract || !contract.processoEncerramento) return null;

  const proc = contract.processoEncerramento;
  const isClosed = contract.situacao === 'Encerrado';
  const contractObligations = obligations.filter((o) => o.contratoId === contract.id);
  const pendingObligations = contractObligations.filter((o) => o.situacao !== 'Concluída');
  const contractDocs = controlledDocs.filter((d) => d.contratoId === contract.id);
  const pendingMandatoryCount = proc.itens.filter(
    (i) => i.obrigatorio && i.situacao === 'Pendente'
  ).length;

  const handleAttemptFinalize = () => {
    setBlockMessage(null);
    const result = finalizeClosureProcess(contract.id, decisaoFinal.trim());
    if (!result.ok) {
      setBlockMessage(result.reason || 'Existem itens obrigatórios pendentes.');
    } else {
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Checklist de Encerramento — ${contract.numero}`}
      subtitle={`${contract.titulo} · Iniciado em ${formatDateBR(proc.iniciadoEm)} por ${proc.iniciadoPor}`}
      size="2xl"
      footer={
        <>
          <div className="mr-auto text-xs text-slate-600 flex items-center gap-2">
            {isClosed ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>Contrato encerrado em {formatDateBR(proc.concluidoEm)}</span>
              </span>
            ) : pendingMandatoryCount > 0 ? (
              <span className="inline-flex items-center gap-1 text-amber-800 font-medium">
                <Lock className="w-3.5 h-3.5" />
                <span>
                  {pendingMandatoryCount} item(ns) obrigatório(s) pendente(s) — conclusão bloqueada
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>Todos os itens obrigatórios resolvidos</span>
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
          >
            Fechar
          </button>
          {!isClosed && (
            <button
              type="button"
              onClick={handleAttemptFinalize}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                pendingMandatoryCount > 0
                  ? 'bg-amber-600 text-white hover:bg-amber-700'
                  : 'bg-[#1B56B5] text-white hover:bg-[#164796]'
              }`}
            >
              <FileCheck2 className="w-4 h-4" />
              <span>Concluir encerramento</span>
            </button>
          )}
        </>
      }
    >
      <div className="space-y-5">
        {blockMessage && (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-md flex items-start gap-2.5 text-sm text-red-800">
            <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">Encerramento bloqueado</div>
              <div className="text-xs mt-0.5">{blockMessage}</div>
            </div>
          </div>
        )}

        {/* Pendências cruzadas (Obrigações & Documentos Controlados) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md space-y-2">
            <div className="text-xs font-semibold text-slate-800">
              Obrigações vinculadas ao contrato ({pendingObligations.length} pendente(s))
            </div>
            {contractObligations.length === 0 ? (
              <p className="text-xs text-slate-500">Nenhuma obrigação registrada neste contrato.</p>
            ) : (
              <ul className="space-y-1.5 text-xs">
                {contractObligations.map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-2">
                    <span className="text-slate-700 truncate">
                      <strong>[{o.departamento}]</strong> {o.descricao}
                    </span>
                    <StatusBadge status={o.situacao} />
                  </li>
                ))}
              </ul>
            )}
            <p className="text-[11px] text-slate-500 pt-1">
              O Jurídico acompanha pendências de outros departamentos sem assumir sua execução operacional.
            </p>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md space-y-2">
            <div className="text-xs font-semibold text-slate-800">
              Documentos Controlados (Avaliar necessidade de baixa)
            </div>
            {contractDocs.length === 0 ? (
              <p className="text-xs text-slate-500">Nenhum documento controlado vinculado.</p>
            ) : (
              <ul className="space-y-2 text-xs">
                {contractDocs.map((d) => {
                  const isDown = d.situacao === 'Baixado' || d.situacao === 'Cancelado';
                  return (
                    <li key={d.id} className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-medium text-slate-800 truncate">{d.documento}</div>
                        <div className="text-[11px] text-slate-500">
                          {d.tipo} · {d.numero}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <StatusBadge status={d.situacao} />
                        {!isClosed && (
                          <button
                            type="button"
                            onClick={() => toggleClosureDocBaixa(contract.id, d.id)}
                            className="px-2 py-1 text-[11px] font-medium bg-white border border-slate-300 rounded hover:bg-slate-100"
                          >
                            {isDown ? 'Reverter' : 'Dar baixa'}
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="text-[11px] text-slate-500 pt-1">
              Nem todo documento exige baixa ou cancelamento; aplique conforme o caso.
            </p>
          </div>
        </div>

        {/* Checklist items */}
        <div className="space-y-2.5">
          <h3 className="text-sm font-semibold text-slate-900">
            Itens do Checklist de Encerramento
          </h3>
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-md">
            {proc.itens.map((item) => (
              <div key={item.id} className="p-3.5 space-y-2.5 bg-white">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-900">{item.descricao}</span>
                      <span
                        className={`text-[11px] px-1.5 py-0.5 rounded border font-medium ${
                          item.obrigatorio
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {item.obrigatorio ? 'Obrigatório' : 'Opcional'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">
                      Responsável: {item.responsavel}
                      {item.dataConclusao && ` · Concluído em ${formatDateBR(item.dataConclusao)}`}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      disabled={isClosed}
                      value={item.situacao}
                      onChange={(e) =>
                        updateClosureItem(contract.id, item.id, {
                          situacao: e.target.value as ContractClosureChecklistItem['situacao'],
                        })
                      }
                      className="px-2.5 py-1 text-xs font-medium border border-slate-300 rounded bg-white disabled:bg-slate-100"
                    >
                      <option value="Pendente">Pendente</option>
                      <option value="Concluído">Concluído</option>
                      <option value="Não aplicável">Não aplicável</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    disabled={isClosed}
                    value={item.evidenciaDocumento || ''}
                    onChange={(e) =>
                      updateClosureItem(contract.id, item.id, {
                        evidenciaDocumento: e.target.value,
                      })
                    }
                    placeholder="Evidência / arquivo comprobatório (simulado)"
                    className="px-2.5 py-1.5 text-xs border border-slate-200 rounded bg-slate-50 focus:bg-white disabled:opacity-75"
                  />
                  <input
                    type="text"
                    disabled={isClosed}
                    value={item.observacao || ''}
                    onChange={(e) =>
                      updateClosureItem(contract.id, item.id, {
                        observacao: e.target.value,
                      })
                    }
                    placeholder="Observação da verificação..."
                    className="px-2.5 py-1.5 text-xs border border-slate-200 rounded bg-slate-50 focus:bg-white disabled:opacity-75"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Final decision */}
        {!isClosed ? (
          <label className="block">
            <span className="text-xs font-medium text-slate-700">
              Registro da decisão final de encerramento
            </span>
            <textarea
              rows={2}
              value={decisaoFinal}
              onChange={(e) => setDecisaoFinal(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </label>
        ) : (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-900">
            <div className="font-semibold">Decisão registrada: {proc.decisaoRegistrada}</div>
            <div className="mt-0.5">
              Concluído por {proc.concluidoPor} em {formatDateBR(proc.concluidoEm)}. Todos os registros históricos permanecem preservados.
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
