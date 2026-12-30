import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BriefcaseBusiness,
  CheckCircle2,
  Clock,
  FileSearch,
  FolderOpen,
  Inbox,
  Play,
  Plus,
  Search,
  type LucideIcon,
} from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { DemandaJuridica, GroupCompany } from '../../types/estos';
import { empresasParaFiltro, formatDateTimeBR, getContractDisplayCode, rotuloDaEmpresa } from '../../utils/formatters';
import { DEPARTAMENTOS_DO_ESTOS, JANELA_DA_PENDENCIA_DIAS } from '../../utils/pendenciasDoContrato';
import {
  IndicadorDeDemandas,
  noIndicador,
  PRIORIDADES_DA_DEMANDA,
  rotuloDeInicio,
  SITUACOES_DA_DEMANDA,
  tiposParaFiltro,
  UNIDADES_OPERACIONAIS,
} from '../../utils/demandasJuridicas';
import { elegiveis } from '../../utils/atribuicaoDeAtividades';
import { chave } from '../../utils/minhasAtividades';
import { rotuloDoResponsavel, SEM_RESPONSAVEL } from '../../utils/responsavelIndividual';
import { ExecucaoDaAtividade, ResponsavelDaAtividade } from '../atividades/AtribuicaoDaAtividade';
import { Cabecalho } from '../layout/Cabecalho';
import { Botao } from '../ui/Botao';
import { CartaoDeNumero } from '../ui/CartaoDeNumero';
import { EstadoVazio } from '../ui/EstadoVazio';
import { AcessoRestrito } from '../ui/AcessoRestrito';
import { Selo, TomDoSelo } from '../ui/Selo';
import { StatusBadge } from '../ui/StatusBadge';
import { nomeDaMinuta, ORIGEM_DA_VALIDACAO } from '../../utils/validacaoDeMinuta';
import { ContractDetailView } from './ContractDetailView';
import { DemandaDetailView } from './DemandaDetailView';
import { DemandaFormModal } from './DemandaFormModal';
import { LinkDoContrato } from './LinkDoContrato';
import { BotaoAbrirDemanda, PrazoDaDemanda, SeloDePrioridade } from './SinaisDaDemanda';

const INDICADORES: Array<{ id: IndicadorDeDemandas; rotulo: string; detalhe: string; icone: LucideIcon; tom: TomDoSelo }> = [
  { id: 'total', rotulo: 'Total de demandas', detalhe: 'Todas as situações', icone: BriefcaseBusiness, tom: 'marca' },
  { id: 'pendentes', rotulo: 'Pendentes', detalhe: 'Tratativa não iniciada', icone: Inbox, tom: 'atencao' },
  { id: 'analise', rotulo: 'Em análise', detalhe: 'Tratativa iniciada', icone: FileSearch, tom: 'marca' },
  { id: 'tratativa', rotulo: 'Em tratativa', detalhe: 'Solução em andamento', icone: FolderOpen, tom: 'marca' },
  { id: 'concluidas', rotulo: 'Concluídas', detalhe: 'Com solução registrada', icone: CheckCircle2, tom: 'bom' },
  { id: 'proximas', rotulo: 'Próximas do vencimento', detalhe: `Até ${JANELA_DA_PENDENCIA_DIAS} dias`, icone: Clock, tom: 'atencao' },
  { id: 'vencidas', rotulo: 'Vencidas', detalhe: 'Prazo ultrapassado', icone: AlertTriangle, tom: 'urgente' },
];

const SEM_FILTROS = {
  empresa: '',
  unidade: '',
  departamento: '',
  tipo: '',
  responsavel: '',
  prioridade: '',
  situacao: '',
  de: '',
  ate: '',
};
type Filtros = typeof SEM_FILTROS;
type FiltroDeLista = Exclude<keyof Filtros, 'de' | 'ate'>;

