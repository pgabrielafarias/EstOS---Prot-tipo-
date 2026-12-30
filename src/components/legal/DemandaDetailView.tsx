import React, { useState } from 'react';
import { ArrowRight, Ban, Check, FileText, Info, Pencil, Play, Plus, X } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Contract, DemandaJuridica, ResultadoDaValidacao } from '../../types/estos';
import {
  formatarTotaisPorMoeda,
  formatDateBR,
  formatDateTimeBR,
  hasValidDate,
  rotuloDaEmpresa,
  totaisDoContrato,
} from '../../utils/formatters';
import {
  CATEGORIAS_DA_DEMANDA,
  demandaEncerrada,
  ehMovimentacao,
  etapasDaDemanda,
  registroInterno,
  rotuloDeInicio,
  versaoDoArquivo,
} from '../../utils/demandasJuridicas';
import { nomeDaMinuta, OBRIGACAO_DE_VALIDACAO, ORIGEM_DA_VALIDACAO, podeDecidir, validacoesDoContrato } from '../../utils/validacaoDeMinuta';
import { chave } from '../../utils/minhasAtividades';
import { rotuloDoResponsavel } from '../../utils/responsavelIndividual';
import { BotaoAssumir, ResponsavelDaAtividade } from '../atividades/AtribuicaoDaAtividade';
import { Cabecalho } from '../layout/Cabecalho';
import { Botao } from '../ui/Botao';
import { CaminhoDeEtapas } from '../ui/CaminhoDeEtapas';
import { EstadoVazio } from '../ui/EstadoVazio';
import { Selo } from '../ui/Selo';
import { StatusBadge } from '../ui/StatusBadge';
import { Dados, LinhaDoTempo } from './BlocosDaDemanda';
import { ResumoDoContrato } from './ContratoDaDemanda';
import { AcaoDaDemanda, DemandaAcaoModal } from './DemandaAcaoModal';
import { DemandaFormModal } from './DemandaFormModal';
import { DecisaoDaMinutaModal } from './DecisaoDaMinutaModal';
import { DocumentosDoPreCadastro } from './DocumentosDoPreCadastro';
import { PrazoDaDemanda, SeloDePrioridade } from './SinaisDaDemanda';
import { HistoricoDeAnalises, RodadaDaDemanda, SeloDaValidacao } from './ValidacaoDeMinuta';
import { EscreverNaConversa, ListaDeDocumentos, MensagensDaSolicitacao, RespostasDaSolicitacao } from '../solicitacoes/BlocosDaSolicitacao';

const CARTAO = 'bg-card border border-border rounded-3xl shadow-cartao p-5 space-y-4';

// D-127: cada registro entra no histórico com autor, data e hora automáticos, e não é editado nem excluído.
const NovaTratativa: React.FC<{ demanda: DemandaJuridica }> = ({ demanda }) => {
  const { registrarTratativaNaDemanda } = useEstOS();
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [tentou, setTentou] = useState(false);
  const faltaTitulo = tentou && !titulo.trim();
  const faltaDescricao = tentou && !descricao.trim();

  const registrar = (e: React.FormEvent) => {
    e.preventDefault();
    const registrou = registrarTratativaNaDemanda(demanda.id, titulo, descricao);
    setTentou(!registrou);
    if (registrou) {
      setTitulo('');
      setDescricao('');
    }
  };

  return (
    <form
      onSubmit={registrar}
      noValidate
      aria-label="Nova tratativa"
      className="space-y-2.5 rounded-2xl border border-border bg-muted/40 p-3.5"
    >
      <label className="block">
        <span className="text-xs font-medium text-foreground">Título da tratativa *</span>
        <input
          type="text"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          aria-invalid={faltaTitulo}
          placeholder="Ex.: Alinhamento sobre cláusula contratual"
          className={`mt-1 h-10 w-full rounded-xl border bg-card px-3 py-2 text-sm ${faltaTitulo ? 'border-urgente' : 'border-input'}`}
        />
        {faltaTitulo && <span className="mt-1 block text-xs text-urgente-forte">Informe o título da tratativa.</span>}
      </label>
      <label className="block">
        <span className="text-xs font-medium text-foreground">Descrição da tratativa *</span>
        <textarea
          rows={5}
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          aria-invalid={faltaDescricao}
          placeholder="Ação realizada, contato efetuado, informações recebidas, decisões ou providências necessárias"
          className={`mt-1 w-full rounded-xl border bg-card px-3 py-2 text-sm ${faltaDescricao ? 'border-urgente' : 'border-input'}`}
        />
        {faltaDescricao && <span className="mt-1 block text-xs text-urgente-forte">Informe a descrição da tratativa.</span>}
      </label>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">
          Não muda a situação da demanda{demanda.solicitacaoId ? ' nem aparece para o solicitante' : ''}.
        </span>
        <Botao type="submit" tamanho="pequeno">
          <Plus />
          Registrar tratativa
        </Botao>
      </div>
    </form>
  );
};

