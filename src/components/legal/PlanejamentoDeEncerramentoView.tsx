import React, { useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  FileText,
  Inbox,
  ListChecks,
  Lock,
  Pencil,
  Plus,
  Send,
  type LucideIcon,
} from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Contract, ObrigacaoDeEncerramento } from '../../types/estos';
import {
  formatarTotaisPorMoeda,
  formatDateBR,
  formatDateTimeBR,
  getContractDisplayCode,
  totaisDoContrato,
} from '../../utils/formatters';
import { parteDoContrato } from '../../utils/demandasJuridicas';
import {
  gestorDoEncerramento,
  IndicadorDoPlanejamento,
  noIndicadorDoPlanejamento,
  obrigacaoResolvida,
  obrigacoesAEncaminhar,
  obrigacoesQueImpedem,
  pendenciasPorDepartamento,
  PrazoDaObrigacao,
  prazoDaObrigacao,
  rotuloDaObrigatoriedade,
  situacaoDoPlanejamento,
  STATUS_DA_OBRIGACAO,
} from '../../utils/planejamentoDeEncerramento';
import { planejamentoAtivo } from '../../utils/situacoesDoContrato';
import { contratoDeSuprimentos } from '../../utils/validacaoDeMinuta';
import { chave } from '../../utils/minhasAtividades';
import { rotuloDoResponsavel } from '../../utils/responsavelIndividual';
import { ResponsavelDaAtividade } from '../atividades/AtribuicaoDaAtividade';
import { Cabecalho } from '../layout/Cabecalho';
import { AcessoRestrito } from '../ui/AcessoRestrito';
import { Botao } from '../ui/Botao';
import { CartaoDeNumero } from '../ui/CartaoDeNumero';
import { EstadoVazio } from '../ui/EstadoVazio';
import { Modal } from '../ui/Modal';
import { Selo, TomDoSelo } from '../ui/Selo';
import { Dados, LinhaDoTempo } from './BlocosDaDemanda';
import { useRegistroEmFoco } from '../layout/useRegistroEmFoco';
import { ClosureChecklistModal } from './ClosureChecklistModal';
import { ObrigacaoDeEncerramentoFormModal } from './ObrigacaoDeEncerramentoFormModal';
import { ObrigacaoDeEncerramentoModal } from './ObrigacaoDeEncerramentoModal';
import { SinaisDaObrigacao } from './SinaisDaObrigacaoDeEncerramento';

const CARTAO = 'bg-card border border-border rounded-3xl shadow-cartao p-5 space-y-4';
const CAMPO = 'h-10 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm';

const INDICADORES: Array<{ id: IndicadorDoPlanejamento; rotulo: string; detalhe: string; icone: LucideIcon; tom: TomDoSelo }> = [
  { id: 'total', rotulo: 'Total de obrigações', detalhe: 'Cadastradas', icone: ListChecks, tom: 'marca' },
  { id: 'pendentes', rotulo: 'Pendentes', detalhe: 'Não iniciadas', icone: Inbox, tom: 'atencao' },
  { id: 'andamento', rotulo: 'Em andamento', detalhe: 'Em execução', icone: Clock, tom: 'marca' },
  { id: 'concluidas', rotulo: 'Concluídas', detalhe: 'Pelo departamento', icone: CheckCircle2, tom: 'bom' },
  { id: 'naoAplicaveis', rotulo: 'Não aplicáveis', detalhe: 'Autorizadas', icone: Ban, tom: 'neutro' },
  { id: 'vencidas', rotulo: 'Prazo vencido', detalhe: 'Ainda em aberto', icone: AlertTriangle, tom: 'urgente' },
];

const PRAZOS: PrazoDaObrigacao[] = ['Vencida', 'Próxima do vencimento', 'No prazo'];
const SEM_FILTROS = { departamento: '', responsavel: '', prazo: '', status: '' };
type Filtros = typeof SEM_FILTROS;

const passa = (o: ObrigacaoDeEncerramento, f: Filtros): boolean =>
  (!f.departamento || o.departamento === f.departamento) &&
  (!f.responsavel || rotuloDoResponsavel(o.responsavel) === f.responsavel) &&
  (!f.prazo || prazoDaObrigacao(o) === f.prazo) &&
  (!f.status || o.status === f.status);

