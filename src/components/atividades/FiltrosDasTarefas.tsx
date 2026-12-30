import React from 'react';
import { Search } from 'lucide-react';
import { Atividade, atividadeEmAberto, prazoDaAtividade, PrazoDaAtividade } from '../../utils/minhasAtividades';

const CAMPO = 'h-10 w-full min-w-0 truncate rounded-xl border border-input bg-card px-3 py-2 text-sm';
const PRAZOS: PrazoDaAtividade[] = ['Atrasada', 'Próxima do vencimento', 'No prazo', 'Sem prazo'];

/** Situação comum a todos os processos, a mesma dos indicadores, dos agrupamentos e do gráfico. */
export const SITUACOES_GERAIS = {
  Pendentes: (a: Atividade) => a.grupo === 'Pendente',
  'Em andamento': (a: Atividade) => a.grupo === 'Em andamento',
  Finalizadas: (a: Atividade) => !atividadeEmAberto(a),
};

export const SEM_FILTROS = { busca: '', situacao: '', prazo: '', referencia: '' };
export type FiltrosDeTarefas = typeof SEM_FILTROS;

export function filtrarAtividades(atividades: Atividade[], f: FiltrosDeTarefas): Atividade[] {
  const busca = f.busca.trim().toLowerCase();
  const daSituacao = SITUACOES_GERAIS[f.situacao as keyof typeof SITUACOES_GERAIS] ?? ((a: Atividade) => a.situacao === f.situacao);
  return atividades.filter(
    (a) =>
      (!f.situacao || daSituacao(a)) &&
      (!f.prazo || prazoDaAtividade(a) === f.prazo) &&
      (!f.referencia || a.referencia === f.referencia) &&
      (!busca || [a.descricao, a.detalhe, a.referencia, a.detalheDaReferencia].some((t) => t?.toLowerCase().includes(busca)))
  );
}

/** Os filtros que valem para a listagem: sai a situação do processo ou a referência que ela não tem, e que não apareceria no campo. */
export const filtrosDaListagem = (f: FiltrosDeTarefas, atividades: Atividade[]): FiltrosDeTarefas => ({
  ...f,
  situacao: f.situacao in SITUACOES_GERAIS || atividades.some((a) => a.situacao === f.situacao) ? f.situacao : '',
  referencia: atividades.some((a) => a.referencia === f.referencia) ? f.referencia : '',
});

const unicos = (valores: string[]) => [...new Set(valores)].sort((a, b) => a.localeCompare(b));

// D-137 e D-140: uma linha de filtros para a listagem. O agrupamento é escolhido nos cartões; as opções de situação e de
// referência são as das atividades listadas.
export const FiltrosDasTarefas: React.FC<{
  atividades: Atividade[];
  filtros: FiltrosDeTarefas;
  onFiltros: (filtros: FiltrosDeTarefas) => void;
}> = ({ atividades, filtros, onFiltros }) => {
  const mudar = (campo: keyof FiltrosDeTarefas) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    onFiltros({ ...filtros, [campo]: e.target.value });
  const gerais = Object.keys(SITUACOES_GERAIS);
  const opcoes = (valores: string[]) =>
    valores.map((v) => (
      <option key={v} value={v}>
        {v}
      </option>
    ));

  return (
    <div role="search" aria-label="Pesquisa e filtros das atividades" className="grid grid-cols-2 gap-3 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
      <div className="relative col-span-2 md:col-span-1">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground/70" aria-hidden="true" />
        <input
          type="text"
          value={filtros.busca}
          onChange={mudar('busca')}
          aria-label="Pesquisar por descrição, referência ou empresa"
          title="Pesquisa na descrição, na referência e na empresa"
          placeholder="Pesquisar..."
          className={`${CAMPO} pl-9`}
        />
      </div>
      <select aria-label="Filtrar por situação" value={filtros.situacao} onChange={mudar('situacao')} className={CAMPO}>
        <option value="">Situação: todas</option>
        {opcoes(gerais)}
        <optgroup label="Situação no processo">
          {opcoes(unicos(atividades.map((a) => a.situacao)).filter((s) => !gerais.includes(s)))}
        </optgroup>
      </select>
      <select aria-label="Filtrar por prazo" value={filtros.prazo} onChange={mudar('prazo')} className={CAMPO}>
        <option value="">Prazo: todos</option>
        {opcoes(PRAZOS)}
      </select>
      <select
        aria-label="Filtrar por referência"
        value={filtros.referencia}
        onChange={mudar('referencia')}
        className={`${CAMPO} col-span-2 md:col-span-1`}
      >
        <option value="">Referência: todas</option>
        {opcoes(unicos(atividades.map((a) => a.referencia)))}
      </select>
    </div>
  );
};