// D-123: o contrato de Suprimentos que originou a demanda, lido do registro original e só para consulta.
const DadosDoContratoEncaminhado: React.FC<{ contrato: Contract }> = ({ contrato }) => (
  <div className="space-y-3 border-t border-border/60 pt-4">
    <Dados
      itens={[
        ['CNPJ do fornecedor', <span className="font-mono">{contrato.contratadaCnpj}</span>],
        ['Tipo contratual', contrato.tipoContrato],
        ['Valor', formatarTotaisPorMoeda(totaisDoContrato(contrato))],
        [
          'Vigência',
          hasValidDate(contrato.dataInicio) &&
            hasValidDate(contrato.dataTermino) &&
            `${formatDateBR(contrato.dataInicio)} a ${formatDateBR(contrato.dataTermino)}`,
        ],
        ['Condições de pagamento', contrato.principaisCondicoesPagamento],
        ['Gestor do contrato', contrato.gestorOperacional],
      ]}
    />
    <Dados
      colunas=""
      itens={[
        ['Objeto', contrato.descricaoFormal || contrato.titulo],
        ['Obrigação relacionada', OBRIGACAO_DE_VALIDACAO],
      ]}
    />
  </div>
);

// D-120: registro individual da demanda, com fluxo, prazo, responsável, documentos e histórico próprios.
// D-124: Suprimentos abre as demandas dos próprios contratos pelo histórico de análises, só para consulta e sem os registros
// internos do Jurídico (D-127: as tratativas).
export const DemandaDetailView: React.FC<{ demandaId: string }> = ({ demandaId }) => {
  const {
    demandas,
    currentUser,
    podeOperarDemandas,
    atribuicaoDe,
    navigateTo,
    openContract,
    contratoDaDemanda,
    consultarContratoDaDemanda,
    anexarNaDemanda,
    iniciarTratativaDaDemanda,
    solicitacaoDaDemanda,
    escreverAoSolicitante,
  } = useEstOS();
  const [acao, setAcao] = useState<AcaoDaDemanda | null>(null);
  const [decidindo, setDecidindo] = useState<ResultadoDaValidacao | null>(null);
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

  const operavel = podeOperarDemandas && !demandaEncerrada(demanda);
  const daAtividade = chave('demandas', demanda.id);
  const executa = operavel && Boolean(atribuicaoDe(daAtividade)?.podeExecutar); // D-134
  const contrato = contratoDaDemanda(demanda);
  const { validacao, conclusao } = demanda;
  const solicitacao = solicitacaoDaDemanda(demanda); // D-138
  // D-127: tratativas e movimentações ficam no mesmo histórico gravado e são mostradas em listas próprias
  const eventos = podeOperarDemandas ? demanda.historico : demanda.historico.filter((e) => !registroInterno(e));
  const tratativas = eventos.filter((e) => !ehMovimentacao(e));
  const documentoFinal = conclusao && demanda.arquivos.find((a) => a.id === conclusao.documentoFinalId);

  return (
    <div className="entrada-em-cascata space-y-6">
      <Cabecalho
        voltar={
          podeOperarDemandas
            ? { rotulo: 'Demandas Jurídicas', aoVoltar: () => navigateTo('juridico-demandas') }
            : { rotulo: 'Histórico de análises do contrato', aoVoltar: () => openContract(demanda.contratoId, 'analises') }
        }
        titulo={demanda.assunto}
        aoLadoDoTitulo={
          <span className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={demanda.situacao} />
            {validacao && <Selo tom="marca">{`${nomeDaMinuta(validacao, contrato)} · ${validacao.rodada}ª análise`}</Selo>}
            {solicitacao?.pedido && <Selo tom="atencao">Aguardando o solicitante</Selo>}
          </span>
        }
        descricao={
          <>
            <span className="font-mono font-semibold text-foreground">{demanda.codigo}</span>
            {validacao && (
              <>
                <span aria-hidden="true">·</span>
                <span>Origem: {ORIGEM_DA_VALIDACAO}</span>
              </>
            )}
            {solicitacao && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Origem: Solicitação <span className="font-mono">{solicitacao.codigo}</span>
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{demanda.tipo}</span>
            {demanda.empresa && (
              <>
                <span aria-hidden="true">·</span>
                <span>{rotuloDaEmpresa(demanda.empresa)}</span>
              </>
            )}
            {demanda.unidade && (
              <>
                <span aria-hidden="true">·</span>
                <span>{demanda.unidade}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>
              Responsável: <strong className="font-medium text-foreground">{rotuloDoResponsavel(demanda.responsavel)}</strong>
            </span>
          </>
        }
        acoes={
          // D-121: só a próxima movimentação do fluxo; encerrada, o registro fica para consulta
          !podeOperarDemandas ? (
            <Selo tom="marca">Demanda do Jurídico · somente consulta</Selo>
          ) : !executa ? (
            <BotaoAssumir chave={daAtividade} tamanho="padrao" />
          ) : (
            <>
              {!validacao && (
                <Botao variante="contorno" onClick={() => setAcao('cancelar')}>
                  <Ban />
                  <span>
                    Cancelar<span className="max-sm:sr-only"> demanda</span>
                  </span>
                </Botao>
              )}
              {demanda.situacao === 'Pendente' && (
                <Botao variante="laranja" tamanho="grande" onClick={() => iniciarTratativaDaDemanda(demanda.id)}>
                  <Play />
                  {rotuloDeInicio(demanda)}
                </Botao>
              )}
              {demanda.situacao === 'Em análise' && !validacao && (
                <Botao variante="laranja" tamanho="grande" onClick={() => setAcao('avancar')}>
                  <ArrowRight />
                  Avançar para tratativa
                </Botao>
              )}
              {podeDecidir(demanda) && (
                <>
                  <Botao variante="contorno" tamanho="grande" onClick={() => setDecidindo('Reprovada')}>
                    <X />
                    Reprovar minuta
                  </Botao>
                  <Botao variante="laranja" tamanho="grande" onClick={() => setDecidindo('Aprovada')}>
                    <Check />
                    Aprovar minuta
                  </Botao>
                </>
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

          {validacao && (
            <section className={CARTAO} aria-label="Resultado da validação jurídica">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">Resultado da validação jurídica</h2>
                <SeloDaValidacao demanda={demanda} />
              </div>
              <p className="flex items-start gap-2 rounded-lg border border-border bg-muted/50 p-3 text-xs text-muted-foreground">
                <Info className="size-4 shrink-0" />
                {validacao.resultado === 'Reprovada'
                  ? 'Análise encerrada, só para consulta. Suprimentos negocia com o fornecedor, e a nova versão chega em outra demanda.'
                  : validacao.resultado === 'Aprovada'
                  ? 'Minuta validada pelo Jurídico. A formalização e a assinatura continuam com Suprimentos.'
                  : podeDecidir(demanda)
                  ? 'Aguardando a aprovação ou a reprovação da minuta, que encerra a demanda e muda a situação do contrato.'
                  : 'A minuta é aprovada ou reprovada depois que o Jurídico iniciar a análise.'}
              </p>
              <RodadaDaDemanda demanda={demanda} contrato={contrato} />
            </section>
          )}

          {validacao && contrato && validacoesDoContrato(demandas, contrato.id).length > 1 && (
            <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-cartao" aria-label="Histórico de versões e análises">
              <div className="border-b border-border px-5 py-3.5">
                <h2 className="text-sm font-semibold text-foreground">Histórico de versões e análises</h2>
                <p className="text-xs text-muted-foreground">Todas as rodadas deste contrato, cada uma com a própria demanda.</p>
              </div>
              <HistoricoDeAnalises contrato={contrato} demandaAtualId={demanda.id} />
            </section>
          )}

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
              {operavel && (
                <Botao variante="contorno" tamanho="pequeno" onClick={() => setEditando(true)}>
                  <Pencil />
                  Editar dados
                </Botao>
              )}
            </div>
            {solicitacao ? (
              <RespostasDaSolicitacao solicitacao={solicitacao} />
            ) : (
              <p className="text-sm leading-relaxed break-words whitespace-pre-line text-foreground">{demanda.descricao}</p>
            )}
            <div className="border-t border-border/60 pt-4">
              <Dados
                colunas="sm:grid-cols-2 lg:grid-cols-3"
                itens={[
                  ['Empresa', demanda.empresa && rotuloDaEmpresa(demanda.empresa)],
                  ['Unidade operacional', demanda.unidade || 'Não se aplica'],
                  ['Departamento solicitante', demanda.departamento],
                  ['Solicitante', demanda.solicitanteNome],
                  ['Cargo ou função', demanda.solicitanteCargo],
                  ...(solicitacao
                    ? ([
                        ['Solicitação de origem', <span className="font-mono">{solicitacao.codigo}</span>],
                        ['Prazo solicitado', solicitacao.prazo ? formatDateBR(solicitacao.prazo) : 'Não informado'],
                      ] as Array<[string, React.ReactNode]>)
                    : ([['Contato', demanda.solicitanteContato]] as Array<[string, React.ReactNode]>)),
                  ['Canal de recebimento', validacao ? 'Encaminhamento pelo EstOS' : solicitacao ? 'Solicitações' : demanda.canal],
                  ['Recebida em', formatDateTimeBR(demanda.recebidaEm)],
                  ['Cadastrada por', `${demanda.criadaPor} · ${formatDateTimeBR(demanda.criadaEm)}`],
                ]}
              />
            </div>
            {solicitacao && (
              <div className="border-t border-border/60 pt-4">
                <ListaDeDocumentos
                  titulo="Documentos da solicitação"
                  arquivos={solicitacao.arquivos}
                  subtitulo={`${solicitacao.codigo} · ${solicitacao.assunto}`}
                />
              </div>
            )}
          </section>

          {/* D-138: só o que é escrito aqui chega a quem pediu; as tratativas continuam internas */}
          {solicitacao && (
            <section className={CARTAO} aria-label="Mensagens com o solicitante">
              <h2 className="text-sm font-semibold text-foreground">Mensagens com o solicitante</h2>
              {executa && (
                <EscreverNaConversa
                  rotulo={`Mensagem para ${solicitacao.solicitanteNome}`}
                  ajuda="Pedir informações deixa a solicitação aguardando a resposta de quem pediu."
                  textoObrigatorio
                  acoes={[
                    {
                      rotulo: 'Pedir informações',
                      icone: 'perguntar',
                      enviar: (texto, anexos) => escreverAoSolicitante(demanda.id, 'Pedido de informações', texto, anexos),
                    },
                    {
                      rotulo: 'Responder ao solicitante',
                      enviar: (texto, anexos) => escreverAoSolicitante(demanda.id, 'Resposta do departamento', texto, anexos),
                    },
                  ]}
                />
              )}
              <MensagensDaSolicitacao solicitacao={solicitacao} />
            </section>
          )}

          <div className={CARTAO}>
            <DocumentosDoPreCadastro
              vinculados={demanda.arquivos}
              novos={[]}
              onChange={([novo]) => novo && anexarNaDemanda(demanda.id, { nome: novo.nome, categoria: novo.categoria })}
              usuario={currentUser.nome}
              categorias={CATEGORIAS_DA_DEMANDA}
              titulo={`${validacao || solicitacao ? 'Documentos do Jurídico' : 'Documentos da demanda'} (${demanda.arquivos.length})`}
              ajuda={`Anexo simulado. O mesmo nome de arquivo entra como nova versão, sem substituir a anterior.${
                solicitacao ? ' O solicitante vê estes documentos em Solicitações.' : ''
              }`}
              exemplo="Ex.: Resposta_da_Operacao.pdf"
              versaoDe={versaoDoArquivo}
              somenteConsulta={!executa}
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
                [
                  'Responsável jurídico',
                  // A gestão de responsáveis é do Jurídico; Suprimentos só consulta
                  podeOperarDemandas ? (
                    <ResponsavelDaAtividade chave={daAtividade} nome={demanda.responsavel} detalhe />
                  ) : (
                    rotuloDoResponsavel(demanda.responsavel)
                  ),
                ],
                ['Atribuída em', demanda.atribuidaEm ? formatDateTimeBR(demanda.atribuidaEm) : '—'],
              ]}
            />
          </section>

          <section className={CARTAO} aria-label="Contrato relacionado">
            <h2 className="text-sm font-semibold text-foreground">Contrato relacionado</h2>
            {contrato ? (
              <>
                <ResumoDoContrato contrato={contrato} />
                {validacao && <DadosDoContratoEncaminhado contrato={contrato} />}
                <Botao
                  variante="contorno"
                  tamanho="pequeno"
                  onClick={() =>
                    !validacao
                      ? openContract(contrato.id, 'demandas')
                      : podeOperarDemandas
                      ? consultarContratoDaDemanda(demanda.id)
                      : openContract(contrato.id)
                  }
                >
                  <ArrowRight />
                  {validacao && podeOperarDemandas ? 'Consultar contrato' : 'Abrir contrato'}
                </Botao>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">
                Sem contrato relacionado.{operavel && ' O vínculo pode ser incluído em "Editar dados".'}
              </p>
            )}
          </section>

          <section className={CARTAO} aria-label="Histórico e acompanhamento">
            <h2 className="text-sm font-semibold text-foreground">Histórico e acompanhamento</h2>
            {executa && <NovaTratativa demanda={demanda} />}
            {(podeOperarDemandas || tratativas.length > 0) && (
              <div className="border-b border-border/60 pb-4">
                <LinhaDoTempo titulo="Tratativas" eventos={tratativas} vazio="Nenhuma tratativa registrada." />
              </div>
            )}
            <LinhaDoTempo titulo="Movimentações da demanda" eventos={eventos.filter(ehMovimentacao)} vazio="Nenhuma movimentação." />
          </section>
        </div>
      </div>

      {acao && <DemandaAcaoModal demanda={demanda} acao={acao} onClose={() => setAcao(null)} />}
      {decidindo && <DecisaoDaMinutaModal demanda={demanda} resultado={decidindo} onClose={() => setDecidindo(null)} />}
      {editando && <DemandaFormModal demanda={demanda} onClose={() => setEditando(false)} />}
    </div>
  );
};