const passaNosFiltros = (d: DemandaJuridica, f: Filtros): boolean =>
  (['empresa', 'unidade', 'departamento', 'tipo', 'prioridade', 'situacao'] as const).every((k) => !f[k] || d[k] === f[k]) &&
  (!f.responsavel || rotuloDoResponsavel(d.responsavel) === f.responsavel) &&
  (!f.de || d.recebidaEm.slice(0, 10) >= f.de) &&
  (!f.ate || d.recebidaEm.slice(0, 10) <= f.ate);

const CAMPO = 'h-10 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm';

// D-121: a ação da linha. Só a demanda pendente muda de situação ao ser aberta por aqui; as outras apenas abrem.
const AcaoDaLinha: React.FC<{ demanda: DemandaJuridica }> = ({ demanda }) => {
  const { iniciarTratativaDaDemanda, openDemanda } = useEstOS();
  const abrir = <BotaoAbrirDemanda demanda={demanda} />;
  return (
    // D-134: sem responsável, a ação da linha é assumir; assumir não inicia a tratativa
    <ExecucaoDaAtividade chave={chave('demandas', demanda.id)} senao={abrir}>
      {demanda.situacao === 'Pendente' ? (
        <Botao
          tamanho="pequeno"
          className="w-full px-2.5"
          aria-label={`${rotuloDeInicio(demanda)} de ${demanda.codigo}`}
          onClick={() => {
            iniciarTratativaDaDemanda(demanda.id);
            openDemanda(demanda.id);
          }}
        >
          <Play />
          {rotuloDeInicio(demanda)}
        </Botao>
      ) : (
        abrir
      )}
    </ExecucaoDaAtividade>
  );
};

