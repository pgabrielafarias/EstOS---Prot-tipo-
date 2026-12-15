import React, { useEffect, useState } from 'react';
import { ExternalLink, Repeat, RefreshCw } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { ControlledDocument, ControlledDocStatus } from '../../types/estos';
import { formatDateBR, formatDateTimeBR, REFERENCE_TODAY } from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { SituacaoDoDocumento } from './SituacaoDoDocumento';

interface ControlledDocModalProps {
  open: boolean;
  onClose: () => void;
  doc: ControlledDocument | null;
}

export const ControlledDocModal: React.FC<ControlledDocModalProps> = ({ open, onClose, doc }) => {
  const { contracts, obligations, controlledDocs, openContract, updateControlledDocStatus, substituteControlledDoc } =
    useEstOS();
  const [newNumero, setNewNumero] = useState('');
  const [newEmissao, setNewEmissao] = useState(REFERENCE_TODAY);
  const [newVencimento, setNewVencimento] = useState('2027-12-31');
  const [newFile, setNewFile] = useState('');
  const [obs, setObs] = useState('');
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!open || !doc) return;
    setNewNumero(doc.numero);
    setNewEmissao(REFERENCE_TODAY);
    setNewVencimento('2028-01-05');
    setNewFile(doc.arquivoNome || `${doc.numero}_renovado.pdf`);
    setObs(doc.observacao || '');
    setErro('');
  }, [open, doc]);

  if (!doc) return null;

  const contract = contracts.find((c) => c.id === doc.contratoId);
  const originObr = doc.obrigacaoOrigemId
    ? obligations.find((o) => o.id === doc.obrigacaoOrigemId)
    : null;

  // Documento anterior (que este substituiu) e o que o substituiu, para a rastreabilidade
  const substituiu = doc.substituiDocumentoId
    ? controlledDocs.find((d) => d.id === doc.substituiDocumentoId)
    : null;
  const substitutoDe = doc.substituidoPorDocumentoId
    ? controlledDocs.find((d) => d.id === doc.substituidoPorDocumentoId)
    : null;
  const foiSubstituido = doc.situacao === 'Substituído';

  // Renovação: atualiza a vigência no mesmo registro; os dados anteriores vão para o histórico
  const renovar = () => {
    updateControlledDocStatus(doc.id, {
      situacao: 'Ativo',
      numero: newNumero.trim(),
      emissao: newEmissao,
      vencimento: newVencimento,
      arquivoNome: newFile.trim(),
      observacao: obs.trim() || undefined,
      acaoLabel: 'Documento renovado / atualizado',
    });
    onClose();
  };

  // Substituição: novo registro com número, emissão e vencimento próprios; o anterior é mantido
  const substituir = () => {
    const numero = newNumero.trim();
    if (!numero || numero === doc.numero) {
      setErro('Para substituir, informe o número do novo documento (diferente do atual).');
      return;
    }
    if (!newEmissao || !newVencimento) {
      setErro('Para substituir, informe a emissão e o vencimento do novo documento.');
      return;
    }
    substituteControlledDoc(doc.id, {
      numero,
      emissao: newEmissao,
      vencimento: newVencimento,
      arquivoNome: newFile.trim() || undefined,
      observacao: obs.trim() || undefined,
    });
    onClose();
  };

  // Baixa e cancelamento: só mudam a situação; número e datas do documento são preservados
  const encerrar = (situacao: ControlledDocStatus, acaoLabel: string) => {
    updateControlledDocStatus(doc.id, {
      situacao,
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
          {foiSubstituido ? (
            <span className="text-xs text-muted-foreground">
              Documento substituído: a renovação e a baixa são feitas no documento que o substituiu.
            </span>
          ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={renovar}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-primary-foreground bg-primary rounded-xl hover:bg-primary/90"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Renovar</span>
            </button>
            <button
              type="button"
              onClick={substituir}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-primary bg-primary/8 border border-primary/20 rounded-xl hover:bg-primary/12"
            >
              <Repeat className="w-3.5 h-3.5" />
              <span>Substituir</span>
            </button>
            <button
              type="button"
              onClick={() => encerrar('Baixado', 'Baixa documental registrada')}
              className="px-3 py-2 text-xs font-medium text-foreground bg-muted border border-border rounded-xl hover:bg-muted"
            >
              Registrar Baixa
            </button>
            <button
              type="button"
              onClick={() => encerrar('Cancelado', 'Documento cancelado')}
              className="px-3 py-2 text-xs font-medium text-urgente-forte bg-urgente-suave border border-urgente/25 rounded-xl hover:bg-urgente/15"
            >
              Cancelar Documento
            </button>
          </div>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-foreground bg-card border border-input rounded-xl"
          >
            Fechar
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-muted/50 border border-border rounded-lg text-sm">
          <div>
            <div className="text-xs text-muted-foreground">Contrato vinculado</div>
            {contract ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  openContract(contract.id);
                }}
                className="inline-flex items-center gap-1 font-mono font-semibold text-primary hover:underline"
              >
                <span>{contract.numero} — {contract.titulo}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span>—</span>
            )}
            {originObr && (
              <div className="text-xs text-muted-foreground mt-0.5">
                Gerado pela obrigação: <strong className="text-foreground">{originObr.descricao}</strong>
              </div>
            )}
            {substituiu && (
              <div className="text-xs text-muted-foreground mt-0.5">
                Substitui: <strong className="text-foreground font-mono">{substituiu.numero}</strong>
              </div>
            )}
            {substitutoDe && (
              <div className="text-xs text-muted-foreground mt-0.5">
                Substituído por: <strong className="text-foreground font-mono">{substitutoDe.numero}</strong>
              </div>
            )}
          </div>
          <SituacaoDoDocumento documento={doc} />
        </div>

        {/* Atualização / Renovação / Substituição */}
        {erro && (
          <div className="p-2.5 text-xs text-urgente-forte bg-urgente-suave border border-urgente/25 rounded-lg">
            {erro}
          </div>
        )}
        {!foiSubstituido && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <label className="block">
            <span className="text-xs font-medium text-foreground">Número do documento</span>
            <input
              type="text"
              value={newNumero}
              onChange={(e) => setNewNumero(e.target.value)}
              className="mt-1 w-full px-3 h-10 py-2 text-sm font-mono border border-input rounded-xl"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-foreground">Arquivo vinculado (simulado)</span>
            <input
              type="text"
              value={newFile}
              onChange={(e) => setNewFile(e.target.value)}
              className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-foreground">Emissão (para renovação/atualização)</span>
            <input
              type="date"
              value={newEmissao}
              onChange={(e) => setNewEmissao(e.target.value)}
              className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-foreground">Novo vencimento</span>
            <input
              type="date"
              value={newVencimento}
              onChange={(e) => setNewVencimento(e.target.value)}
              className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
            />
          </label>
          <label className="block md:col-span-2">
            <span className="text-xs font-medium text-foreground">Observações</span>
            <textarea
              rows={2}
              value={obs}
              onChange={(e) => setObs(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm border border-input rounded-xl"
            />
          </label>
        </div>
        )}

        {/* Histórico */}
        <div className="border-t border-border pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
            Histórico documental ({formatDateBR(doc.emissao)} — Venc. {formatDateBR(doc.vencimento)})
          </h3>
          <div className="divide-y divide-border/60 text-xs">
            {doc.historico.map((h) => (
              <div key={h.id} className="py-2 flex items-baseline justify-between gap-2">
                <div>
                  <span className="font-medium text-foreground">{h.acao}</span>
                  {h.detalhe && <span className="text-muted-foreground"> — {h.detalhe}</span>}
                </div>
                <span className="text-muted-foreground/70 tabular-nums shrink-0">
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