/** Checklist sem obrigações: só com o motivo, que fica no histórico. */
const JustificativaModal: React.FC<{ contrato: Contract; rotulo: string; onIniciado: () => void; onClose: () => void }> = ({
  contrato,
  rotulo,
  onIniciado,
  onClose,
}) => {
  const { iniciarChecklistDeEncerramento } = useEstOS();
  const [justificativa, setJustificativa] = useState('');
  const [erro, setErro] = useState('');
  const confirmar = (e: React.FormEvent) => {
    e.preventDefault();
    const falha = iniciarChecklistDeEncerramento(contrato.id, justificativa);
    if (falha) setErro(falha);
    else onIniciado();
  };
  return (
    <Modal
      open
      onClose={onClose}
      title="Iniciar o checklist sem obrigações"
      subtitle={`${getContractDisplayCode(contrato)} · ${contrato.titulo}`}
      size="md"
      footer={
        <>
          <Botao variante="contorno" onClick={onClose}>
            Voltar
          </Botao>
          <Botao type="submit" form="checklist-sem-obrigacoes">
            <Check />
            {rotulo}
          </Botao>
        </>
      }
    >
      <form id="checklist-sem-obrigacoes" onSubmit={confirmar} noValidate className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Nenhuma obrigação foi cadastrada para os departamentos. Depois de iniciar o checklist, não será possível cadastrar.
        </p>
        <label className="block">
          <span className="text-xs font-medium text-foreground">Por que nenhum departamento precisa atuar? *</span>
          <textarea
            autoFocus
            rows={4}
            value={justificativa}
            onChange={(e) => {
              setJustificativa(e.target.value);
              setErro('');
            }}
            className="mt-1 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm"
          />
        </label>
        {erro && (
          <p className="text-xs text-urgente-forte" role="alert">
            {erro}
          </p>
        )}
      </form>
    </Modal>
  );
};

