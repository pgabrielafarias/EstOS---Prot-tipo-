import React, { useRef, useState } from 'react';
import { AlertTriangle, CalendarClock, CheckCircle2, Clock, Inbox, ListChecks, type LucideIcon } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Cabecalho } from '../layout/Cabecalho';
import { CartaoDeNumero } from '../ui/CartaoDeNumero';
import { EstadoVazio } from '../ui/EstadoVazio';
import { TomDoSelo } from '../ui/Selo';
import { agrupar } from './agrupamentos';
import { BlocoDeAtividades } from './BlocoDeAtividades';
import { BlocosDeAgrupamento } from './BlocosDeAgrupamento';
import { filtrarAtividades, filtrosDaListagem, FiltrosDeTarefas, SEM_FILTROS } from './FiltrosDasTarefas';
import { GraficoDaSituacao } from './GraficoDaSituacao';
import { JanelaDaAtividade } from './JanelaDaAtividade';
import { UltimasAtividades } from './UltimasAtividades';

interface Indicador {
  rotulo: string;
  dica: string;
  icone: LucideIcon;
  tom: TomDoSelo; // a cor da situação, a mesma dos selos e do gráfico; o número só tem cor no que exige atenção
  corDoValor?: TomDoSelo;
  filtros: Pick<FiltrosDeTarefas, 'situacao' | 'prazo'>; // o que o indicador conta, e o que ele filtra na listagem
}

const INDICADORES: Indicador[] = [
  { rotulo: 'Total de atividades', dica: 'De todos os processos', icone: ListChecks, tom: 'marca', filtros: { situacao: '', prazo: '' } },
  { rotulo: 'Pendentes', dica: 'Ainda não iniciadas', icone: Inbox, tom: 'atencao', filtros: { situacao: 'Pendentes', prazo: '' } },
  { rotulo: 'Em andamento', dica: 'Em tratamento', icone: Clock, tom: 'marca', filtros: { situacao: 'Em andamento', prazo: '' } },
  {
    rotulo: 'Atrasadas',
    dica: 'Em aberto, prazo vencido',
    icone: AlertTriangle,
    tom: 'urgente',
    corDoValor: 'urgente',
    filtros: { situacao: '', prazo: 'Atrasada' },
  },
  {
    rotulo: 'Próximas do vencimento',
    dica: 'No alerta do processo',
    icone: CalendarClock,
    tom: 'atencao',
    corDoValor: 'atencao',
    filtros: { situacao: '', prazo: 'Próxima do vencimento' },
  },
  { rotulo: 'Finalizadas', dica: 'Concluídas', icone: CheckCircle2, tom: 'bom', filtros: { situacao: 'Finalizadas', prazo: '' } },
];

const TODAS_AS_ATIVIDADES = { titulo: 'Todas as atividades', descricao: 'De todos os agrupamentos', icone: ListChecks };

