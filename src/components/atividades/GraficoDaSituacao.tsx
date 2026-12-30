import React from 'react';
import { Atividade } from '../../utils/minhasAtividades';
import { DonutChart } from '../legal/ExecutiveCharts';
import { SITUACOES_GERAIS } from './FiltrosDasTarefas';

// As cores dos selos de situação: Pendente, Em andamento e Concluída
const COR_DA_SITUACAO: Record<keyof typeof SITUACOES_GERAIS, string> = {
  Pendentes: 'var(--atencao-vivo)',
  'Em andamento': 'var(--primary)',
  Finalizadas: 'var(--bom-vivo)',
};

// D-140 e D-142: a distribuição das atividades da listagem, das mesmas linhas e com os mesmos filtros. Cada atividade tem uma
// situação só, por isso a rosca soma o total. O prazo é indicador à parte (D-135) e fica nos indicadores e nos agrupamentos:
// a atrasada também é pendente ou está em andamento, e entraria duas vezes na rosca.
export const GraficoDaSituacao: React.FC<{ titulo: string; atividades: Atividade[]; filtrando: boolean }> = ({
  titulo,
  atividades,
  filtrando,
}) => (
  <section aria-label="Situação das atividades" className="rounded-3xl border border-border bg-card px-5 py-4 shadow-cartao">
    <h2 className="text-sm font-semibold text-foreground">Situação das atividades</h2>
    <p className="mb-3 text-xs text-muted-foreground">
      {titulo}
      {filtrando && ' · com os filtros aplicados'}
    </p>
    <DonutChart
      compacto
      centerLabel={atividades.length === 1 ? 'Atividade' : 'Atividades'}
      emptyText="Nenhuma atividade para mostrar."
      data={Object.entries(SITUACOES_GERAIS).map(([situacao, pertence]) => ({
        key: situacao,
        label: situacao,
        value: atividades.filter(pertence).length,
        color: COR_DA_SITUACAO[situacao as keyof typeof SITUACOES_GERAIS],
      }))}
    />
  </section>
);
