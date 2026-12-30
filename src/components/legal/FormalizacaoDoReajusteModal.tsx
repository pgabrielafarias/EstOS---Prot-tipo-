import React, { useEffect, useState } from 'react';
import { Check, FileDiff, Stamp } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Contract, ContractAdjustment, FormaDeFormalizacao } from '../../types/estos';
import { getContractDisplayCode } from '../../utils/formatters';
import { nomeDaVersao } from '../../utils/reajustes';
import { Botao } from '../ui/Botao';
import { Modal } from '../ui/Modal';

// D-130: escolha do instrumento que formaliza o reajuste aprovado, na aba Reajustes e em Controle › Reajustes. O
// instrumento só é criado pela confirmação do usuário; a aprovação não cria nenhum.

const FORMAS: Array<{ forma: FormaDeFormalizacao; icone: typeof FileDiff; rotulo: string; descricao: string }> = [
  {
    forma: 'Termo aditivo',
    icone: FileDiff,
    rotulo: 'Termo Aditivo',
    descricao: 'Cria o termo aditivo, com o ciclo de sempre: encaminhamento, análise, elaboração e assinatura.',
  },
  {
    forma: 'Apostilamento',
    icone: Stamp,
    rotulo: 'Apostilamento',
    descricao: 'O documento é encaminhado pelo cliente, geralmente órgão público. Começa em Aguardando apostilamento.',
  },
];

export const FormalizacaoDoReajusteModal: React.FC<{
  contract: Contract;
  processo: ContractAdjustment;
  onClose: () => void;
}> = ({ contract, processo, onClose }) => {
  const { escolherFormalizacaoDoReajuste } = useEstOS();
  const [forma, setForma] = useState<FormaDeFormalizacao | null>(null);
  const [erro, setErro] = useState('');

  useEffect(() => setErro(''), [forma]);

  const confirmar = () => {
    if (!forma) {
      setErro('Selecione a forma de formalização.');
      return;
    }
    const falha = escolherFormalizacaoDoReajuste(processo.id, forma);
    if (falha) setErro(falha);
    else onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Escolher a forma de formalização"
      subtitle={`${getContractDisplayCode(contract)} · ${nomeDaVersao(processo)}`}
      size="lg"
      footer={
        <>
          <Botao variante="contorno" onClick={onClose}>
            Cancelar
          </Botao>
          <Botao variante="principal" onClick={confirmar}>
            <Check />
            Confirmar formalização
          </Botao>
        </>
      }
    >
      <div className="space-y-3 text-xs">
        <p className="text-muted-foreground">
          O reajuste foi aprovado. O instrumento escolhido fica vinculado a este contrato, ao reajuste e
          {processo.modelo === 'Ofício' ? ' ao ofício aprovado' : ' à proposta aprovada'}. A escolha é feita uma única vez.
        </p>
        <div role="radiogroup" aria-label="Forma de formalização" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {FORMAS.map(({ forma: f, icone: Icone, rotulo, descricao }) => (
            <label
              key={f}
              className={`cursor-pointer rounded-2xl border bg-card p-4 transition focus-within:ring-4 focus-within:ring-primary/25 ${
                forma === f ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
              }`}
            >
              <span className="mb-2 flex items-center justify-between">
                <Icone className="size-5 text-primary" aria-hidden="true" />
                <input
                  type="radio"
                  name="forma-de-formalizacao"
                  checked={forma === f}
                  onChange={() => setForma(f)}
                  className="accent-primary"
                />
              </span>
              <span className="block text-sm font-semibold text-foreground">{rotulo}</span>
              <span className="block text-muted-foreground">{descricao}</span>
            </label>
          ))}
        </div>
        {erro && (
          <div className="rounded-xl border border-urgente/30 bg-urgente-suave p-3 text-urgente-forte" role="alert">
            {erro}
          </div>
        )}
      </div>
    </Modal>
  );
};
