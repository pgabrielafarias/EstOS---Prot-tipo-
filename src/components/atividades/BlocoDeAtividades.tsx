import React from 'react';
import { ArrowRight, ListChecks, Play, X } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { formatDateBR } from '../../utils/formatters';
import { Atividade, atividadeExecutavel, naOrdemDePrioridade, prazoDaAtividade } from '../../utils/minhasAtividades';
import { LinkDoContrato } from '../legal/LinkDoContrato';
import { SeloDePrioridade } from '../legal/SinaisDaDemanda';
import { Botao } from '../ui/Botao';
import { EstadoVazio } from '../ui/EstadoVazio';
import { StatusBadge } from '../ui/StatusBadge';
import { Agrupamento } from './agrupamentos';
import { filtrarAtividades, FiltrosDasTarefas, FiltrosDeTarefas, SEM_FILTROS } from './FiltrosDasTarefas';

// D-133, D-136, D-137, D-140 e D-142: a listagem de todas as atividades ou, com um agrupamento selecionado, só das dele, em
// ordem de prioridade. A atividade abre o registro de origem; "Executar" abre direto a janela de execução do módulo, nas
// que têm uma.
export const BlocoDeAtividades: React.FC<{
  agrupamento: Omit<Agrupamento, 'id'>;
  atividades: Atividade[]; // sem os filtros
  filtros: FiltrosDeTarefas;
  onFiltros: (filtros: FiltrosDeTarefas) => void;
  onLimpar?: () => void; // desfaz a seleção do agrupamento; na visão geral, não há o que limpar
}> = ({ agrupamento: { titulo, descricao, icone: Icone }, atividades, filtros, onFiltros, onLimpar }) => {
  const { abrirAtividade, abrirRegistroDaAtividade } = useEstOS();
  const listadas = filtrarAtividades(atividades, filtros).sort(naOrdemDePrioridade);
  const filtrando = Object.values(filtros).some(Boolean);
  // Só a demanda jurídica tem prioridade: entre outras atividades, vai no texto, para a coluna não ficar quase vazia
  const comPrioridade = atividades.every((a) => a.prioridade);

  return (
    <section aria-label={titulo} className="min-w-0 overflow-hidden rounded-3xl border border-border bg-card shadow-cartao">
      <div className="space-y-3 px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <div className="flex min-w-0 items-center gap-3">
            <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
              <Icone className="size-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-foreground">{titulo}</h2>
              <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                <span aria-live="polite" className="font-medium text-foreground tabular-nums">
                  {filtrando && `${listadas.length} de `}
                  {atividades.length} {atividades.length === 1 ? 'atividade' : 'atividades'}
                </span>
                {filtrando ? (
                  <button type="button" onClick={() => onFiltros(SEM_FILTROS)} className="font-medium text-primary hover:underline">
                    Limpar filtros
                  </button>
                ) : (
                  <span>{descricao}</span>
                )}
              </p>
            </div>
          </div>
          {onLimpar && (
            <Botao variante="contorno" tamanho="pequeno" onClick={onLimpar}>
              <X />
              Limpar seleção
            </Botao>
          )}
        </div>
        <FiltrosDasTarefas atividades={atividades} filtros={filtros} onFiltros={onFiltros} />
      </div>

      {listadas.length === 0 ? (
        <div className="border-t border-border/60">
          <EstadoVazio
            semMoldura
            compacto
            icone={ListChecks}
            titulo={filtrando ? 'Nenhuma atividade com estes filtros' : 'Nenhuma atividade neste agrupamento'}
          />
        </div>
      ) : (
        <div className="overflow-x-auto border-t border-border/60">
          <table className="tabela w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                <th>Atividade</th>
                <th>Empresa e referência</th>
                <th>Prazo</th>
                <th>Situação</th>
                {comPrioridade && <th>Prioridade</th>}
                <th className="text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {listadas.map((a) => {
                const prazo = prazoDaAtividade(a);
                const atrasada = prazo === 'Atrasada';
                const proxima = prazo === 'Próxima do vencimento';
                const corDoPrazo = atrasada ? 'font-semibold text-urgente-forte' : proxima ? 'font-semibold text-atencao-forte' : '';
                const executa = atividadeExecutavel(a);
                return (
                  <tr key={a.chave} className="transition-colors hover:bg-muted/40 [&>td]:py-3">
                    <td className="min-w-48">
                      <button
                        type="button"
                        onClick={() => abrirRegistroDaAtividade(a.chave)}
                        className="text-left text-sm font-medium text-foreground hover:text-primary"
                      >
                        {a.descricao}
                      </button>
                      <span className="block text-muted-foreground">{[a.origem, a.detalhe, !comPrioridade && a.prioridade && `Prioridade ${a.prioridade.toLowerCase()}`].filter(Boolean).join(' · ')}</span>
                      {/* No celular as outras colunas ficam fora da vista */}
                      <span className={`block md:hidden ${corDoPrazo || 'text-muted-foreground'}`}>
                        {atrasada || proxima ? prazo : a.situacao}
                        {a.prazo && ` · prazo ${formatDateBR(a.prazo)}`}
                      </span>
                    </td>
                    <td>
                      {a.detalheDaReferencia && <span className="block text-foreground">{a.detalheDaReferencia}</span>}
                      {a.contratoId ? (
                        <LinkDoContrato
                          contratoId={a.contratoId}
                          className="font-mono font-semibold whitespace-nowrap text-primary hover:underline"
                        >
                          {a.referencia}
                        </LinkDoContrato>
                      ) : (
                        <span className="font-mono font-semibold whitespace-nowrap text-foreground">{a.referencia}</span>
                      )}
                    </td>
                    <td className="tabular-nums">
                      <span className={`block whitespace-nowrap ${corDoPrazo}`}>{a.prazo ? formatDateBR(a.prazo) : 'Sem prazo'}</span>
                      {proxima && <span className="block text-atencao-forte">Próxima do vencimento</span>}
                    </td>
                    <td>
                      <span className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={a.situacao} />
                        {atrasada && a.situacao !== 'Vencido' && <StatusBadge status="Atrasada" />}
                      </span>
                    </td>
                    {comPrioridade && <td>{a.prioridade ? <SeloDePrioridade prioridade={a.prioridade} /> : '—'}</td>}
                    <td className="text-right">
                      <Botao
                        variante={executa ? 'principal' : 'contorno'}
                        tamanho="pequeno"
                        aria-label={`${executa ? 'Executar' : 'Acessar'}: ${a.descricao}`}
                        onClick={() => abrirAtividade(a.chave)}
                      >
                        {executa ? <Play /> : <ArrowRight />}
                        {executa ? 'Executar' : 'Acessar'}
                      </Botao>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
