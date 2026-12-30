import React, { useState } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { AttachmentFile, DemandaJuridica, ResultadoDaValidacao } from '../../types/estos';
import { CATEGORIAS_DA_DEMANDA, versaoDoArquivo } from '../../utils/demandasJuridicas';
import { EFEITO_DA_DECISAO, nomeDaMinuta } from '../../utils/validacaoDeMinuta';
import { Botao } from '../ui/Botao';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';
import { DocumentosDoPreCadastro } from './DocumentosDoPreCadastro';

// O que o Jurídico produz: as categorias da demanda, sem as de documentos recebidos
const DOCUMENTOS_PRODUZIDOS = CATEGORIAS_DA_DEMANDA.filter((c) => c !== 'Notificação recebida' && c !== 'E-mail');

const TEXTOS: Record<ResultadoDaValidacao, { titulo: string; campo: string; falta: string; efeito: string }> = {
  Aprovada: {
    titulo: 'Aprovar minuta',
    campo: 'Descrição ou observação da aprovação',
    falta: 'Descreva a aprovação.',
    efeito: 'A assinatura e a formalização continuam com Suprimentos.',
  },
  Reprovada: {
    titulo: 'Reprovar minuta',
    campo: 'Motivo da reprovação e ajustes necessários',
    falta: 'Informe o motivo da reprovação e os ajustes necessários.',
    efeito: 'Suprimentos negocia com o fornecedor. A nova versão chega em outra demanda; esta não é retomada.',
  },
};

// D-124: aprovar ou reprovar encerra a demanda e muda, na mesma ação, a situação do contrato.
export const DecisaoDaMinutaModal: React.FC<{
  demanda: DemandaJuridica;
  resultado: ResultadoDaValidacao;
  onClose: () => void;
}> = ({ demanda, resultado, onClose }) => {
  const { currentUser, contratoDaDemanda, decidirValidacaoDaMinuta } = useEstOS();
  const [justificativa, setJustificativa] = useState('');
  const [documentos, setDocumentos] = useState<AttachmentFile[]>([]);
  const [falta, setFalta] = useState(false);
  const contrato = contratoDaDemanda(demanda);
  const t = TEXTOS[resultado];
  const efeito = EFEITO_DA_DECISAO[resultado];

  const confirmar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!justificativa.trim()) {
      setFalta(true);
      return;
    }
    if (decidirValidacaoDaMinuta(demanda.id, { resultado, justificativa, documentos })) onClose();
  };

  if (!demanda.validacao) return null;
  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={t.titulo}
      subtitle={`${demanda.codigo} · ${nomeDaMinuta(demanda.validacao, contrato)}`}
      footer={
        <>
          <Botao variante="contorno" onClick={onClose}>
            Voltar
          </Botao>
          <Botao type="submit" form="decisao-da-minuta" variante={resultado === 'Reprovada' ? 'urgente' : 'principal'}>
            {resultado === 'Reprovada' ? <X /> : <Check />}
            {t.titulo}
          </Botao>
        </>
      }
    >
      <form id="decisao-da-minuta" onSubmit={confirmar} noValidate className="space-y-5">
        <div className="space-y-2 rounded-2xl border border-border bg-muted/40 p-3.5 text-xs text-muted-foreground">
          {(
            [
              ['Demanda', demanda.situacao, efeito.demanda],
              ['Contrato', contrato?.situacao, efeito.contrato],
            ] as const
          ).map(
            ([rotulo, antes, depois]) =>
              antes && (
                <div key={rotulo} className="flex flex-wrap items-center gap-2">
                  <span className="w-16">{rotulo}</span>
                  <StatusBadge status={antes} />
                  <ArrowRight className="size-3.5" aria-label="passa para" />
                  <StatusBadge status={depois} />
                </div>
              )
          )}
          <p>{t.efeito} Depois de confirmar, não é possível voltar.</p>
        </div>
        <label className="block">
          <span className="text-xs font-medium text-foreground">
            {t.campo} <span className="text-urgente">*</span>
          </span>
          <textarea
            rows={4}
            value={justificativa}
            onChange={(e) => {
              setJustificativa(e.target.value);
              setFalta(false);
            }}
            aria-invalid={falta}
            className={`mt-1 w-full rounded-xl border bg-card px-3 py-2 text-sm ${falta ? 'border-urgente' : 'border-input'}`}
          />
          {falta && (
            <span className="mt-1 block text-xs text-urgente-forte" role="alert">
              {t.falta}
            </span>
          )}
        </label>
        <DocumentosDoPreCadastro
          vinculados={[]}
          novos={documentos}
          onChange={setDocumentos}
          usuario={currentUser.nome}
          categorias={DOCUMENTOS_PRODUZIDOS}
          titulo="Documentos do Jurídico (opcional)"
          ajuda="Parecer, minuta comentada e outros. Ficam na demanda, disponíveis para Suprimentos."
          exemplo="Ex.: Parecer_Minuta.pdf"
          versaoDe={(arquivos, nome) => versaoDoArquivo([...demanda.arquivos, ...arquivos], nome)}
        />
      </form>
    </Modal>
  );
};
