import React, { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { DemandaJuridica } from '../../types/estos';
import { Modal } from '../ui/Modal';
import { Botao } from '../ui/Botao';
import { StatusBadge } from '../ui/StatusBadge';

export type AcaoDaDemanda = 'avancar' | 'responsavel' | 'concluir' | 'cancelar';

const CAMPO = 'mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card';
const AREA = 'mt-1 w-full px-3 py-2 text-sm border border-input rounded-xl bg-card';

const TEXTOS: Record<AcaoDaDemanda, { titulo: string; confirmar: string; texto: string; obrigatorio: boolean; falta: string }> = {
  avancar: { titulo: 'Avançar para tratativa', confirmar: 'Avançar para tratativa', texto: 'Observação (opcional)', obrigatorio: false, falta: '' },
  responsavel: { titulo: 'Trocar responsável', confirmar: 'Atribuir', texto: 'Motivo (opcional)', obrigatorio: false, falta: 'Selecione o novo responsável.' },
  concluir: { titulo: 'Concluir demanda', confirmar: 'Concluir demanda', texto: 'Solução adotada / Descrição da conclusão', obrigatorio: true, falta: 'Informe a solução adotada.' },
  cancelar: { titulo: 'Cancelar demanda', confirmar: 'Cancelar demanda', texto: 'Motivo do cancelamento', obrigatorio: true, falta: 'Informe o motivo.' },
};

// O que a movimentação faz. O fluxo não volta, por isso a pessoa vê a passagem antes de confirmar.
const DESTINO: Partial<Record<AcaoDaDemanda, string>> = { avancar: 'Em tratativa', concluir: 'Concluída', cancelar: 'Cancelada' };

// D-120: movimentações da demanda. Todas ficam no histórico e nenhuma altera o contrato relacionado.
// D-121: sem escolha de situação; cada ação leva só à etapa que lhe cabe.
export const DemandaAcaoModal: React.FC<{ demanda: DemandaJuridica; acao: AcaoDaDemanda; onClose: () => void }> = ({
  demanda,
  acao,
  onClose,
}) => {
  const { users, avancarDemandaParaTratativa, atribuirDemanda, concluirDemanda, cancelarDemanda } = useEstOS();
  const [responsavel, setResponsavel] = useState('');
  const [texto, setTexto] = useState('');
  const [resposta, setResposta] = useState('');
  const [documentoFinal, setDocumentoFinal] = useState('');
  const [erro, setErro] = useState('');
  const t = TEXTOS[acao];
  const destino = DESTINO[acao];

  const confirmar = (e: React.FormEvent) => {
    e.preventDefault();
    if ((acao === 'responsavel' && !responsavel) || (t.obrigatorio && !texto.trim())) {
      setErro(t.falta);
      return;
    }
    if (acao === 'avancar') avancarDemandaParaTratativa(demanda.id, texto);
    if (acao === 'responsavel') atribuirDemanda(demanda.id, responsavel, texto);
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
        {destino && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <StatusBadge status={demanda.situacao} />
            <ArrowRight className="size-3.5" aria-label="passa para" />
            <StatusBadge status={destino} />
            <span>Depois de confirmar, não é possível voltar.</span>
          </div>
        )}
        {acao === 'responsavel' && (
          <label className="block">
            <span className="text-xs font-medium text-foreground">
              Novo responsável <span className="text-urgente">*</span>
            </span>
            <select
              value={responsavel}
              onChange={(e) => {
                setResponsavel(e.target.value);
                setErro('');
              }}
              className={CAMPO}
            >
              <option value="">Selecione</option>
              {users
                .filter((u) => u.area === 'Jurídico' && u.nome !== demanda.responsavel)
                .map((u) => (
                  <option key={u.id} value={u.nome}>
                    {u.nome}
                  </option>
                ))}
            </select>
            <span className="mt-1 block text-xs text-muted-foreground">Responsável atual: {demanda.responsavel}</span>
          </label>
        )}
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
        {erro && (
          <p className="text-xs text-urgente-forte" role="alert">
            {erro}
          </p>
        )}
      </form>
    </Modal>
  );
};
