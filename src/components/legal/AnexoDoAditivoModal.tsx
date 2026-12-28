import React, { useEffect, useState } from 'react';
import { FilePlus2 } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Contract, ContractAddendum, TipoDoDocumentoDoAditivo } from '../../types/estos';
import { formatDateBR, getContractDisplayCode } from '../../utils/formatters';
import { documentosDoAditivo, TIPOS_DE_DOCUMENTO_DO_ADITIVO } from '../../utils/situacoesDoContrato';
import { Modal } from '../ui/Modal';
import { Botao } from '../ui/Botao';

// D-106: anexo do documento do termo aditivo, elaborado (Em elaboração, aba Continuidade e aditivos), da análise do
// cliente (D-113, na etapa de mesmo nome) ou assinado (Pendente de assinatura). Arquivo simulado, como os demais anexos
// do protótipo: entra na aba Arquivos do contrato vinculado ao termo, com versão; as versões anteriores ficam preservadas.
const nomeSugerido = (aditivo: ContractAddendum, tipo: TipoDoDocumentoDoAditivo, anteriores: number) => {
  const base = aditivo.documentoVinculado.replace(/\.pdf$/i, '');
  if (tipo === 'Assinado') return `${base}_Assinado${anteriores > 0 ? `_V${anteriores + 1}` : ''}.pdf`;
  if (tipo === 'Análise do cliente') return `${base}_Analise_Cliente${anteriores > 0 ? `_V${anteriores + 1}` : ''}.pdf`;
  return anteriores > 0 ? `${base}_V${anteriores + 1}.pdf` : `${base}.pdf`;
};

export const AnexoDoAditivoModal: React.FC<{
  contract: Contract;
  aditivo: ContractAddendum | null;
  tipo: TipoDoDocumentoDoAditivo;
  onClose: () => void;
}> = ({ contract, aditivo, tipo, onClose }) => {
  const { anexarDocumentoDoAditivo } = useEstOS();
  const [nome, setNome] = useState('');
  const [observacao, setObservacao] = useState('');
  const [erro, setErro] = useState('');
  const anteriores = aditivo ? documentosDoAditivo(contract, aditivo.id, tipo) : [];

  useEffect(() => {
    if (!aditivo) return;
    setNome(nomeSugerido(aditivo, tipo, anteriores.length));
    setObservacao('');
    setErro('');
  }, [aditivo?.id, tipo]);

  const anexar = () => {
    if (!aditivo) return;
    const falha = anexarDocumentoDoAditivo(contract.id, aditivo.id, tipo, nome, observacao);
    if (falha) {
      setErro(falha);
      return;
    }
    onClose();
  };

  return (
    <Modal
      open={Boolean(aditivo)}
      onClose={onClose}
      title={
        tipo === 'Elaborado'
          ? 'Anexar documento do termo aditivo'
          : tipo === 'Assinado'
          ? 'Anexar documento assinado'
          : 'Anexar documento da análise do cliente'
      }
      subtitle={`${getContractDisplayCode(contract)} · ${aditivo?.identificacao || ''}`}
      size="md"
      footer={
        <>
          <Botao variante="contorno" onClick={onClose}>
            Cancelar
          </Botao>
          <Botao variante="principal" onClick={anexar}>
            <FilePlus2 />
            Anexar
          </Botao>
        </>
      }
    >
      <div className="space-y-3 text-xs">
        <p className="text-muted-foreground">
          {tipo === 'Elaborado'
            ? 'O documento fica vinculado a este termo aditivo e aparece também na aba Arquivos do contrato. Uma nova versão não substitui a anterior.'
            : tipo === 'Análise do cliente'
            ? `${TIPOS_DE_DOCUMENTO_DO_ADITIVO[tipo].nome}: fica vinculado a este termo aditivo e aparece também na aba Arquivos do contrato. Não substitui o documento elaborado nem muda a etapa.`
            : 'Versão assinada do termo aditivo. Fica vinculada ao termo e aparece na aba Arquivos do contrato, sem substituir o documento elaborado. O termo continua em Pendente de assinatura até "Confirmar assinatura".'}
        </p>
        {anteriores.length > 0 && (
          <div className="p-3 bg-muted/40 border border-border rounded-xl">
            <div className="font-medium text-foreground mb-1">
              {tipo === 'Assinado' ? 'Já anexado' : 'Versões anteriores (preservadas)'}
            </div>
            {anteriores.map((f) => (
              <div key={f.id} className="text-muted-foreground">
                <span className="font-mono text-foreground">{f.nome}</span> · {f.versao} · {f.usuario} ·{' '}
                {formatDateBR(f.dataUpload)}
              </div>
            ))}
          </div>
        )}
        <label className="block">
          <span className="font-medium text-foreground">Nome do arquivo</span>
          <input
            value={nome}
            onChange={(e) => {
              setNome(e.target.value);
              setErro('');
            }}
            className="mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl font-mono"
          />
        </label>
        <label className="block">
          <span className="font-medium text-foreground">Observação (opcional)</span>
          <textarea
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            rows={2}
            className="mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl"
          />
        </label>
        {erro && (
          <div className="p-3 bg-urgente-suave border border-urgente/30 rounded-xl text-urgente-forte" role="alert">
            {erro}
          </div>
        )}
      </div>
    </Modal>
  );
};
