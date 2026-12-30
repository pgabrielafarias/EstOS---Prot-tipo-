import React, { useState } from 'react';
import { FileCheck2 } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { AnexoSelecionado, Apostilamento, Contract } from '../../types/estos';
import { getContractDisplayCode, REFERENCE_TODAY } from '../../utils/formatters';
import { Botao } from '../ui/Botao';
import { Modal } from '../ui/Modal';
import { AnexosDoRegistro } from './AnexosDoRegistro';

// D-130: confirmação do recebimento do apostilamento. O documento, a data e o responsável são obrigatórios; confirmado, o
// apostilamento passa sozinho a Atualização pendente.
const CAMPO = 'mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl bg-card';

export const RecebimentoDoApostilamentoModal: React.FC<{
  contract: Contract;
  apostilamento: Apostilamento;
  onClose: () => void;
}> = ({ contract, apostilamento, onClose }) => {
  const { users, currentUser, confirmarRecebimentoDoApostilamento } = useEstOS();
  const [anexos, setAnexos] = useState<AnexoSelecionado[]>([]);
  const [dataRecebimento, setDataRecebimento] = useState(REFERENCE_TODAY);
  const [responsavel, setResponsavel] = useState(currentUser.nome);
  const [erro, setErro] = useState('');
  const subtitulo = `${getContractDisplayCode(contract)} · ${apostilamento.identificacao}`;

  const confirmar = () => {
    const falha = confirmarRecebimentoDoApostilamento(contract.id, apostilamento.id, { anexos, dataRecebimento, responsavel });
    if (falha) setErro(falha);
    else onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Confirmar recebimento do apostilamento"
      subtitle={subtitulo}
      size="lg"
      footer={
        <>
          <Botao variante="contorno" onClick={onClose}>
            Cancelar
          </Botao>
          <Botao variante="principal" onClick={confirmar}>
            <FileCheck2 />
            Confirmar recebimento
          </Botao>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        <AnexosDoRegistro
          anexos={anexos}
          onChange={(novos) => {
            setAnexos(novos);
            setErro('');
          }}
          subtitulo={subtitulo}
          titulo="Apostilamento recebido *"
          descricao="Documento encaminhado pelo cliente. Fica vinculado a este apostilamento e na aba Arquivos do contrato."
          registro={{
            rotulo: 'Arquivo do apostilamento',
            situacao: 'será anexado ao confirmar',
            detalhe: 'Será anexado ao confirmar o recebimento',
          }}
          erro={Boolean(erro) && anexos.length === 0}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="font-medium text-foreground">Data de recebimento *</span>
            <input
              type="date"
              value={dataRecebimento}
              onChange={(e) => {
                setDataRecebimento(e.target.value);
                setErro('');
              }}
              className={CAMPO}
            />
          </label>
          <label className="block">
            <span className="font-medium text-foreground">Responsável pelo recebimento *</span>
            <select value={responsavel} onChange={(e) => setResponsavel(e.target.value)} className={CAMPO}>
              {users.map((u) => (
                <option key={u.id} value={u.nome}>
                  {u.nome}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="text-muted-foreground">
          Ao confirmar, o apostilamento passa a <strong className="text-foreground">Atualização pendente</strong> e as
          alterações formalizadas podem ser cadastradas.
        </p>
        {erro && (
          <div className="rounded-xl border border-urgente/30 bg-urgente-suave p-3 text-urgente-forte" role="alert">
            {erro}
          </div>
        )}
      </div>
    </Modal>
  );
};
