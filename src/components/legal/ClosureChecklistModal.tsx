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
import { formatDateBR, formatDateTimeBR } from '../../utils/formatters';
import { obrigacaoResolvida } from '../../utils/planejamentoDeEncerramento';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';
import { SituacaoDoDocumento } from './SituacaoDoDocumento';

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
    abrirPlanejamento,
  } = useEstOS();

  const contract = contractId ? contracts.find((c) => c.id === contractId) : null;
  const [decisaoFinal, setDecisaoFinal] = useState(
    'Encerramento formal concluído após verificação integral das pendências.'
  );
  const [blockMessage, setBlockMessage] = useState<string | null>(null);

  if (!contract || !contract.processoEncerramento) return null;

  const proc = contract.processoEncerramento;
  // D-132: etapa anterior ao checklist. O encerramento antigo, sem planejamento, segue como antes
  const planejamento = contract.planejamentoEncerramento;
  const obrigacoesEmAberto = planejamento?.obrigacoes.filter((o) => !obrigacaoResolvida(o)).length ?? 0;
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
      subtitle={`${contract.titulo} · Iniciado em ${
        planejamento?.checklistIniciadoEm ? formatDateTimeBR(planejamento.checklistIniciadoEm) : formatDateBR(proc.iniciadoEm)
      } por ${proc.iniciadoPor}`}
      size="2xl"
      footer={
        <>
          <div className="mr-auto text-xs text-muted-foreground flex items-center gap-2">
            {isClosed ? (
              <span className="inline-flex items-center gap-1 text-bom-forte font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>Contrato encerrado em {formatDateBR(proc.concluidoEm)}</span>
              </span>
            ) : pendingMandatoryCount > 0 ? (
              <span className="inline-flex items-center gap-1 text-atencao-forte font-medium">
                <Lock className="w-3.5 h-3.5" />
                <span>
                  {pendingMandatoryCount} item(ns) obrigatório(s) pendente(s) — conclusão bloqueada
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-bom-forte font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>Todos os itens obrigatórios resolvidos</span>
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-foreground bg-card border border-input rounded-xl"
          >
            Fechar
          </button>
          {!isClosed && (
            <button
              type="button"
              onClick={handleAttemptFinalize}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-xl transition-colors ${
                pendingMandatoryCount > 0
                  ? 'bg-atencao text-primary-foreground hover:bg-atencao-forte'
                  : 'bg-primary text-primary-foreground hover:bg-primary/90'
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
          <div className="p-3.5 bg-urgente-suave border border-urgente/25 rounded-lg flex items-start gap-2.5 text-sm text-urgente-forte">
            <ShieldAlert className="w-5 h-5 text-urgente shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">Encerramento bloqueado</div>
              <div className="text-xs mt-0.5">{blockMessage}</div>
            </div>
          </div>
        )}

        {planejamento && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/50 p-3.5 text-xs">
            <span className="text-foreground">
              <strong className="font-semibold">Planejamento de encerramento:</strong>{' '}
              {planejamento.obrigacoes.length === 0
                ? 'sem obrigações, com justificativa registrada.'
                : obrigacoesEmAberto === 0
                ? `${planejamento.obrigacoes.length} ${planejamento.obrigacoes.length === 1 ? 'obrigação, já resolvida' : 'obrigações, todas resolvidas'}.`
                : `${obrigacoesEmAberto} de ${planejamento.obrigacoes.length} obrigações em aberto, não obrigatórias.`}
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                abrirPlanejamento(contract.id);
              }}
              className="font-medium text-primary hover:underline"
            >
              Ver planejamento
            </button>
          </div>
        )}

        {/* Pendências cruzadas (Obrigações & Documentos Controlados) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3.5 bg-muted/50 border border-border rounded-lg space-y-2">
            <div className="text-xs font-semibold text-foreground">
              Obrigações vinculadas ao contrato ({pendingObligations.length} pendente(s))
            </div>
            {contractObligations.length === 0 ? (
              <p className="text-xs text-muted-foreground">Nenhuma obrigação registrada neste contrato.</p>
            ) : (
              <ul className="space-y-1.5 text-xs">
                {contractObligations.map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-2">
                    <span className="text-foreground truncate">
                      <strong>[{o.departamento}]</strong> {o.descricao}
                    </span>
                    <StatusBadge status={o.situacao} />
                  </li>
                ))}
              </ul>
            )}
            <p className="text-xs text-muted-foreground pt-1">
              O Jurídico acompanha pendências de outros departamentos sem assumir sua execução operacional.
            </p>
          </div>

          <div className="p-3.5 bg-muted/50 border border-border rounded-lg space-y-2">
            <div className="text-xs font-semibold text-foreground">
              Documentos Controlados (Avaliar necessidade de baixa)
            </div>
            {contractDocs.length === 0 ? (
              <p className="text-xs text-muted-foreground">Nenhum documento controlado vinculado.</p>
            ) : (
              <ul className="space-y-2 text-xs">
                {contractDocs.map((d) => {
                  const isDown = d.situacao === 'Baixado' || d.situacao === 'Cancelado';
                  // Substituído: a baixa cabe ao documento que o substituiu
                  const substituido = d.situacao === 'Substituído';
                  return (
                    <li key={d.id} className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-medium text-foreground truncate">{d.documento}</div>
                        <div className="text-xs text-muted-foreground">
                          {d.tipo} · {d.numero}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <SituacaoDoDocumento documento={d} comPrazo={false} />
                        {!isClosed && !substituido && (
                          <button
                            type="button"
                            onClick={() => toggleClosureDocBaixa(contract.id, d.id)}
                            className="px-2 py-1 text-xs font-medium bg-card border border-border rounded-lg hover:bg-muted"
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
            <p className="text-xs text-muted-foreground pt-1">
              Nem todo documento exige baixa ou cancelamento; aplique conforme o caso.
            </p>
          </div>
        </div>

        {/* Checklist items */}
        <div className="space-y-2.5">
          <h3 className="text-sm font-semibold text-foreground">
            Itens do Checklist de Encerramento
          </h3>
          <div className="divide-y divide-border border border-border rounded-lg">
            {proc.itens.map((item) => (
              <div key={item.id} data-registro={item.id} className="p-3.5 space-y-2.5 bg-card">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground">{item.descricao}</span>
                      <span
                        className={`text-xs px-1.5 py-0.5 rounded-md border font-medium ${
                          item.obrigatorio
                            ? 'bg-atencao-suave text-atencao-forte border-atencao/30'
                            : 'bg-muted text-muted-foreground border-border'
                        }`}
                      >
                        {item.obrigatorio ? 'Obrigatório' : 'Opcional'}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">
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
                      className="px-2.5 py-1 text-xs font-medium border border-input rounded-lg bg-card disabled:bg-muted"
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
                    className="px-2.5 py-1.5 text-xs border border-border rounded-lg bg-muted/50 focus:bg-card disabled:opacity-75"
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
                    className="px-2.5 py-1.5 text-xs border border-border rounded-lg bg-muted/50 focus:bg-card disabled:opacity-75"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Final decision */}
        {!isClosed ? (
          <label className="block">
            <span className="text-xs font-medium text-foreground">
              Registro da decisão final de encerramento
            </span>
            <textarea
              rows={2}
              value={decisaoFinal}
              onChange={(e) => setDecisaoFinal(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm border border-input rounded-xl"
            />
          </label>
        ) : (
          <div className="p-3.5 bg-bom-suave border border-bom/25 rounded-lg text-xs text-bom-forte">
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