// D-132: Planejamento de Encerramento, a etapa entre a Análise de Continuidade e o checklist. Página própria do contrato, na
// Gestão de Contratos (ou em Contratos de Fornecedores, nos geridos por Suprimentos).
export const PlanejamentoDeEncerramentoView: React.FC<{ contractId: string }> = ({ contractId }) => {
  const {
    contracts,
    openContract,
    encaminharObrigacoesDeEncerramento,
    iniciarChecklistDeEncerramento,
    navigateTo,
    nav,
    podeOperarContrato,
  } = useEstOS();
  const [indicador, setIndicador] = useState<IndicadorDoPlanejamento>('total');
  const [filtros, setFiltros] = useState<Filtros>(SEM_FILTROS);
  const [formulario, setFormulario] = useState<{ obrigacaoId?: string } | null>(null);
  const [abertaId, setAbertaId] = useState<string | null>(null);
  const [justificando, setJustificando] = useState(false);
  const [checklistAberto, setChecklistAberto] = useState(false);
  useRegistroEmFoco();

  // Só quem gere o contrato; as outras áreas executam as próprias obrigações em Minhas Atividades
  if (!podeOperarContrato(contractId)) {
    return (
      <AcessoRestrito
        tela="Planejamento de Encerramento"
        area="Jurídico"
        descricao="O planejamento é conduzido por quem gere o contrato. As obrigações do seu departamento ficam em Minhas Atividades."
        acao={<Botao onClick={() => navigateTo('minhas-atividades')}>Ir para Minhas Atividades</Botao>}
      />
    );
  }

  const contrato = contracts.find((c) => c.id === contractId);
  const planejamento = contrato && planejamentoAtivo(contrato);
  if (!contrato || !planejamento) {
    return (
      <EstadoVazio
        icone={FileText}
        titulo="Planejamento de Encerramento não encontrado"
        acao={
          <Botao variante="contorno" onClick={() => (contrato ? openContract(contrato.id) : navigateTo(nav.section))}>
            Voltar
          </Botao>
        }
      />
    );
  }

  const { obrigacoes } = planejamento;
  const codigo = getContractDisplayCode(contrato);
  const situacao = situacaoDoPlanejamento(contrato);
  const planejando = !planejamento.checklistIniciadoEm;
  const impedem = obrigacoesQueImpedem(planejamento);
  const aEncaminhar = obrigacoesAEncaminhar(planejamento);
  const porDepartamento = pendenciasPorDepartamento(planejamento);
  const liberado = planejando && obrigacoes.length > 0 && impedem.length === 0;
  // O checklist dos contratos geridos por Suprimentos é executado pelo próprio Suprimentos
  const rotuloDoChecklist = `Iniciar Checklist de Encerramento${contratoDeSuprimentos(contrato) ? '' : ' do Jurídico'}`;

  const listadas = obrigacoes.filter((o) => noIndicadorDoPlanejamento[indicador](o) && passa(o, filtros));
  const filtrando = indicador !== 'total' || Object.values(filtros).some(Boolean);
  const unicos = (valores: string[]) => [...new Set(valores)].sort((a, b) => a.localeCompare(b));
  const listas: Array<{ campo: keyof Filtros; rotulo: string; todos: string; itens: string[] }> = [
    { campo: 'departamento', rotulo: 'departamento', todos: 'Todos os departamentos', itens: unicos(obrigacoes.map((o) => o.departamento)) },
    { campo: 'responsavel', rotulo: 'responsável', todos: 'Todos os responsáveis', itens: unicos(obrigacoes.map((o) => rotuloDoResponsavel(o.responsavel))) },
    { campo: 'prazo', rotulo: 'prazo', todos: 'Todos os prazos', itens: PRAZOS },
    { campo: 'status', rotulo: 'status', todos: 'Todos os status', itens: STATUS_DA_OBRIGACAO },
  ];

  const aberta = obrigacoes.find((o) => o.id === abertaId);
  const iniciarChecklist = () => {
    if (!iniciarChecklistDeEncerramento(contrato.id)) setChecklistAberto(true);
  };
  const historico = contrato.historico.filter((h) => h.encerramento).map((h) => ({ ...h, tipo: 'Situação' as const }));

  return (
    <div className="entrada-em-cascata space-y-6">
      <Cabecalho
        voltar={{ rotulo: `contrato ${codigo}`, aoVoltar: () => openContract(contrato.id) }}
        titulo="Planejamento de Encerramento"
        aoLadoDoTitulo={<Selo tom={situacao.tom}>{situacao.rotulo}</Selo>}
        descricao={
          <>
            <span className="font-mono font-semibold text-foreground">{codigo}</span>
            <span aria-hidden="true">·</span>
            <span>{parteDoContrato(contrato)}</span>
            <span aria-hidden="true">·</span>
            <span>
              Contrato: <strong className="font-medium text-foreground">{contrato.situacao}</strong>
            </span>
          </>
        }
        acoes={
          contrato.processoEncerramento ? (
            <Botao variante="laranja" tamanho="grande" onClick={() => setChecklistAberto(true)}>
              <ClipboardCheck />
              Checklist de Encerramento
            </Botao>
          ) : (
            liberado && (
              <Botao variante="laranja" tamanho="grande" onClick={iniciarChecklist}>
                <ClipboardCheck />
                {rotuloDoChecklist}
              </Botao>
            )
          )
        }
      />

      <section className={CARTAO} aria-label="Dados do contrato">
        <h2 className="text-sm font-semibold text-foreground">Dados do contrato</h2>
        <Dados
          colunas="sm:grid-cols-2 lg:grid-cols-4"
          itens={[
            ['Número do contrato', <span className="font-mono">{codigo}</span>],
            [contrato.tipoParte === 'Cliente' ? 'Cliente' : 'Fornecedor', parteDoContrato(contrato)],
            ['Data de vencimento', formatDateBR(contrato.dataTermino)],
            ['Valor', formatarTotaisPorMoeda(totaisDoContrato(contrato))],
            ['Responsável pela gestão', gestorDoEncerramento(contrato)],
            ['Situação do planejamento', situacao.rotulo],
            ['Planejamento iniciado', `${formatDateTimeBR(planejamento.iniciadoEm)} · ${planejamento.iniciadoPor}`],
            [
              'Checklist iniciado',
              planejamento.checklistIniciadoEm
                ? `${formatDateTimeBR(planejamento.checklistIniciadoEm)} · ${planejamento.checklistIniciadoPor}`
                : 'Ainda não iniciado',
            ],
          ]}
        />
        <div className="border-t border-border/60 pt-4">
          <Dados
            itens={[
              ['Objeto do contrato', contrato.descricaoFormal || contrato.titulo],
              ['Motivo do encerramento', <span className="whitespace-pre-line">{planejamento.motivo}</span>],
              ...(planejamento.justificativaSemObrigacoes
                ? ([['Checklist sem obrigações', planejamento.justificativaSemObrigacoes]] as Array<[string, React.ReactNode]>)
                : []),
            ]}
          />
        </div>
      </section>

      {obrigacoes.length > 0 && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
          {INDICADORES.map((i) => (
            <CartaoDeNumero
              key={i.id}
              rotulo={i.rotulo}
              valor={obrigacoes.filter(noIndicadorDoPlanejamento[i.id]).length}
              detalhe={i.detalhe}
              icone={i.icone}
              tom={i.tom}
              corDoValor={i.tom === 'marca' ? 'padrao' : i.tom}
              ativo={i.id !== 'total' && indicador === i.id}
              marcaDeAtivo="Ativo"
              onClick={() => setIndicador(indicador === i.id ? 'total' : i.id)}
            />
          ))}
        </div>
      )}

      {planejando && impedem.length > 0 && (
        <section
          aria-label="O que impede o checklist"
          className="space-y-3 rounded-3xl border border-atencao/30 bg-atencao-suave p-5 text-sm text-atencao-forte"
        >
          <p className="flex items-start gap-2 font-semibold">
            <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Checklist bloqueado: {impedem.length}{' '}
            {impedem.length === 1 ? 'obrigação obrigatória precisa' : 'obrigações obrigatórias precisam'} ser resolvida
            {impedem.length === 1 ? '' : 's'}.
          </p>
          <ul className="space-y-1.5 text-xs text-foreground">
            {impedem.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <strong className="font-semibold">{o.departamento}</strong>
                <button type="button" onClick={() => setAbertaId(o.id)} className="text-left text-primary hover:underline">
                  {o.titulo}
                </button>
                <span className="text-muted-foreground">
                  {o.status}, prazo {formatDateBR(o.prazo)}
                  {!o.encaminhadaEm && ', ainda não encaminhada'}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {liberado && (
        <p className="flex items-start gap-2 rounded-3xl border border-bom/25 bg-bom-suave p-5 text-sm font-medium text-bom-forte">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Todas as obrigações obrigatórias estão resolvidas. O checklist já pode ser iniciado.
        </p>
      )}

      <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-cartao" aria-label="Obrigações de encerramento por departamento">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-foreground">Obrigações de encerramento por departamento</h2>
            <p className="text-xs text-muted-foreground">
              {planejando
                ? 'O departamento só recebe a obrigação depois do encaminhamento, em Minhas Atividades.'
                : obrigacoes.length === 0
                ? 'O checklist foi iniciado sem obrigações, com justificativa.'
                : porDepartamento.length > 0
                ? 'As não obrigatórias em aberto continuam com os departamentos.'
                : 'Todas resolvidas.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {planejando && (
              <Botao variante="contorno" onClick={() => setFormulario({})}>
                <Plus />
                Adicionar obrigação
              </Botao>
            )}
            {aEncaminhar.length > 0 && (
              <Botao onClick={() => encaminharObrigacoesDeEncerramento(contrato.id)}>
                <Send />
                Encaminhar aos departamentos ({aEncaminhar.length})
              </Botao>
            )}
          </div>
        </div>

        {porDepartamento.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-border/60 px-5 py-3 text-xs">
            <span className="text-muted-foreground">Departamentos com pendências:</span>
            {porDepartamento.map((d) => {
              const ativo = filtros.departamento === d.departamento;
              return (
                <button
                  key={d.departamento}
                  type="button"
                  aria-pressed={ativo}
                  onClick={() => setFiltros({ ...filtros, departamento: ativo ? '' : d.departamento })}
                  className={`rounded-lg border px-2.5 py-1 font-medium transition-colors ${
                    ativo ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-card text-foreground hover:bg-muted'
                  }`}
                >
                  {d.departamento} <span className="tabular-nums">({d.abertas})</span>
                  {d.vencidas > 0 && <span className="text-urgente-forte"> · {d.vencidas} com prazo vencido</span>}
                </button>
              );
            })}
          </div>
        )}

        {obrigacoes.length > 0 && (
          <div className="space-y-3 border-b border-border/60 px-5 py-3">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {listas.map((l) => (
                <select
                  key={l.campo}
                  aria-label={`Filtrar por ${l.rotulo}`}
                  value={filtros[l.campo]}
                  onChange={(e) => setFiltros({ ...filtros, [l.campo]: e.target.value })}
                  className={CAMPO}
                >
                  <option value="">{l.todos}</option>
                  {l.itens.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              ))}
            </div>
            {filtrando && (
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="tabular-nums">
                  {listadas.length} de {obrigacoes.length} obrigações
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFiltros(SEM_FILTROS);
                    setIndicador('total');
                  }}
                  className="font-medium text-primary hover:underline"
                >
                  Limpar filtros
                </button>
              </div>
            )}
          </div>
        )}

        {listadas.length === 0 ? (
          <EstadoVazio
            semMoldura
            icone={ListChecks}
            titulo={obrigacoes.length === 0 ? 'Nenhuma obrigação cadastrada' : 'Nenhuma obrigação com estes filtros'}
            descricao={
              obrigacoes.length === 0 && planejando
                ? 'Cadastre o que cada departamento precisa fazer antes do checklist. Uma obrigação por tarefa, inclusive para o mesmo departamento.'
                : undefined
            }
            acao={
              obrigacoes.length === 0 &&
              planejando && (
                <Botao variante="contorno" onClick={() => setJustificando(true)}>
                  Iniciar checklist sem obrigações
                </Botao>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="tabela w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10 [&>th]:px-4">
                  <th>Obrigação</th>
                  <th>Departamento</th>
                  <th>Responsável</th>
                  <th>Prazo</th>
                  <th>Status</th>
                  <th>Conclusão</th>
                  <th className="text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-xs">
                {listadas.map((o) => (
                  <tr key={o.id} data-registro={o.id} className="transition-colors hover:bg-muted/40 [&>td]:px-4 [&>td]:py-3">
                    <td className="min-w-52">
                      <button type="button" onClick={() => setAbertaId(o.id)} className="text-left text-sm font-medium text-foreground hover:text-primary">
                        {o.titulo}
                      </button>
                      <span className="block text-muted-foreground">{rotuloDaObrigatoriedade(o)}</span>
                    </td>
                    <td className="font-medium text-foreground">{o.departamento}</td>
                    <td>
                      <ResponsavelDaAtividade chave={chave('encerramento', o.id)} nome={o.responsavel} />
                    </td>
                    <td className="whitespace-nowrap tabular-nums">{formatDateBR(o.prazo)}</td>
                    <td>
                      <SinaisDaObrigacao obrigacao={o} soStatus />
                    </td>
                    <td className="tabular-nums">{o.dataConclusao ? formatDateTimeBR(o.dataConclusao) : '—'}</td>
                    <td>
                      <div className="flex justify-end gap-2">
                        {planejando && !obrigacaoResolvida(o) && (
                          <Botao
                            variante="contorno"
                            tamanho="pequeno"
                            aria-label={`Editar ${o.titulo}`}
                            onClick={() => setFormulario({ obrigacaoId: o.id })}
                          >
                            <Pencil />
                            Editar
                          </Botao>
                        )}
                        <Botao variante="contorno" tamanho="pequeno" aria-label={`Abrir ${o.titulo}`} onClick={() => setAbertaId(o.id)}>
                          <Eye />
                          Abrir
                        </Botao>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={CARTAO} aria-label="Histórico do encerramento">
        <LinhaDoTempo titulo="Histórico do encerramento" eventos={historico} vazio="Nenhum evento registrado." />
      </section>

      {formulario && (
        <ObrigacaoDeEncerramentoFormModal
          contrato={contrato}
          obrigacao={obrigacoes.find((o) => o.id === formulario.obrigacaoId)}
          onClose={() => setFormulario(null)}
        />
      )}
      {aberta && <ObrigacaoDeEncerramentoModal key={aberta.id} contrato={contrato} obrigacao={aberta} onClose={() => setAbertaId(null)} />}
      {justificando && (
        <JustificativaModal
          contrato={contrato}
          rotulo="Iniciar checklist"
          onIniciado={() => {
            setJustificando(false);
            setChecklistAberto(true);
          }}
          onClose={() => setJustificando(false)}
        />
      )}
      <ClosureChecklistModal open={checklistAberto} onClose={() => setChecklistAberto(false)} contractId={contrato.id} />
    </div>
  );
};
