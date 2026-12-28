import React, { useState } from 'react';
import { ArrowRight, Ban, Check, FileText, Info, Pencil, Play, Plus, UserCheck } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { DemandaJuridica, TipoDeAcompanhamento } from '../../types/estos';
import { formatDateTimeBR, rotuloDaEmpresa } from '../../utils/formatters';
import {
  CATEGORIAS_DA_DEMANDA,
  demandaEncerrada,
  etapasDaDemanda,
  TIPOS_DE_ACOMPANHAMENTO,
  versaoDoArquivo,
} from '../../utils/demandasJuridicas';
import { Cabecalho } from '../layout/Cabecalho';
import { Botao } from '../ui/Botao';
import { CaminhoDeEtapas } from '../ui/CaminhoDeEtapas';
import { EstadoVazio } from '../ui/EstadoVazio';
import { Selo } from '../ui/Selo';
import { StatusBadge } from '../ui/StatusBadge';
import { ResumoDoContrato } from './ContratoDaDemanda';
import { AcaoDaDemanda, DemandaAcaoModal } from './DemandaAcaoModal';
import { DemandaFormModal } from './DemandaFormModal';
import { DocumentosDoPreCadastro } from './DocumentosDoPreCadastro';
import { PrazoDaDemanda, SeloDePrioridade } from './SinaisDaDemanda';

const CARTAO = 'bg-card border border-border rounded-3xl shadow-cartao p-5 space-y-4';

const Dados: React.FC<{ itens: Array<[string, React.ReactNode]>; colunas?: string }> = ({ itens, colunas = 'sm:grid-cols-2' }) => (
  <dl className={`grid grid-cols-1 gap-x-4 gap-y-3 text-xs ${colunas}`}>
    {itens.map(([rotulo, valor]) => (
      <div key={rotulo} className="min-w-0">
        <dt className="text-muted-foreground">{rotulo}</dt>
        <dd className="mt-0.5 font-medium break-words text-foreground">{valor || 'Não informado'}</dd>
      </div>
    ))}
  </dl>
);