const ListaDeDemandas: React.FC = () => {
  const { demandas, pessoas, openDemanda, contratoDaDemanda, consultarContratoDaDemanda, solicitacaoDaDemanda } = useEstOS();
  const [busca, setBusca] = useState('');
  const [indicador, setIndicador] = useState<IndicadorDeDemandas>('total');
  const [filtros, setFiltros] = useState<Filtros>(SEM_FILTROS);
  const [cadastroAberto, setCadastroAberto] = useState(false);

  const listadas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return demandas
      .filter(
        (d) =>
          noIndicador[indicador](d) &&
          passaNosFiltros(d, filtros) &&
          (!q || d.codigo.toLowerCase().includes(q) || d.assunto.toLowerCase().includes(q))
      )
      .sort((a, b) => b.recebidaEm.localeCompare(a.recebidaEm));
  }, [demandas, indicador, filtros, busca]);

  const filtrando = Boolean(busca.trim()) || indicador !== 'total' || Object.values(filtros).some(Boolean);
  const limpar = () => {
    setBusca('');
    setIndicador('total');
    setFiltros(SEM_FILTROS);
  };

  const listas: Array<{ campo: FiltroDeLista; todos: string; rotulo: string; itens: string[]; exibir?: (v: string) => string }> = [
    {
      campo: 'empresa',
      rotulo: 'Empresa',
      todos: 'Todas as empresas',
      itens: empresasParaFiltro(demandas.map((d) => d.empresa).filter((e): e is GroupCompany => Boolean(e))),
      exibir: (e) => rotuloDaEmpresa(e as GroupCompany),
    },
    { campo: 'unidade', rotulo: 'Unidade', todos: 'Todas as unidades', itens: UNIDADES_OPERACIONAIS },
    { campo: 'departamento', rotulo: 'Departamento', todos: 'Todos os departamentos', itens: DEPARTAMENTOS_DO_ESTOS },
    { campo: 'tipo', rotulo: 'Tipo', todos: 'Todos os tipos', itens: tiposParaFiltro(demandas) },
    { campo: 'responsavel', rotulo: 'Responsável', todos: 'Todos os responsáveis', itens: [SEM_RESPONSAVEL, ...elegiveis(pessoas, 'Jurídico').map((u) => u.nome)] },
    { campo: 'prioridade', rotulo: 'Prioridade', todos: 'Todas as prioridades', itens: PRIORIDADES_DA_DEMANDA },
    { campo: 'situacao', rotulo: 'Situação', todos: 'Todas as situações', itens: SITUACOES_DA_DEMANDA },
  ];

  return (
    <div className="entrada-em-cascata space-y-6">
      <Cabecalho
        titulo="Demandas Jurídicas"
        descricao="Solicitações recebidas pelo Jurídico, com ou sem contrato relacionado"
        acoes={
          <Botao variante="laranja" tamanho="grande" onClick={() => setCadastroAberto(true)}>
            <Plus />
            <span>Nova demanda</span>
          </Botao>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 2xl:grid-cols-7">
        {INDICADORES.map((i) => (
          <CartaoDeNumero
            key={i.id}
            rotulo={i.rotulo}
            valor={demandas.filter(noIndicador[i.id]).length}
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

      <div className="space-y-3 rounded-3xl border border-border bg-card p-3.5 shadow-cartao">
        <div className="relative">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground/70" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            aria-label="Buscar demandas"
            placeholder="Buscar pelo código ou assunto da demanda..."
            className={`${CAMPO} pl-9`}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
          {listas.map((l) => (
            <select
              key={l.campo}
              aria-label={`Filtrar por ${l.rotulo.toLowerCase()}`}
              value={filtros[l.campo]}
              onChange={(e) => setFiltros({ ...filtros, [l.campo]: e.target.value })}
              className={CAMPO}
            >
              <option value="">{l.todos}</option>
              {l.itens.map((v) => (
                <option key={v} value={v}>
                  {l.exibir ? l.exibir(v) : v}
                </option>
              ))}
            </select>
          ))}
          <div role="group" aria-label="Período de recebimento" className="col-span-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground sm:flex-nowrap">
            <span className="w-full sm:w-auto">Recebidas de</span>
            <input
              type="date"
              aria-label="Recebidas de"
              value={filtros.de}
              onChange={(e) => setFiltros({ ...filtros, de: e.target.value })}
              className={`${CAMPO} min-w-0 flex-1`}
            />
            <span>até</span>
            <input
              type="date"
              aria-label="Recebidas até"
              value={filtros.ate}
              onChange={(e) => setFiltros({ ...filtros, ate: e.target.value })}
              className={`${CAMPO} min-w-0 flex-1`}
            />
          </div>
        </div>
        {filtrando && (
          <div className="flex items-center gap-3 border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
            <span className="tabular-nums">
              {listadas.length} de {demandas.length} demandas
            </span>
            <button type="button" onClick={limpar} className="font-medium text-primary hover:underline">
              Limpar filtros
            </button>
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-cartao">
        {listadas.length === 0 ? (
          <EstadoVazio semMoldura icone={BriefcaseBusiness} titulo="Nenhuma demanda encontrada" />
        ) : (
          <div className="overflow-x-auto">
            <table className="tabela tabela-compacta w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                  <th>Código</th>
                  <th>Assunto</th>
                  <th>Tipo</th>
                  <th>Empresa</th>
                  <th>Unidade</th>
                  <th>Solicitante</th>
                  <th>Contrato relacionado</th>
                  <th>Responsável</th>
                  <th>Recebimento</th>
                  <th>Prazo</th>
                  <th>Prioridade</th>
                  <th>Situação</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-xs">
                {listadas.map((d) => {
                  const contrato = contratoDaDemanda(d);
                  const solicitacao = solicitacaoDaDemanda(d);
                  return (
                    <tr key={d.id} className="transition-colors hover:bg-muted/40 [&>td]:py-3">
                      <td className="font-mono whitespace-nowrap">
                        <button type="button" onClick={() => openDemanda(d.id)} className="font-semibold text-primary hover:underline">
                          {d.codigo}
                        </button>
                      </td>
                      <td className="min-w-42 text-sm font-medium text-foreground">
                        <button type="button" onClick={() => openDemanda(d.id)} className="text-left hover:text-primary">
                          {d.assunto}
                        </button>
                        {/* D-124: demanda gerada pelo encaminhamento de Suprimentos, uma por versão da minuta */}
                        {d.validacao && (
                          <span className="mt-1 block space-y-1 text-xs font-normal text-muted-foreground">
                            <Selo tom="marca">{`${nomeDaMinuta(d.validacao, contrato)} · ${d.validacao.rodada}ª análise`}</Selo>
                            <span className="block">Origem: {ORIGEM_DA_VALIDACAO}</span>
                          </span>
                        )}
                        {/* D-138 */}
                        {solicitacao && (
                          <span className="mt-1 block space-y-1 text-xs font-normal text-muted-foreground">
                            {solicitacao.pedido && <Selo tom="atencao">Aguardando o solicitante</Selo>}
                            <span className="block">
                              Origem: Solicitação <span className="font-mono">{solicitacao.codigo}</span>
                            </span>
                          </span>
                        )}
                      </td>
                      <td>{d.tipo}</td>
                      <td>{d.empresa ? rotuloDaEmpresa(d.empresa) : '—'}</td>
                      <td>{d.unidade || '—'}</td>
                      <td>
                        <span className="block font-medium text-foreground">{d.solicitanteNome}</span>
                        <span className="text-muted-foreground">{d.departamento}</span>
                      </td>
                      <td className="font-mono whitespace-nowrap">
                        {contrato && d.validacao ? (
                          <>
                            <button
                              type="button"
                              onClick={() => consultarContratoDaDemanda(d.id)}
                              className="font-medium text-primary hover:underline"
                            >
                              {getContractDisplayCode(contrato)}
                            </button>
                            <span className="mt-0.5 block max-w-44 font-sans whitespace-normal text-muted-foreground">{contrato.contratadaNome}</span>
                          </>
                        ) : contrato ? (
                          <LinkDoContrato contratoId={contrato.id} className="font-medium text-primary hover:underline">
                            {getContractDisplayCode(contrato)}
                          </LinkDoContrato>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <ResponsavelDaAtividade chave={chave('demandas', d.id)} nome={d.responsavel} />
                      </td>
                      <td className="tabular-nums">{formatDateTimeBR(d.recebidaEm)}</td>
                      <td>
                        <PrazoDaDemanda demanda={d} />
                      </td>
                      <td>
                        {d.prioridade ? <SeloDePrioridade prioridade={d.prioridade} /> : '—'}
                      </td>
                      <td>
                        <StatusBadge status={d.situacao} />
                      </td>
                      <td>
                        <AcaoDaLinha demanda={d} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {cadastroAberto && <DemandaFormModal onClose={() => setCadastroAberto(false)} />}
    </div>
  );
};

// D-120: Jurídico › Demandas Jurídicas. Área restrita ao departamento Jurídico (RN01), na lista e no registro.
export const DemandasJuridicasView: React.FC = () => {
  const { nav, demandas, podeOperarDemandas } = useEstOS();
  if (!podeOperarDemandas) {
    return (
      <AcessoRestrito
        tela="Demandas Jurídicas"
        area="Jurídico"
        descricao="As demandas jurídicas são cadastradas e acompanhadas só pelo departamento Jurídico."
      />
    );
  }
  // D-123: o contrato encaminhado por Suprimentos é consultado aqui, a partir da demanda
  const demandaDeOrigem = nav.selectedContractId ? demandas.find((d) => d.id === nav.selectedDemandaId) : undefined;
  if (demandaDeOrigem) return <ContractDetailView contractId={nav.selectedContractId!} demandaDeOrigem={demandaDeOrigem} />;
  return nav.selectedDemandaId ? (
    <DemandaDetailView key={nav.selectedDemandaId} demandaId={nav.selectedDemandaId} />
  ) : (
    <ListaDeDemandas />
  );
};
