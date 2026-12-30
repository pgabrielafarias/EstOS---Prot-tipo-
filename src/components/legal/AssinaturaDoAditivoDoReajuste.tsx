import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Contract, ContractAddendum } from '../../types/estos';
import { formatDateBR, getContractDisplayCode, REFERENCE_TODAY } from '../../utils/formatters';
import { documentosDoAditivo } from '../../utils/situacoesDoContrato';
import { Modal } from '../ui/Modal';
import { Botao } from '../ui/Botao';

// D-105: registro da assinatura do termo aditivo de reajuste (datas de assinatura e de aplicação dos novos valores).
// D-106: "Confirmar assinatura" de todo termo aditivo (reajuste ou continuidade). D-115: aberta em Controle › Aditivos e
// na aba Continuidade e aditivos, não mais na Gestão de Contratos. Exige o documento assinado já anexado; só a confirmação atualiza o termo e o contrato.
export const AssinaturaDoAditivoDoReajuste: React.FC<{
  contract: Contract;
  aditivo: ContractAddendum | null;
  onClose: () => void;
}> = ({ contract, aditivo, onClose }) => {
  const { adjustments, confirmarAssinaturaDoAditivo } = useEstOS();
  const [dataAssinatura, setDataAssinatura] = useState('');
  const [dataAplicacao, setDataAplicacao] = useState('');
  const [erroAssinatura, setErroAssinatura] = useState('');
  const processo = aditivo?.reajusteId ? adjustments.find((a) => a.id === aditivo.reajusteId) : undefined;
  const assinados = aditivo ? documentosDoAditivo(contract, aditivo.id, 'Assinado') : [];

  useEffect(() => {
    if (!aditivo) return;
    setDataAssinatura(REFERENCE_TODAY);
    setDataAplicacao(processo?.dataPrevistaAplicacao || '');
    setErroAssinatura('');
  }, [aditivo?.id]);

  const confirmarAssinatura = () => {
    if (!aditivo) return;
    const erro = confirmarAssinaturaDoAditivo(contract.id, aditivo.id, dataAssinatura, aditivo.reajusteId ? dataAplicacao : undefined);
    if (erro) {
      setErroAssinatura(erro);
      return;
    }
    onClose();
  };

  return (
    <Modal
      open={Boolean(aditivo)}
      onClose={onClose}
      title="Confirmar assinatura do termo aditivo"
      subtitle={`${getContractDisplayCode(contract)} · ${aditivo?.identificacao || ''}`}
      size="md"
      footer={
        <>
          <Botao variante="contorno" onClick={onClose}>
            Cancelar
          </Botao>
          <Botao variante="principal" onClick={confirmarAssinatura} disabled={assinados.length === 0}>
            <Check />
            Confirmar assinatura
          </Botao>
        </>
      }
    >
      <div className="space-y-3 text-xs">
        <p className="text-muted-foreground">
          {aditivo?.reajusteId
            ? 'Os valores do contrato passam aos valores formalizados no termo aditivo; os anteriores ficam preservados no processo e no histórico. A data de aplicação é a data de início dos novos valores e não se confunde com a data da assinatura.'
            : 'O contrato passa às condições previstas no termo aditivo (vigência e valor); o que ele não altera fica como está, e as condições anteriores ficam no histórico.'}{' '}
          Sem outro reajuste ou termo aditivo em andamento, o contrato volta a Vigente. Em seguida, abre o encaminhamento das
          informações aos departamentos.
        </p>
        <div className="p-3 bg-muted/40 border border-border rounded-xl">
          <div className="font-medium text-foreground mb-1">Documento assinado anexado</div>
          {assinados.length > 0 ? (
            assinados.map((f) => (
              <div key={f.id} className="text-muted-foreground">
                <span className="font-mono text-foreground">{f.nome}</span> · {f.versao} · {f.usuario} ·{' '}
                {formatDateBR(f.dataUpload)}
              </div>
            ))
          ) : (
            <div className="text-urgente-forte">
              Nenhum documento assinado anexado. Anexe o termo aditivo assinado antes de confirmar.
            </div>
          )}
        </div>
        <div className={`grid gap-3 ${aditivo?.reajusteId ? 'grid-cols-2' : 'grid-cols-1'}`}>
          <label className="block">
            <span className="font-medium text-foreground">Data da assinatura</span>
            <input
              type="date"
              value={dataAssinatura}
              onChange={(e) => setDataAssinatura(e.target.value)}
              className="mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl"
            />
          </label>
          {aditivo?.reajusteId && (
            <label className="block">
              <span className="font-medium text-foreground">Data efetiva de aplicação</span>
              <input
                type="date"
                value={dataAplicacao}
                onChange={(e) => setDataAplicacao(e.target.value)}
                className="mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl"
              />
            </label>
          )}
        </div>
        {erroAssinatura && (
          <div className="p-3 bg-urgente-suave border border-urgente/30 rounded-xl text-urgente-forte" role="alert">
            {erroAssinatura}
          </div>
        )}
      </div>
    </Modal>
  );
};
