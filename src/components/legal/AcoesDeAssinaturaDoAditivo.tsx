import React, { useState } from 'react';
import { Check, FilePlus2 } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Contract, ContractAddendum } from '../../types/estos';
import { documentoAssinadoDoAditivo, problemaNoDocumentoAssinado } from '../../utils/formalizacaoDoAditivo';
import { Botao } from '../ui/Botao';
import { AnexoDoAditivoModal } from './AnexoDoAditivoModal';
import { AssinaturaDoAditivoDoReajuste } from './AssinaturaDoAditivoDoReajuste';

// D-115: conclusão do termo aditivo em Pendente de assinatura (anexar o assinado e confirmar a assinatura), a mesma em
// Controle › Aditivos e na aba Continuidade e aditivos do contrato. Anexar não muda a situação do termo; a confirmação
// é explícita e exige o documento assinado. Substitui a seção que existia na Gestão de Contratos (D-106).
export const AcoesDeAssinaturaDoAditivo: React.FC<{ contract: Contract; aditivo: ContractAddendum }> = ({
  contract,
  aditivo,
}) => {
  const { podeOperarContratos } = useEstOS();
  const [janela, setJanela] = useState<'anexar' | 'confirmar' | null>(null);
  if (!podeOperarContratos || aditivo.situacaoFormalizacao !== 'Pendente de assinatura') return null;
  const assinado = documentoAssinadoDoAditivo(contract, aditivo.id);
  const problema = problemaNoDocumentoAssinado(contract, aditivo);

  return (
    <>
      <Botao variante={assinado ? 'contorno' : 'principal'} tamanho="pequeno" onClick={() => setJanela('anexar')}>
        <FilePlus2 />
        {assinado ? 'Anexar nova versão assinada' : 'Anexar documento assinado'}
      </Botao>
      <Botao
        variante={assinado ? 'principal' : 'contorno'}
        tamanho="pequeno"
        disabled={Boolean(problema)}
        title={problema || undefined}
        onClick={() => setJanela('confirmar')}
      >
        <Check />
        Confirmar assinatura
      </Botao>
      <AnexoDoAditivoModal
        contract={contract}
        aditivo={janela === 'anexar' ? aditivo : null}
        tipo="Assinado"
        onClose={() => setJanela(null)}
      />
      <AssinaturaDoAditivoDoReajuste
        contract={contract}
        aditivo={janela === 'confirmar' ? aditivo : null}
        onClose={() => setJanela(null)}
      />
    </>
  );
};
