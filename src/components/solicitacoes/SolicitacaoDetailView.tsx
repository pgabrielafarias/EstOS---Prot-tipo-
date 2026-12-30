import React, { useState } from 'react';
import { Ban, Info, MessageCircleQuestion, SearchX } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { solicitacaoEncerrada, telaDeControle } from '../../utils/controleDasSolicitacoes';
import { formatDateBR, formatDateTimeBR, rotuloDaEmpresa } from '../../utils/formatters';
import { rotuloDoResponsavel } from '../../utils/responsavelIndividual';
import { arquivosDoEvento } from '../../utils/solicitacoes';
import { Dados, LinhaDoTempo } from '../legal/BlocosDaDemanda';
import { LinksDosDocumentos } from '../legal/DocumentoSimulado';
import { SeloDePrioridade } from '../legal/SinaisDaDemanda';
import { Cabecalho } from '../layout/Cabecalho';
import { Botao } from '../ui/Botao';
import { EstadoVazio } from '../ui/EstadoVazio';
import { StatusBadge } from '../ui/StatusBadge';
import { EscreverNaConversa, ListaDeDocumentos, MensagensDaSolicitacao, RespostasDaSolicitacao } from './BlocosDaSolicitacao';
import { CancelarSolicitacaoModal } from './CancelarSolicitacaoModal';

const CARTAO = 'bg-card border border-border rounded-3xl shadow-cartao p-5 space-y-4';
const TITULO = 'text-sm font-semibold text-foreground';

