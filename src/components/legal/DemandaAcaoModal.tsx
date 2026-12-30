import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { DemandaJuridica } from '../../types/estos';
import { Modal } from '../ui/Modal';
import { Botao } from '../ui/Botao';
import { PassagemDeSituacao } from '../ui/PassagemDeSituacao';

export type AcaoDaDemanda = 'avancar' | 'concluir' | 'cancelar';

const CAMPO = 'mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card';
const AREA = 'mt-1 w-full px-3 py-2 text-sm border border-input rounded-xl bg-card';

const TEXTOS: Record<AcaoDaDemanda, { titulo: string; confirmar: string; texto: string; obrigatorio: boolean; falta: string }> = {
  avancar: { titulo: 'Avançar para tratativa', confirmar: 'Avançar para tratativa', texto: 'Observação (opcional)', obrigatorio: false, falta: '' },
  concluir: { titulo: 'Concluir demanda', confirmar: 'Concluir demanda', texto: 'Solução adotada / Descrição da conclusão', obrigatorio: true, falta: 'Informe a solução adotada.' },
  cancelar: { titulo: 'Cancelar demanda', confirmar: 'Cancelar demanda', texto: 'Motivo do cancelamento', obrigatorio: true, falta: 'Informe o motivo.' },
};

// O que a movimentação faz. O fluxo não volta, por isso a pessoa vê a passagem antes de confirmar.
const DESTINO: Partial<Record<AcaoDaDemanda, string>> = { avancar: 'Em tratativa', concluir: 'Concluída', cancelar: 'Cancelada' };

// D-120: movimentações da demanda. Todas ficam no histórico e nenhuma altera o contrato relacionado.
// D-121: sem escolha de situação; cada ação leva só à etapa que lhe cabe. D-134: o responsável muda pela gestão central.
export const DemandaAcaoModal: React.FC<{ demanda: DemandaJuridica; acao: AcaoDaDemanda; onClose: () => void }> = ({
  demanda,
  acao,
  onClose,
}) => {
  const { avancarDemandaParaTratativa, concluirDemanda, cancelarDemanda } = useEstOS();
  const [texto, setTexto] = useState('');
  const [resposta, setResposta] = useState('');
  const [documentoFinal, setDocumentoFinal] = useState('');
  const [erro, setErro] = useState('');
  const t = TEXTOS[acao];
  const destino = DESTINO[acao];

  const confirmar = (e: React.FormEvent) => {
    e.preventDefault();
    if (t.obrigatorio && !texto.trim()) {
      setErro(t.falta);
      return;
    }
    if (acao === 'avancar') avancarDemandaParaTratativa(demanda.id, texto);
    if (acao === 'concluir') concluirDemanda(demanda.id, { solucao: texto, respostaEncaminhada: resposta, documentoFinal });
    if (acao === 'cancelar') cancelarDemanda(demanda.id, texto);
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={t.titulo}
      subtitle={`${demanda.codigo} · ${demanda.assunto}`}
      size="md"
      footer={
        <>
          <Botao variante="contorno" onClick={onClose}>
            Voltar
          </Botao>
          <Botao type="submit" form="acao-da-demanda" variante={acao === 'cancelar' ? 'urgente' : 'principal'}>
            <Check />
            {t.confirmar}
          </Botao>
        </>
      }
    >
      <form id="acao-da-demanda" onSubmit={confirmar} noValidate className="space-y-3.5">
        {destino && <PassagemDeSituacao de={demanda.situacao} para={destino} />}
        <label className="block">
          <span className="text-xs font-medium text-foreground">
            {t.texto} {t.obrigatorio && <span className="text-urgente">*</span>}
          </span>
          <textarea
            rows={3}
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value);
              setErro('');
            }}
            className={AREA}
          />
        </label>
        {acao === 'concluir' && (
          <>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Resposta encaminhada (quando houver)</span>
              <textarea rows={3} value={resposta} onChange={(e) => setResposta(e.target.value)} className={AREA} />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Documento final (quando aplicável)</span>
              <input
                value={documentoFinal}
                onChange={(e) => setDocumentoFinal(e.target.value)}
                placeholder="Ex.: Resposta_Notificacao.pdf"
                className={CAMPO}
              />
              <span className="mt-1 block text-xs text-muted-foreground">Anexo simulado: fica nos documentos da demanda.</span>
            </label>
          </>
        )}
        {/* D-138 */}
        {demanda.solicitacaoId && (
          <p className="text-xs text-muted-foreground">
            {acao === 'avancar' ? 'A observação é interna: o solicitante vê só a mudança de situação.' : 'O solicitante vê estes dados em Solicitações.'}
          </p>
        )}
        {erro && (
          <p className="text-xs text-urgente-forte" role="alert">
            {erro}
          </p>
        )}
      </form>
    </Modal>
  );
};
