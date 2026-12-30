import React, { useMemo, useState } from 'react';
import {
  Ban,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Clock,
  Inbox,
  MessageCircleQuestion,
  Plus,
  Search,
  Send,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { SITUACOES_DA_SOLICITACAO, type SituacaoDaSolicitacao, type SolicitacaoAcompanhada } from '../../utils/controleDasSolicitacoes';
import { PRIORIDADES_DA_DEMANDA } from '../../utils/demandasJuridicas';
import { formatDateBR } from '../../utils/formatters';
import { rotuloDoResponsavel } from '../../utils/responsavelIndividual';
import { departamentosConfiguraveis } from '../../utils/templatesDeSolicitacao';
import { SeloDePrioridade } from '../legal/SinaisDaDemanda';
import { Aba, Cabecalho } from '../layout/Cabecalho';
import { Botao } from '../ui/Botao';
import { CartaoDeNumero } from '../ui/CartaoDeNumero';
import { EstadoVazio } from '../ui/EstadoVazio';
import type { TomDoSelo } from '../ui/Selo';
import { StatusBadge } from '../ui/StatusBadge';
import { NovaSolicitacaoModal } from './NovaSolicitacaoModal';
import { SolicitacaoDetailView } from './SolicitacaoDetailView';
import { TemplatesView } from './TemplatesView';

const CAMPO = 'h-10 w-full min-w-0 rounded-xl border border-input bg-card px-3 py-2 text-sm';

const INDICADORES: Array<{ situacao: '' | SituacaoDaSolicitacao; rotulo: string; detalhe: string; icone: LucideIcon; tom: TomDoSelo }> = [
  { situacao: '', rotulo: 'Total de solicitações', detalhe: 'Cadastradas por você', icone: Send, tom: 'marca' },
  { situacao: 'Pendente', rotulo: 'Pendentes de atendimento', detalhe: 'Ainda não iniciadas', icone: Inbox, tom: 'neutro' },
  { situacao: 'Em andamento', rotulo: 'Em andamento', detalhe: 'Em atendimento', icone: Clock, tom: 'marca' },
  { situacao: 'Aguardando informações', rotulo: 'Aguardando informações', detalhe: 'Dependem de você', icone: MessageCircleQuestion, tom: 'atencao' },
  { situacao: 'Concluída', rotulo: 'Concluídas', detalhe: 'Atendidas', icone: CheckCircle2, tom: 'bom' },
  { situacao: 'Cancelada', rotulo: 'Canceladas', detalhe: 'Encerradas sem atendimento', icone: Ban, tom: 'neutro' },
];

const SEM_FILTROS = { departamento: '', tipo: '', situacao: '', prioridade: '', de: '', ate: '' };
type Filtros = typeof SEM_FILTROS;

/** O que vale no atendimento: a prioridade e o prazo do departamento e, sem eles, os do pedido. */
const prioridadeDe = (s: SolicitacaoAcompanhada) => s.andamento?.prioridade || s.prioridade;
const prazoDe = (s: SolicitacaoAcompanhada) => s.andamento?.prazo || s.prazo;

const passaNosFiltros = (s: SolicitacaoAcompanhada, f: Filtros): boolean =>
  (!f.departamento || s.formulario.departamento === f.departamento) &&
  (!f.tipo || s.formulario.tipo === f.tipo) &&
  (!f.situacao || s.situacao === f.situacao) &&
  (!f.prioridade || prioridadeDe(s) === f.prioridade) &&
  (!f.de || s.criadaEm.slice(0, 10) >= f.de) &&
  (!f.ate || s.criadaEm.slice(0, 10) <= f.ate);

const unicos = (valores: string[]) => [...new Set(valores)].sort((a, b) => a.localeCompare(b));

const Detalhe: React.FC<{ icone: LucideIcon; rotulo: string; children: React.ReactNode }> = ({ icone: Icone, rotulo, children }) => (
  <span className="inline-flex items-center gap-1.5">
    <Icone className="size-3.5 shrink-0" aria-hidden="true" />
    <span>
      {rotulo} <span className="font-medium text-foreground tabular-nums">{children}</span>
    </span>
  </span>
);

// Uma linha por solicitação: o que é e para quem à esquerda, a situação e a ação à direita
const LinhaDaSolicitacao: React.FC<{ solicitacao: SolicitacaoAcompanhada }> = ({ solicitacao: s }) => {
  const { navigateTo } = useEstOS();
  const abrir = () => navigateTo('solicitacoes', { selectedSolicitacaoId: s.id });
  const prazo = prazoDe(s);
  return (
    <li className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-muted/40 md:flex-row md:items-center md:gap-5">
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          <span className="font-mono font-semibold text-foreground">{s.codigo}</span>
          <span aria-hidden="true">·</span>
          <span>{s.formulario.departamento}</span>
          <span aria-hidden="true">·</span>
          <span>{s.formulario.tipo}</span>
        </p>
        <button type="button" onClick={abrir} className="block text-left text-sm font-medium break-words text-foreground hover:text-primary">
          {s.assunto}
        </button>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <Detalhe icone={CalendarPlus} rotulo="Cadastrada em">
            {formatDateBR(s.criadaEm.slice(0, 10))}
          </Detalhe>
          <Detalhe icone={CalendarClock} rotulo={!prazo || prazo === s.prazo ? 'Prazo solicitado' : 'Prazo estabelecido'}>
            {prazo ? formatDateBR(prazo) : 'não definido'}
          </Detalhe>
          <Detalhe icone={UserRound} rotulo="Responsável">
            {rotuloDoResponsavel(s.andamento?.responsavel)}
          </Detalhe>
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 md:shrink-0 md:justify-end">
        <SeloDePrioridade prioridade={prioridadeDe(s)} />
        <StatusBadge status={s.situacao} />
        <Botao variante="contorno" tamanho="pequeno" onClick={abrir} aria-label={`Consultar ${s.codigo}`} className="max-md:ml-auto">
          {s.pedido ? 'Responder' : 'Consultar'}
          <ChevronRight />
        </Botao>
      </div>
    </li>
  );
};

const MinhasSolicitacoes: React.FC<{ aoCriar: () => void }> = ({ aoCriar }) => {
  const { solicitacoes } = useEstOS();
  const [busca, setBusca] = useState('');
  const [filtros, setFiltros] = useState<Filtros>(SEM_FILTROS);

  const listadas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return solicitacoes
      .filter((s) => passaNosFiltros(s, filtros) && (!q || s.codigo.toLowerCase().includes(q) || s.assunto.toLowerCase().includes(q)))
      .sort((a, b) => b.criadaEm.localeCompare(a.criadaEm) || b.codigo.localeCompare(a.codigo));
  }, [solicitacoes, busca, filtros]);

  if (solicitacoes.length === 0) {
    return (
      <EstadoVazio
        icone={Send}
        titulo="Você ainda não cadastrou solicitações"
        descricao="Peça algo a outro departamento e acompanhe o atendimento por aqui."
        acao={
          <Botao onClick={aoCriar}>
            <Plus />
            Nova solicitação
          </Botao>
        }
      />
    );
  }

  const quantas = (situacao: string) => solicitacoes.filter((s) => !situacao || s.situacao === situacao).length;
  // "Canceladas" só aparece quando há alguma
  const indicadores = INDICADORES.filter((i) => i.situacao !== 'Cancelada' || quantas('Cancelada') > 0);
  const filtrando = Boolean(busca.trim()) || Object.values(filtros).some(Boolean);
  const listas: Array<{ campo: keyof Filtros; rotulo: string; todos: string; itens: string[] }> = [
    { campo: 'departamento', rotulo: 'departamento destinatário', todos: 'Todos os departamentos', itens: unicos(solicitacoes.map((s) => s.formulario.departamento)) },
    { campo: 'tipo', rotulo: 'tipo de solicitação', todos: 'Todos os tipos', itens: unicos(solicitacoes.map((s) => s.formulario.tipo)) },
    { campo: 'situacao', rotulo: 'situação', todos: 'Todas as situações', itens: SITUACOES_DA_SOLICITACAO },
    { campo: 'prioridade', rotulo: 'prioridade', todos: 'Todas as prioridades', itens: PRIORIDADES_DA_DEMANDA },
  ];

  return (
    <>
      <div className={`grid grid-cols-2 gap-3 md:grid-cols-3 ${indicadores.length > 5 ? 'xl:grid-cols-6' : 'xl:grid-cols-5'}`}>
        {indicadores.map((i) => (
          <CartaoDeNumero
            key={i.rotulo}
            rotulo={i.rotulo}
            valor={quantas(i.situacao)}
            detalhe={i.detalhe}
            icone={i.icone}
            tom={i.tom}
            corDoValor={i.tom === 'atencao' || i.tom === 'bom' ? i.tom : 'padrao'}
            ativo={i.situacao !== '' && filtros.situacao === i.situacao}
            marcaDeAtivo="Ativo"
            onClick={() => setFiltros({ ...filtros, situacao: filtros.situacao === i.situacao ? '' : i.situacao })}
          />
        ))}
      </div>

      <div role="search" aria-label="Pesquisa e filtros das solicitações" className="space-y-3 rounded-3xl border border-border bg-card p-3.5 shadow-cartao">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="relative col-span-2">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground/70" aria-hidden="true" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              aria-label="Buscar solicitações"
              placeholder="Buscar pelo código ou assunto..."
              className={`${CAMPO} pl-9`}
            />
          </div>
          <div role="group" aria-label="Período de cadastro" className="col-span-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground sm:flex-nowrap">
            <span className="w-full sm:w-auto sm:whitespace-nowrap">Cadastradas de</span>
            {(['de', 'ate'] as const).map((k) => (
              <React.Fragment key={k}>
                {k === 'ate' && <span>até</span>}
                <input
                  type="date"
                  aria-label={k === 'de' ? 'Cadastradas de' : 'Cadastradas até'}
                  value={filtros[k]}
                  onChange={(e) => setFiltros({ ...filtros, [k]: e.target.value })}
                  className={`${CAMPO} flex-1`}
                />
              </React.Fragment>
            ))}
          </div>
          {listas.map((l) => (
            <select
              key={l.campo}
              aria-label={`Filtrar por ${l.rotulo}`}
              value={filtros[l.campo]}
              onChange={(e) => setFiltros({ ...filtros, [l.campo]: e.target.value })}
              className={`${CAMPO} truncate`}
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
          <div className="flex items-center gap-3 border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
            <span className="tabular-nums">
              {listadas.length} de {solicitacoes.length} solicitações
            </span>
            <button
              type="button"
              onClick={() => {
                setBusca('');
                setFiltros(SEM_FILTROS);
              }}
              className="font-medium text-primary hover:underline"
            >
              Limpar filtros
            </button>
          </div>
        )}
      </div>

      <section aria-label="Lista de solicitações" className="overflow-hidden rounded-3xl border border-border bg-card shadow-cartao">
        {listadas.length === 0 ? (
          <EstadoVazio semMoldura icone={Search} titulo="Nenhuma solicitação encontrada" descricao="Ajuste a busca ou os filtros." />
        ) : (
          <ul className="divide-y divide-border">
            {listadas.map((s) => (
              <LinhaDaSolicitacao key={s.id} solicitacao={s} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
};

// D-138: porta de entrada dos pedidos entre departamentos, para qualquer usuário. Cada pessoa vê só as que cadastrou. A
// configuração dos templates fica na segunda aba, para o gestor (do próprio departamento) e o Administrador (de todos).
export const SolicitacoesView: React.FC = () => {
  const { nav, currentUser, solicitacoes } = useEstOS();
  const [aba, setAba] = useState<'minhas' | 'templates'>('minhas');
  const [nova, setNova] = useState(false);
  const configura = departamentosConfiguraveis(currentUser).length > 0;

  if (nav.selectedSolicitacaoId) return <SolicitacaoDetailView key={nav.selectedSolicitacaoId} solicitacaoId={nav.selectedSolicitacaoId} />;

  const abas = configura && (
    <>
      <Aba ativa={aba === 'minhas'} onClick={() => setAba('minhas')} contador={solicitacoes.length}>
        Minhas solicitações
      </Aba>
      <Aba ativa={aba === 'templates'} onClick={() => setAba('templates')}>
        Configuração de Templates
      </Aba>
    </>
  );
  if (configura && aba === 'templates') return <TemplatesView abas={abas} />;

  return (
    <div className="entrada-em-cascata space-y-6">
      <Cabecalho
        titulo="Solicitações"
        descricao="Pedidos feitos por você aos outros departamentos"
        abas={abas}
        acoes={
          <Botao variante="laranja" tamanho="grande" onClick={() => setNova(true)}>
            <Plus />
            <span>Nova solicitação</span>
          </Botao>
        }
      />
      <MinhasSolicitacoes aoCriar={() => setNova(true)} />
      {nova && <NovaSolicitacaoModal onClose={() => setNova(false)} />}
    </div>
  );
};