// D-133: Minhas Atividades, o acompanhamento individual do que está com quem usa o EstOS. A visão gerencial do departamento
// continua em Controle.
// D-137: a mesma tela para todos os departamentos. Cada atividade é um registro só, em um agrupamento só.
// D-140: uma página só, sem abas: indicadores, agrupamentos e a área inferior.
// D-142: a área inferior abre na visão geral, com a listagem e, ao lado, o gráfico e as últimas atividades. Os três leem as
// mesmas atividades, com os mesmos filtros; o agrupamento selecionado restringe os três. Os indicadores não mudam de total.
export const MinhasAtividadesView: React.FC = () => {
  const { minhasAtividades, registroDaAtividade, nav, navigateTo, currentUser } = useEstOS();
  const [selecao, setSelecao] = useState(''); // agrupamento; sem valor, a visão geral
  const [filtros, setFiltros] = useState(SEM_FILTROS);
  const area = useRef<HTMLDivElement>(null);
  const registro = nav.selectedAtividadeId ? registroDaAtividade(nav.selectedAtividadeId) : undefined;

  const agrupamentos = agrupar(minhasAtividades, currentUser.area);
  // Sem as atividades dele, o agrupamento que não é fixo sai da tela, e a página volta à visão geral
  const agrupamento = agrupamentos.find((g) => g.id === selecao && g.atividades.length > 0);
  const atividades = agrupamento?.atividades ?? minhasAtividades;
  const { titulo } = agrupamento ?? TODAS_AS_ATIVIDADES;
  const filtrosEmUso = filtrosDaListagem(filtros, atividades);
  const filtrando = Object.values(filtrosEmUso).some(Boolean);
  const listadas = filtrarAtividades(atividades, filtrosEmUso);
  // Canceladas, congeladas e não aplicáveis contam como finalizadas; o cartão diz quantas são
  const semConclusao = minhasAtividades.filter((a) => a.grupo === 'Encerrada').length;

  // Só rola quando a listagem está no fim da janela, como no celular, e só até a metade: os cartões continuam à vista
  const mostrarListagem = () =>
    requestAnimationFrame(() => {
      const topo = area.current?.getBoundingClientRect().top ?? 0;
      if (topo > window.innerHeight * 0.65) window.scrollBy({ top: topo - window.innerHeight / 2, behavior: 'smooth' });
    });

  const limparSelecao = () => {
    setSelecao('');
    setFiltros(SEM_FILTROS);
  };

  const selecionarAgrupamento = (id: string) => {
    if (id === agrupamento?.id) return limparSelecao();
    setFiltros(filtrosDaListagem(filtros, agrupamentos.find((g) => g.id === id)?.atividades ?? []));
    setSelecao(id);
    mostrarListagem();
  };

  const ehTotal = (i: Indicador) => !i.filtros.situacao && !i.filtros.prazo;
  // O total é a própria visão geral: não fica marcado, e clicar nele volta a ela
  const indicadorAtivo = (i: Indicador) =>
    !ehTotal(i) && i.filtros.situacao === filtrosEmUso.situacao && i.filtros.prazo === filtrosEmUso.prazo;

  // Filtra a listagem, seja a geral ou a do agrupamento selecionado. Clicar de novo desfaz
  const alternarIndicador = (i: Indicador) => {
    if (indicadorAtivo(i)) return setFiltros({ ...filtrosEmUso, situacao: '', prazo: '' });
    if (ehTotal(i)) limparSelecao();
    else setFiltros({ ...filtrosEmUso, ...i.filtros });
    mostrarListagem();
  };

  return (
    <div className="entrada-em-cascata space-y-4">
      <Cabecalho titulo="Minhas Atividades" descricao={`Atribuídas a ${currentUser.nome} · ${currentUser.area}`} />

      <section aria-label="Indicadores gerais" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {INDICADORES.map((i) => (
          <CartaoDeNumero
            key={i.rotulo}
            destaque
            rotulo={i.rotulo}
            valor={filtrarAtividades(minhasAtividades, { ...SEM_FILTROS, ...i.filtros }).length}
            detalhe={i.rotulo === 'Finalizadas' && semConclusao > 0 ? `${semConclusao} sem conclusão` : undefined}
            dica={i.dica}
            icone={i.icone}
            tom={i.tom}
            corDoValor={i.corDoValor}
            ativo={indicadorAtivo(i)}
            onClick={minhasAtividades.length > 0 ? () => alternarIndicador(i) : undefined}
          />
        ))}
      </section>

      {minhasAtividades.length === 0 ? (
        <EstadoVazio
          icone={ListChecks}
          titulo="Nenhuma atividade atribuída a você"
          descricao="O que for atribuído a você, ou que você assumir, em qualquer módulo do EstOS aparece aqui."
        />
      ) : (
        <BlocosDeAgrupamento agrupamentos={agrupamentos} selecionado={agrupamento?.id ?? ''} onSelecionar={selecionarAgrupamento} />
      )}

      {minhasAtividades.length > 0 && (
        <div ref={area} className="grid gap-4 xl:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]">
          <BlocoDeAtividades
            agrupamento={agrupamento ?? TODAS_AS_ATIVIDADES}
            atividades={atividades}
            filtros={filtrosEmUso}
            onFiltros={setFiltros}
            onLimpar={agrupamento && limparSelecao}
          />
          <div className="flex min-w-0 flex-col gap-4">
            <GraficoDaSituacao titulo={titulo} atividades={listadas} filtrando={filtrando} />
            <UltimasAtividades titulo={titulo} atividades={listadas} filtrando={filtrando} />
          </div>
        </div>
      )}

      {registro && (
        <JanelaDaAtividade
          key={registro.atividade.chave}
          registro={registro}
          onClose={() => navigateTo('minhas-atividades')}
        />
      )}
    </div>
  );
};
