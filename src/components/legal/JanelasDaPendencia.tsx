import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { AnexoSelecionado, ContractComplementaryPending } from '../../types/estos';
import { formatDateBR, formatDateTimeBR } from '../../utils/formatters';
import { departamentoDaPendencia, situacaoDaPendencia } from '../../utils/pendenciasDoContrato';
import { Botao } from '../ui/Botao';
import { Modal } from '../ui/Modal';
import { ResponsavelDaAtividade } from '../atividades/AtribuicaoDaAtividade';
import { chaveDaPendencia } from '../../utils/minhasAtividades';
import { AnexosDaResposta } from './AnexosDoRegistro';
import { Dados } from './BlocosDaDemanda';
import { LinhaDoDocumento } from './DocumentoSimulado';

// D-107 e D-133: resposta e consulta da pendência do contrato, as mesmas janelas no registro do contrato e em Minhas
// Atividades.

export const CAMPO = 'mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl bg-card';

export const Erro: React.FC<{ texto: string }> = ({ texto }) =>
  texto ? (
    <div className="p-3 bg-urgente-suave border border-urgente/30 rounded-xl text-urgente-forte" role="alert">
      {texto}
    </div>
  ) : null;

export const ConcluirPendenciaModal: React.FC<{
  contratoId: string;
  pendencia: ContractComplementaryPending;
  /** Dados mostrados a quem responde fora do registro do contrato. */
  dados?: Array<[string, React.ReactNode]>;
  onClose: () => void;
}> = ({ contratoId, pendencia: p, dados, onClose }) => {
  const { concluirPendenciaDoContrato } = useEstOS();
  const [resposta, setResposta] = useState('');
  const [anexos, setAnexos] = useState<AnexoSelecionado[]>([]);
  const [erro, setErro] = useState('');
  const salvar = () => {
    const falha = concluirPendenciaDoContrato(contratoId, p.id, resposta, anexos);
    if (falha) setErro(falha);
    else onClose();
  };
  return (
    <Modal
      open
      onClose={onClose}
      title="Concluir pendência"
      subtitle={`${departamentoDaPendencia(p)} · ${p.descricao}`}
      size="md"
      footer={
        <>
          <Botao variante="contorno" onClick={onClose}>
            Cancelar
          </Botao>
          <Botao variante="principal" onClick={salvar}>
            <Check />
            Concluir pendência
          </Botao>
        </>
      }
    >
      <div className="space-y-3 text-xs">
        {dados && <Dados itens={dados} />}
        <label className="block">
          <span className="font-medium text-foreground">Resposta ou tratativa realizada (obrigatória)</span>
          <textarea
            value={resposta}
            onChange={(e) => {
              setResposta(e.target.value);
              setErro('');
            }}
            rows={3}
            className={CAMPO}
          />
        </label>
        <AnexosDaResposta anexos={anexos} onChange={setAnexos} subtitulo={p.descricao} />
        {p.atividadeId && (
          <p className="text-muted-foreground">A atividade do Comercial no CRM também será concluída com esta resposta.</p>
        )}
        <Erro texto={erro} />
      </div>
    </Modal>
  );
};

export const DetalhesDaPendenciaModal: React.FC<{ pendencia: ContractComplementaryPending; onClose: () => void }> = ({
  pendencia: p,
  onClose,
}) => (
  <Modal
    open
    onClose={onClose}
    title="Detalhes da pendência"
    subtitle={p.descricao}
    size="md"
    footer={
      <Botao variante="contorno" onClick={onClose}>
        Fechar
      </Botao>
    }
  >
    <div className="space-y-4 text-xs">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
        {[
          ['Departamento destinatário', departamentoDaPendencia(p)],
          ['Responsável pela tratativa', <ResponsavelDaAtividade chave={chaveDaPendencia(p)} nome={p.responsavel} detalhe />],
          ['Abertura', `${formatDateTimeBR(p.data)} · ${p.usuario}`],
          ['Status', situacaoDaPendencia(p)],
          ['Prazo original', p.prazoOriginal ? formatDateBR(p.prazoOriginal) : 'Não definido'],
          ['Prazo atual', p.prazoResposta ? formatDateBR(p.prazoResposta) : 'Não definido'],
          ['Conclusão', p.resolvida && p.respondidaEm ? `${formatDateTimeBR(p.respondidaEm)}${p.respondidaPor ? ` · ${p.respondidaPor}` : ''}` : '—'],
          ['Resposta ou solução', p.resposta || '—'],
        ].map(([rotulo, valor]) => (
          <div key={String(rotulo)}>
            <dt className="text-muted-foreground">{rotulo}</dt>
            <dd className="font-medium text-foreground mt-0.5">{valor}</dd>
          </div>
        ))}
      </dl>
      {p.anexos && p.anexos.length > 0 && (
        <section aria-label="Documentos da resposta">
          <div className="font-medium text-foreground mb-1">Documentos da resposta</div>
          <div className="divide-y divide-border/60 rounded-xl border border-border">
            {p.anexos.map((f) => (
              <LinhaDoDocumento key={f.id} arquivo={f} subtitulo={p.descricao} />
            ))}
          </div>
        </section>
      )}
      <div>
        <div className="font-medium text-foreground mb-1">Histórico da pendência</div>
        {(p.historico || []).length === 0 ? (
          <p className="text-muted-foreground">Registro anterior ao histórico por pendência; as movimentações estão no histórico do contrato.</p>
        ) : (
          <div className="divide-y divide-border/60">
            {(p.historico || []).map((e) => (
              <div key={e.id} className="py-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-medium text-foreground">{e.acao}</span>
                  <span className="text-muted-foreground/70 tabular-nums">
                    {e.usuario} · {formatDateTimeBR(e.data)}
                  </span>
                </div>
                {e.detalhe && <div className="break-words whitespace-pre-line text-muted-foreground">{e.detalhe}</div>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  </Modal>
);
