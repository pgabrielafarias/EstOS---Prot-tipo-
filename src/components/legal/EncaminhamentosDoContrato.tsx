import React, { useState } from 'react';
import { ArrowRight, Eye } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Contract, EncaminhamentoAosDepartamentos } from '../../types/estos';
import { formatDateTimeBR, getContractDisplayCode } from '../../utils/formatters';
import { Botao } from '../ui/Botao';
import { Modal } from '../ui/Modal';
import { Selo } from '../ui/Selo';
import { Dados } from './BlocosDaDemanda';
import { LinhaDoDocumento } from './DocumentoSimulado';

// D-130: consulta das comunicações enviadas aos departamentos. A janela é a mesma no registro do contrato, no instrumento
// de formalização e na notificação do departamento destinatário.

const Departamentos: React.FC<{ encaminhamento: EncaminhamentoAosDepartamentos }> = ({ encaminhamento }) => (
  <span className="flex flex-wrap gap-1.5">
    {encaminhamento.departamentos.map((d) => (
      <Selo key={d} tom="marca">
        {d}
      </Selo>
    ))}
  </span>
);

export const JanelaDoEncaminhamento: React.FC<{ encaminhamento: EncaminhamentoAosDepartamentos; onClose: () => void }> = ({
  encaminhamento: e,
  onClose,
}) => {
  const { openContract, podeOperarContrato, nav } = useEstOS();
  const contratoAberto = nav.selectedContractId === e.contratoId;
  return (
    <Modal
      open
      onClose={onClose}
      title="Alteração contratual"
      subtitle={`${e.numeroDoContrato} · ${e.instrumento}`}
      size="lg"
      footer={
        <>
          {podeOperarContrato(e.contratoId) && !contratoAberto && (
            <Botao
              variante="contorno"
              onClick={() => {
                onClose();
                openContract(e.contratoId, 'continuidade');
              }}
            >
              Abrir contrato
              <ArrowRight />
            </Botao>
          )}
          <Botao variante="principal" onClick={onClose}>
            Fechar
          </Botao>
        </>
      }
    >
      <div className="space-y-5">
        <Dados
          itens={[
            ['Contrato', e.tituloDoContrato],
            ['Número do contrato', <span className="font-mono">{e.numeroDoContrato}</span>],
            [e.tipoParte === 'Cliente' ? 'Cliente' : 'Fornecedor', e.parte],
            ['Tipo de formalização', `${e.formalizacao} · ${e.instrumento}`],
            ['Data do encaminhamento', formatDateTimeBR(e.data)],
            ['Responsável pelo envio', e.usuario],
            ...(e.origem
              ? ([['Reajuste de origem', [e.origem.reajuste, e.origem.modelo, e.origem.documento].filter(Boolean).join(' · ')]] as Array<
                  [string, React.ReactNode]
                >)
              : []),
            ['Departamentos notificados', <Departamentos encaminhamento={e} />],
          ]}
        />
        <section aria-label="Descrição das alterações e informações aos departamentos" className="space-y-1.5">
          <h3 className="text-xs font-semibold text-foreground">Descrição das alterações e informações aos departamentos</h3>
          <p className="rounded-xl border border-border bg-muted/40 p-3 text-sm leading-relaxed break-words whitespace-pre-line text-foreground">
            {e.descricao}
          </p>
        </section>
        {e.documentos.length > 0 && (
          <section aria-label="Documento de formalização" className="space-y-1.5">
            <h3 className="text-xs font-semibold text-foreground">Documento de formalização</h3>
            <div className="divide-y divide-border/60 rounded-xl border border-border">
              {e.documentos.map((f) => (
                <LinhaDoDocumento key={f.id} arquivo={f} subtitulo={`${e.numeroDoContrato} · ${e.instrumento}`} />
              ))}
            </div>
          </section>
        )}
      </div>
    </Modal>
  );
};

/** Botão que abre a comunicação enviada por um instrumento (termo aditivo ou apostilamento). */
export const VerEncaminhamento: React.FC<{ instrumentoId: string }> = ({ instrumentoId }) => {
  const { encaminhamentos } = useEstOS();
  const [aberto, setAberto] = useState(false);
  const encaminhamento = encaminhamentos.find((e) => e.instrumentoId === instrumentoId);
  if (!encaminhamento) return null;
  return (
    <>
      <Botao variante="contorno" tamanho="pequeno" onClick={() => setAberto(true)}>
        <Eye />
        Ver encaminhamento
      </Botao>
      {aberto && <JanelaDoEncaminhamento encaminhamento={encaminhamento} onClose={() => setAberto(false)} />}
    </>
  );
};

/** Histórico dos encaminhamentos no registro do contrato, com a origem de cada um. */
export const EncaminhamentosDoContrato: React.FC<{ contract: Contract }> = ({ contract }) => {
  const { encaminhamentos } = useEstOS();
  const doContrato = encaminhamentos.filter((e) => e.contratoId === contract.id);
  return (
    <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
      <div className="px-5 py-3.5 border-b border-border">
        <h2 className="text-sm font-semibold text-foreground">Encaminhamentos aos departamentos</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Comunicações das alterações formalizadas por termo aditivo ou apostilamento. São só informativas: os departamentos
          não aprovam.
        </p>
      </div>
      {doContrato.length === 0 ? (
        <div className="p-6 text-center text-xs text-muted-foreground">Nenhum encaminhamento enviado aos departamentos.</div>
      ) : (
        <ul className="divide-y divide-border">
          {doContrato.map((e) => (
            <li key={e.id} className="px-5 py-3.5 flex flex-wrap items-start justify-between gap-3 text-xs">
              <div className="min-w-0 flex-1 basis-64 space-y-1.5">
                <div className="text-sm font-semibold text-foreground">{e.instrumento}</div>
                <div className="text-muted-foreground">
                  {[getContractDisplayCode(contract), e.origem?.reajuste, e.origem?.modelo, e.instrumento, 'Encaminhamento']
                    .filter(Boolean)
                    .join(' → ')}
                </div>
                <div className="text-muted-foreground tabular-nums">
                  Enviado em {formatDateTimeBR(e.data)} por {e.usuario}
                </div>
                <Departamentos encaminhamento={e} />
              </div>
              <VerEncaminhamento instrumentoId={e.instrumentoId} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