// Comentários e atualizações durante a tratativa: cada registro entra no histórico e não é editado nem excluído.
const NovoRegistro: React.FC<{ demanda: DemandaJuridica }> = ({ demanda }) => {
  const { registrarNaDemanda } = useEstOS();
  const [tipo, setTipo] = useState<TipoDeAcompanhamento>('Observação interna');
  const [texto, setTexto] = useState('');
  const [falta, setFalta] = useState(false);

  const incluir = (e: React.FormEvent) => {
    e.preventDefault();
    if (!texto.trim()) {
      setFalta(true);
      return;
    }
    registrarNaDemanda(demanda.id, tipo, texto);
    setTexto('');
  };

  return (
    <form onSubmit={incluir} noValidate className="space-y-2.5 rounded-2xl border border-border bg-muted/40 p-3.5">
      <label className="block">
        <span className="text-xs font-medium text-foreground">Tipo de registro</span>
        <select
          value={tipo}
          onChange={(e) => setTipo(e.target.value as TipoDeAcompanhamento)}
          className="mt-1 h-10 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm"
        >
          {TIPOS_DE_ACOMPANHAMENTO.map((t) => (
            <option key={t.tipo} value={t.tipo}>
              {t.rotulo}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="text-xs font-medium text-foreground">Comentário ou atualização</span>
        <textarea
          rows={3}
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setFalta(false);
          }}
          aria-invalid={falta}
          placeholder="Ex.: aguardando resposta do órgão público"
          className={`mt-1 w-full rounded-xl border bg-card px-3 py-2 text-sm ${falta ? 'border-urgente' : 'border-input'}`}
        />
      </label>
      <div className="flex items-center justify-between gap-3">
        {falta ? (
          <span className="text-xs text-urgente-forte" role="alert">
            Descreva o registro.
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">Não muda a situação da demanda.</span>
        )}
        <Botao type="submit" tamanho="pequeno">
          <Plus />
          Registrar
        </Botao>
      </div>
    </form>
  );
};

const Historico: React.FC<{ demanda: DemandaJuridica }> = ({ demanda }) => (
  <ol className="space-y-4" aria-label="Histórico da demanda">
    {demanda.historico.map((e, i) => (
      <li key={e.id} className="relative pl-5">
        <span
          className={`absolute top-1.5 left-0 size-2 rounded-full ${e.situacao ? 'bg-primary' : 'bg-muted-foreground/40'}`}
          aria-hidden="true"
        />
        {i < demanda.historico.length - 1 && (
          <span className="absolute top-4 -bottom-4 left-[3px] w-px bg-border" aria-hidden="true" />
        )}
        <div className="text-xs font-medium break-words text-foreground">{e.acao}</div>
        <div className="text-xs text-muted-foreground tabular-nums">
          {e.usuario} · {formatDateTimeBR(e.data)}
        </div>
        {e.detalhe && <p className="mt-1 text-xs leading-relaxed break-words whitespace-pre-line text-foreground">{e.detalhe}</p>}
      </li>
    ))}
  </ol>
);

// D-120: registro individual da demanda, com fluxo, prazo, responsável, documentos e histórico próprios.
export const DemandaDetailView: React.FC<{ demandaId: string }> = ({ demandaId }) => {
  const { demandas, contracts, currentUser, navigateTo, openContract, anexarNaDemanda, iniciarTratativaDaDemanda } = useEstOS();
  const [acao, setAcao] = useState<AcaoDaDemanda | null>(null);
  const [editando, setEditando] = useState(false);
  const demanda = demandas.find((d) => d.id === demandaId);

  if (!demanda) {
    return (
      <EstadoVazio
        icone={FileText}
        titulo="Demanda não encontrada"
        acao={
          <Botao variante="contorno" onClick={() => navigateTo('juridico-demandas')}>
            Voltar para Demandas Jurídicas
          </Botao>
        }
      />
    );
  }

  const encerrada = demandaEncerrada(demanda);
  const contrato = demanda.contratoId ? contracts.find((c) => c.id === demanda.contratoId) : undefined;
  const { conclusao } = demanda;
  const documentoFinal = conclusao && demanda.arquivos.find((a) => a.id === conclusao.documentoFinalId);

  return (
    <div className="entrada-em-cascata space-y-6">
      <Cabecalho
        voltar={{ rotulo: 'Demandas Jurídicas', aoVoltar: () => navigateTo('juridico-demandas') }}
        titulo={demanda.assunto}
        aoLadoDoTitulo={<StatusBadge status={demanda.situacao} />}
        descricao={
          <>
            <span className="font-mono font-semibold text-foreground">{demanda.codigo}</span>
            <span aria-hidden="true">·</span>
            <span>{demanda.tipo}</span>
            <span aria-hidden="true">·</span>
            <span>{demanda.empresa && rotuloDaEmpresa(demanda.empresa)}</span>
            {demanda.unidade && (
              <>
                <span aria-hidden="true">·</span>
                <span>{demanda.unidade}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>
              Responsável: <strong className="font-medium text-foreground">{demanda.responsavel}</strong>
            </span>
          </>
        }
        acoes={
          // D-121: só a próxima movimentação do fluxo; encerrada, o registro fica para consulta
          !encerrada && (
            <>
              <Botao variante="contorno" onClick={() => setAcao('cancelar')}>
                <Ban />
                <span>
                  Cancelar<span className="max-sm:sr-only"> demanda</span>
                </span>
              </Botao>
              {demanda.situacao === 'Pendente' && (
                <Botao variante="laranja" tamanho="grande" onClick={() => iniciarTratativaDaDemanda(demanda.id)}>
                  <Play />
                  Iniciar tratativa
                </Botao>
              )}
              {demanda.situacao === 'Em análise' && (
                <Botao variante="laranja" tamanho="grande" onClick={() => setAcao('avancar')}>
                  <ArrowRight />
                  Avançar para tratativa
                </Botao>
              )}
              {demanda.situacao === 'Em tratativa' && (
                <Botao variante="laranja" tamanho="grande" onClick={() => setAcao('concluir')}>
                  <Check />
                  Concluir demanda
                </Botao>
              )}
            </>
          )
        }
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <div className="min-w-0 space-y-5 lg:col-span-2">
          <section className={CARTAO} aria-label="Situação da demanda">
            <h2 className="text-sm font-semibold text-foreground">Situação da demanda</h2>
            <CaminhoDeEtapas rotulo="Etapas da demanda" etapas={etapasDaDemanda(demanda)} />
            {demanda.situacao === 'Cancelada' && (
              <p className="flex items-start gap-2 rounded-lg border border-border bg-muted/50 p-3 text-xs text-muted-foreground">
                <Info className="size-4 shrink-0" />
                Demanda cancelada. O motivo está no histórico.
              </p>
            )}
          </section>

          {conclusao && (
            <section className={CARTAO} aria-label="Conclusão">
              <h2 className="text-sm font-semibold text-foreground">Conclusão</h2>
              <Dados
                itens={[
                  ['Solução adotada', <span className="whitespace-pre-line">{conclusao.solucao}</span>],
                  ['Resposta encaminhada', conclusao.respostaEncaminhada && <span className="whitespace-pre-line">{conclusao.respostaEncaminhada}</span>],
                  ['Documento final', documentoFinal?.nome],
                  ['Concluída por', `${conclusao.usuario} · ${formatDateTimeBR(conclusao.data)}`],
                ]}
              />
            </section>
          )}

          <section className={CARTAO} aria-label="Solicitação">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">Solicitação</h2>
              {!encerrada && (
                <Botao variante="contorno" tamanho="pequeno" onClick={() => setEditando(true)}>
                  <Pencil />
                  Editar dados
                </Botao>
              )}
            </div>
            <p className="text-sm leading-relaxed break-words whitespace-pre-line text-foreground">{demanda.descricao}</p>
            <div className="border-t border-border/60 pt-4">
              <Dados
                colunas="sm:grid-cols-2 lg:grid-cols-3"
                itens={[
                  ['Empresa', demanda.empresa && rotuloDaEmpresa(demanda.empresa)],
                  ['Unidade operacional', demanda.unidade || 'Não se aplica'],
                  ['Departamento solicitante', demanda.departamento],
                  ['Solicitante', demanda.solicitanteNome],
                  ['Cargo ou função', demanda.solicitanteCargo],
                  ['Contato', demanda.solicitanteContato],
                  ['Canal de recebimento', demanda.canal],
                  ['Recebida em', formatDateTimeBR(demanda.recebidaEm)],
                  ['Cadastrada por', `${demanda.criadaPor} · ${formatDateTimeBR(demanda.criadaEm)}`],
                ]}
              />
            </div>
          </section>

          <div className={CARTAO}>
            <DocumentosDoPreCadastro
              vinculados={demanda.arquivos}
              novos={[]}
              onChange={([novo]) => novo && anexarNaDemanda(demanda.id, { nome: novo.nome, categoria: novo.categoria })}
              usuario={currentUser.nome}
              categorias={CATEGORIAS_DA_DEMANDA}
              titulo={`Documentos da demanda (${demanda.arquivos.length})`}
              ajuda="Anexo simulado. O mesmo nome de arquivo entra como nova versão, sem substituir a anterior."
              exemplo="Ex.: Resposta_da_Operacao.pdf"
              versaoDe={versaoDoArquivo}
              somenteConsulta={encerrada}
            />
          </div>
        </div>

        <div className="min-w-0 space-y-5">
          <section className={CARTAO} aria-label="Prazo e responsabilidade">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">Prazo e responsabilidade</h2>
              <SeloDePrioridade prioridade={demanda.prioridade} />
            </div>
            <Dados
              colunas="grid-cols-2"
              itens={[
                ['Prazo para atendimento', <PrazoDaDemanda demanda={demanda} />],
                ['Responsável jurídico', demanda.responsavel],
                ['Atribuída em', formatDateTimeBR(demanda.atribuidaEm)],
              ]}
            />
            {!encerrada && (
              <Botao variante="contorno" tamanho="pequeno" onClick={() => setAcao('responsavel')}>
                <UserCheck />
                Trocar responsável
              </Botao>
            )}
          </section>

          <section className={CARTAO} aria-label="Contrato relacionado">
            <h2 className="text-sm font-semibold text-foreground">Contrato relacionado</h2>
            {contrato ? (
              <>
                <ResumoDoContrato contrato={contrato} />
                <Botao variante="contorno" tamanho="pequeno" onClick={() => openContract(contrato.id, 'demandas')}>
                  <ArrowRight />
                  Abrir contrato
                </Botao>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">
                Sem contrato relacionado.{!encerrada && ' O vínculo pode ser incluído em "Editar dados".'}
              </p>
            )}
          </section>

          <section className={CARTAO} aria-label="Histórico e acompanhamento">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-foreground">Histórico e acompanhamento</h2>
              <Selo>{demanda.historico.length}</Selo>
            </div>
            {!encerrada && <NovoRegistro demanda={demanda} />}
            <Historico demanda={demanda} />
          </section>
        </div>
      </div>

      {acao && <DemandaAcaoModal demanda={demanda} acao={acao} onClose={() => setAcao(null)} />}
      {editando && <DemandaFormModal demanda={demanda} onClose={() => setEditando(false)} />}
    </div>
  );
};
