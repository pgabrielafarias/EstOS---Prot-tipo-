import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import type { SolicitacaoAcompanhada } from '../../utils/controleDasSolicitacoes';
import { Botao } from '../ui/Botao';
import { Campo, classeDaArea } from '../ui/Campo';
import { Modal } from '../ui/Modal';
import { PassagemDeSituacao } from '../ui/PassagemDeSituacao';

// D-139: cancelamento por quem pediu, com o motivo obrigatório, como no cancelamento da demanda pelo Jurídico.
export const CancelarSolicitacaoModal: React.FC<{ solicitacao: SolicitacaoAcompanhada; onClose: () => void }> = ({
  solicitacao: s,
  onClose,
}) => {
  const { cancelarSolicitacao } = useEstOS();
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState('');

  const confirmar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!motivo.trim()) {
      setErro('Informe o motivo.');
      return;
    }
    cancelarSolicitacao(s.id, motivo);
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      title="Cancelar solicitação"
      subtitle={`${s.codigo} · ${s.assunto}`}
      footer={
        <>
          <Botao variante="contorno" onClick={onClose}>
            Voltar
          </Botao>
          <Botao type="submit" form="cancelar-solicitacao" variante="urgente">
            <Check />
            Cancelar solicitação
          </Botao>
        </>
      }
    >
      <form id="cancelar-solicitacao" onSubmit={confirmar} noValidate className="space-y-3.5">
        <PassagemDeSituacao de={s.situacao} para="Cancelada" />
        <Campo rotulo="Motivo do cancelamento" obrigatorio erro={erro}>
          <textarea
            rows={3}
            value={motivo}
            onChange={(e) => {
              setMotivo(e.target.value);
              setErro('');
            }}
            aria-invalid={Boolean(erro)}
            className={classeDaArea(erro)}
          />
        </Campo>
        <p className="text-xs text-muted-foreground">
          {s.andamento
            ? 'O atendimento é encerrado, e o departamento vê o motivo.'
            : 'O motivo fica no histórico da solicitação.'}
        </p>
      </form>
    </Modal>
  );
};
