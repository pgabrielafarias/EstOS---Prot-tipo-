import React from 'react';
import { atividadeAtrasada, prazoDaAtividade } from '../../utils/minhasAtividades';
import { AgrupamentoComAtividades } from './agrupamentos';
import { SITUACOES_GERAIS } from './FiltrosDasTarefas';

const CARTAO = 'flex h-full w-full items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left';

/** "2 pendentes · 1 em andamento · 1 atrasada", sem o que está zerado. A cor fica só no que exige atenção. */
const resumo = ({ atividades }: AgrupamentoComAtividades) => {
  const quantas = (situacao: keyof typeof SITUACOES_GERAIS) => atividades.filter(SITUACOES_GERAIS[situacao]).length;
  const partes: Array<[quantidade: number, um: string, varios: string, cor?: string]> = [
    [quantas('Pendentes'), 'pendente', 'pendentes'],
    [quantas('Em andamento'), 'em andamento', 'em andamento'],
    [quantas('Finalizadas'), 'finalizada', 'finalizadas'],
    [atividades.filter(atividadeAtrasada).length, 'atrasada', 'atrasadas', 'font-medium text-urgente-forte'],
    [
      atividades.filter((a) => prazoDaAtividade(a) === 'Próxima do vencimento').length,
      'próxima do vencimento',
      'próximas do vencimento',
      'font-medium text-atencao-forte',
    ],
  ];
  return partes
    .filter(([n]) => n > 0)
    .map(([n, um, varios, cor], i) => (
      <React.Fragment key={um}>
        {i > 0 && ' · '}
        <span className={`whitespace-nowrap ${cor ?? ''}`}>
          {n} {n === 1 ? um : varios}
        </span>
      </React.Fragment>
    ));
};

// D-140 e D-142: os agrupamentos, em três colunas de cartões baixos e sem sombra, abaixo dos indicadores em destaque. Cada
// cartão é um seletor: restringe a listagem, o gráfico e as últimas atividades, na mesma página, e um novo clique desfaz a
// seleção. Os totais são sempre os do agrupamento inteiro, sem os filtros da listagem.
export const BlocosDeAgrupamento: React.FC<{
  agrupamentos: AgrupamentoComAtividades[];
  selecionado: string;
  onSelecionar: (id: string) => void;
}> = ({ agrupamentos, selecionado, onSelecionar }) => (
  <ul aria-label="Agrupamentos" className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
    {agrupamentos.map((g) => {
      const { id, titulo, icone: Icone, atividades } = g;
      const vazio = atividades.length === 0;
      const ativo = selecionado === id;
      const conteudo = (
        <>
          <span
            aria-hidden="true"
            className={`grid size-8 shrink-0 place-items-center rounded-xl transition-colors ${
              ativo ? 'bg-primary text-primary-foreground' : vazio ? 'bg-muted text-muted-foreground' : 'bg-primary/10 text-primary'
            }`}
          >
            <Icone className="size-4" />
          </span>
          <span className="min-w-0 flex-1 text-xs text-muted-foreground">
            <span className={`block text-sm leading-5 font-medium ${vazio ? '' : 'text-foreground'}`}>{titulo}</span>
            <span className="block">{vazio ? 'Nenhuma atividade' : resumo(g)}</span>
          </span>
          <span className={`shrink-0 text-base font-semibold tabular-nums ${vazio ? 'text-muted-foreground' : 'text-foreground'}`}>
            {atividades.length}
            <span className="sr-only"> {atividades.length === 1 ? 'atividade' : 'atividades'}</span>
          </span>
        </>
      );

      return (
        <li key={id}>
          {vazio ? (
            <div className={`${CARTAO} border-border/70 bg-card/50`}>{conteudo}</div>
          ) : (
            <button
              type="button"
              aria-pressed={ativo}
              onClick={() => onSelecionar(id)}
              className={`${CARTAO} transition-colors outline-none focus-visible:ring-4 focus-visible:ring-primary/25 ${
                ativo ? 'border-primary bg-primary/5 ring-2 ring-primary/20' : 'border-border bg-card hover:border-primary/40 hover:bg-primary/5'
              }`}
            >
              {conteudo}
            </button>
          )}
        </li>
      );
    })}
  </ul>
);
