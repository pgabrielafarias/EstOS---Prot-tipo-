import React from 'react';
import { ControlledDocument } from '../../types/estos';
import { prazoDoDocumentoPorExtenso, situacaoDoDocumento } from '../../utils/prazosDeControle';
import { StatusBadge } from '../ui/StatusBadge';

// Situação real do Documento Controlado (calculada pela data de vencimento) e, quando vencido ou
// próximo do vencimento, a contagem de dias abaixo. Usado em todas as telas que listam documentos.
export const SituacaoDoDocumento: React.FC<{ documento: ControlledDocument; comPrazo?: boolean }> = ({
  documento,
  comPrazo = true,
}) => {
  const situacao = situacaoDoDocumento(documento);
  const prazo = comPrazo ? prazoDoDocumentoPorExtenso(documento) : '';
  return (
    <div className="flex flex-col items-start gap-1">
      <StatusBadge status={situacao} />
      {prazo && (
        <span
          className={`text-xs tabular-nums whitespace-nowrap ${
            situacao === 'Vencido' ? 'text-urgente-forte' : 'text-atencao-forte'
          }`}
        >
          {prazo}
        </span>
      )}
    </div>
  );
};
