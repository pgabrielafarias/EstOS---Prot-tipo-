import React from 'react';
import { History } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { formatDateTimeBR } from '../../utils/formatters';
import type { Atividade } from '../../utils/minhasAtividades';
import { EstadoVazio } from '../ui/EstadoVazio';
import { TomDoSelo } from '../ui/Selo';
import { StatusBadge, tomDaSituacao } from '../ui/StatusBadge';
import { agrupamentoDaAtividade } from './agrupamentos';

const PONTO: Record<TomDoSelo, string> = {
  urgente: 'bg-urgente',
  atencao: 'bg-atencao',
  bom: 'bg-bom',
  marca: 'bg-primary',
  neutro: 'bg-muted-foreground/40',
};

/** Até aqui o cartão tem a altura dos registros; acima, acompanha a da listagem ao lado e os demais ficam na rolagem. */
const SEM_ROLAGEM = 5;

// D-142: o que aconteceu nas atividades da listagem, do histórico que cada módulo guarda, a mais recente primeiro. A mesma
// atividade aparece tantas vezes quantas foi movimentada; o ponto e o selo são da situação dela hoje.
export const UltimasAtividades: React.FC<{ titulo: string; atividades: Atividade[]; filtrando: boolean }> = ({
  titulo,
  atividades,
  filtrando,
}) => {
  const { movimentacoesDasAtividades, abrirRegistroDaAtividade } = useEstOS();
  const movimentacoes = movimentacoesDasAtividades(atividades);
  const rola = movimentacoes.length > SEM_ROLAGEM;

  return (
    <div className={`relative ${rola ? 'xl:min-h-[28rem] xl:flex-1' : ''}`}>
      <section
        aria-label="Últimas atividades"
        className={`flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-cartao ${
          rola ? 'max-h-[32rem] xl:absolute xl:inset-x-0 xl:top-0 xl:max-h-full' : ''
        }`}
      >
        <div className="px-5 pt-4 pb-3">
          <h2 className="text-sm font-semibold text-foreground">Últimas atividades</h2>
          <p className="text-xs text-muted-foreground">
            {titulo}
            {movimentacoes.length > 0 && ` · ${movimentacoes.length} ${movimentacoes.length === 1 ? 'movimentação' : 'movimentações'}`}
            {filtrando && ' · com os filtros aplicados'}
          </p>
        </div>

        {movimentacoes.length === 0 ? (
          <div className="border-t border-border/60">
            <EstadoVazio
              semMoldura
              compacto
              icone={History}
              titulo="Nenhuma movimentação registrada"
              descricao={atividades.length > 0 ? 'Estas atividades ainda não têm histórico no módulo de origem.' : undefined}
            />
          </div>
        ) : (
          <ol className="min-h-0 overflow-y-auto border-t border-border/60 px-5 py-4">
            {movimentacoes.map(({ id, atividade: a, data, acao, usuario }, i) => (
              <li key={id} className="relative pb-4 pl-5 last:pb-0">
                <span
                  aria-hidden="true"
                  className={`absolute top-1.5 left-0 size-2 rounded-full ${PONTO[tomDaSituacao(a.situacao)]}`}
                />
                {i < movimentacoes.length - 1 && (
                  <span aria-hidden="true" className="absolute top-4 -bottom-1 left-[3px] w-px bg-border" />
                )}
                <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
                  <time dateTime={data.replace(' ', 'T')} className="text-xs leading-5 whitespace-nowrap text-muted-foreground tabular-nums">
                    {formatDateTimeBR(data)}
                  </time>
                  <StatusBadge status={a.situacao} />
                </div>
                <p className="mt-1 text-xs font-semibold break-words text-foreground" title={usuario && `Registrada por ${usuario}`}>
                  {acao}
                </p>
                <button
                  type="button"
                  onClick={() => abrirRegistroDaAtividade(a.chave)}
                  className="mt-0.5 block text-left text-xs break-words text-foreground hover:text-primary hover:underline"
                >
                  {a.descricao}
                </button>
                <p className="text-xs text-muted-foreground">
                  {agrupamentoDaAtividade(a).titulo} · {a.referencia}
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
};