// D-138: acompanhamento da solicitação por quem a cadastrou. A situação, o responsável, o prazo e as movimentações são lidos do
// registro do departamento; o solicitante não precisa abrir o módulo dele.
export const SolicitacaoDetailView: React.FC<{ solicitacaoId: string }> = ({ solicitacaoId }) => {
  const { solicitacoes, navigateTo, responderSolicitacao } = useEstOS();
  const [cancelando, setCancelando] = useState(false);
  const s = solicitacoes.find((x) => x.id === solicitacaoId);
  const voltar = () => navigateTo('solicitacoes');

  if (!s) {
    return (
      <EstadoVazio
        icone={SearchX}
        titulo="Solicitação não encontrada"
        descricao="Só quem cadastrou a solicitação pode consultá-la."
        acao={
          <Botao variante="contorno" onClick={voltar}>
            Voltar para Solicitações
          </Botao>
        }
      />
    );
  }

  const { formulario: f, andamento, pedido } = s;
  const aberta = !solicitacaoEncerrada(s.situacao);
  const conclusao = andamento?.conclusao;
  const documentoFinal = conclusao && andamento.arquivos.find((a) => a.id === conclusao.documentoFinalId);

  // Primeiro da página só quando há um pedido a responder
  const mensagens = (
    <section className={CARTAO} aria-label="Mensagens com o departamento">
      <h2 className={TITULO}>Mensagens com o departamento</h2>
      {aberta && (
        <EscreverNaConversa
          key={pedido?.id}
          rotulo={pedido ? 'Sua resposta' : 'Novo comentário'}
          ajuda={
            !andamento
              ? 'Fica registrado na solicitação até o departamento poder atendê-la.'
              : pedido
              ? 'O departamento recebe a resposta e os documentos no mesmo processo.'
              : 'Para completar o pedido ou enviar mais documentos.'
          }
          acoes={[
            {
              rotulo: pedido ? 'Enviar informações' : 'Enviar comentário',
              enviar: (texto, anexos) => responderSolicitacao(s.id, texto, anexos),
            },
          ]}
        />
      )}
      <MensagensDaSolicitacao solicitacao={s} />
    </section>
  );

  return (
    <div className="entrada-em-cascata space-y-6">
      <Cabecalho
        voltar={{ rotulo: 'Solicitações', aoVoltar: voltar }}
        titulo={s.assunto}
        aoLadoDoTitulo={<StatusBadge status={s.situacao} />}
        descricao={
          <>
            <span className="font-mono font-semibold text-foreground">{s.codigo}</span>
            <span aria-hidden="true">·</span>
            <span>{f.departamento}</span>
            <span aria-hidden="true">·</span>
            <span>{f.tipo}</span>
          </>
        }
        acoes={
          // D-139
          aberta && (
            <Botao variante="contorno" onClick={() => setCancelando(true)}>
              <Ban />
              <span>
                Cancelar<span className="max-sm:sr-only"> solicitação</span>
              </span>
            </Botao>
          )
        }
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <div className="min-w-0 space-y-5 lg:col-span-2">
          {pedido && (
            <section
              aria-label="Informações solicitadas"
              className="flex items-start gap-3 rounded-3xl border border-atencao/40 bg-atencao-suave p-5"
            >
              <MessageCircleQuestion className="mt-0.5 size-5 shrink-0 text-atencao-forte" aria-hidden="true" />
              <div className="min-w-0 space-y-1">
                <h2 className={TITULO}>{f.departamento}: informações pedidas a você</h2>
                <p className="text-sm leading-relaxed break-words whitespace-pre-line text-foreground">{pedido.detalhe}</p>
                <LinksDosDocumentos arquivos={arquivosDoEvento(s.arquivos, pedido)} subtitulo={`${s.codigo} · informações pedidas`} />
                <p className="text-xs text-muted-foreground tabular-nums">
                  {pedido.usuario} · {formatDateTimeBR(pedido.data)}
                </p>
              </div>
            </section>
          )}

          {pedido && mensagens}

          <section className={CARTAO} aria-label="Identificação">
            <h2 className={TITULO}>Identificação</h2>
            <Dados
              colunas="sm:grid-cols-2 lg:grid-cols-3"
              itens={[
                ['Código', <span className="font-mono">{s.codigo}</span>],
                ['Assunto', s.assunto],
                ['Tipo de solicitação', f.tipo],
                ['Departamento destinatário', f.departamento],
                ['Solicitante', `${s.solicitanteNome} · ${s.solicitanteArea}`],
                ['Data de cadastro', formatDateTimeBR(s.criadaEm)],
                ['Prioridade solicitada', s.prioridade && <SeloDePrioridade prioridade={s.prioridade} />],
                ['Prazo solicitado', s.prazo && formatDateBR(s.prazo)],
                ['Empresa', s.empresa && rotuloDaEmpresa(s.empresa)],
                ['Unidade operacional', s.unidade],
              ]}
            />
          </section>

          <section className={CARTAO} aria-label="Informações enviadas">
            <h2 className={TITULO}>Informações enviadas</h2>
            <RespostasDaSolicitacao solicitacao={s} />
            <div className="border-t border-border/60 pt-4">
              <ListaDeDocumentos titulo="Documentos da solicitação" arquivos={s.arquivos} subtitulo={`${s.codigo} · ${s.assunto}`} />
            </div>
          </section>

          {!pedido && mensagens}
        </div>

        <div className="min-w-0 space-y-5">
          <section className={CARTAO} aria-label="Acompanhamento">
            <h2 className={TITULO}>Acompanhamento</h2>
            <Dados
              colunas="grid-cols-2 [&>div:first-child]:col-span-2"
              itens={[
                ['Situação', <StatusBadge status={s.situacao} />],
                ['Responsável', rotuloDoResponsavel(andamento?.responsavel)],
                ['Etapa no departamento', andamento?.situacaoNoDepartamento ?? 'Não iniciada'],
                ['Prazo do atendimento', andamento?.prazo ? formatDateBR(andamento.prazo) : 'Não definido'],
                ['Prioridade no atendimento', andamento?.prioridade ? <SeloDePrioridade prioridade={andamento.prioridade} /> : 'Não definida'],
                ['Registro do departamento', andamento ? <span className="font-mono">{andamento.codigo}</span> : 'Ainda não há'],
              ]}
            />
            {aberta && !telaDeControle(f.departamento) && (
              <p className="flex items-start gap-2 rounded-xl border border-border bg-muted/50 p-3 text-xs text-muted-foreground">
                <Info className="size-4 shrink-0" aria-hidden="true" />
                {f.departamento} ainda não tem tela de controle de solicitações no EstOS. A solicitação está registrada e continua pendente.
              </p>
            )}
            {conclusao && (
              <div className="border-t border-border/60 pt-4">
                <Dados
                  colunas=""
                  itens={[
                    ['Solução', <span className="whitespace-pre-line">{conclusao.solucao}</span>],
                    ...(conclusao.respostaEncaminhada
                      ? [['Resposta', <span className="whitespace-pre-line">{conclusao.respostaEncaminhada}</span>] as [string, React.ReactNode]]
                      : []),
                    ...(documentoFinal ? [['Documento final', documentoFinal.nome] as [string, React.ReactNode]] : []),
                    ['Concluída por', `${conclusao.usuario} · ${formatDateTimeBR(conclusao.data)}`],
                  ]}
                />
              </div>
            )}
            {andamento && andamento.arquivos.length > 0 && (
              <div className="border-t border-border/60 pt-4">
                <ListaDeDocumentos
                  titulo="Documentos do departamento"
                  arquivos={andamento.arquivos}
                  subtitulo={`${s.codigo} · ${andamento.codigo}`}
                />
              </div>
            )}
          </section>

          <section className={CARTAO} aria-label="Histórico">
            <LinhaDoTempo titulo="Histórico" eventos={s.movimentos} vazio="Nenhuma movimentação." />
          </section>
        </div>
      </div>

      {cancelando && <CancelarSolicitacaoModal solicitacao={s} onClose={() => setCancelando(false)} />}
    </div>
  );
};
