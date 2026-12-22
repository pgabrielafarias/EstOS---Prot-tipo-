import React from 'react';
import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import { CommercialItem, EtapaDoCronograma, SituacaoDaExecucao } from '../../types/estos';
import { StatusBadge } from '../ui/StatusBadge';
import { Selo } from '../ui/Selo';
import { SITUACOES_DA_EXECUCAO, situacaoExibida } from '../../utils/cronogramaDoContrato';
import { TIPOS_DE_ETAPA } from '../../utils/condicoesDeExecucao';
import { formatDateBR, formatDateTimeBR } from '../../utils/formatters';

// Cronograma de execução do contrato (D-91): etapas por item e coligada, independentes da vigência
// jurídica. Edição no cadastro do contrato; na página do contrato, só consulta.

const CAMPO = 'mt-1 w-full px-2 py-1.5 text-xs bg-card border border-input rounded-lg';
const ROTULO = 'text-xs font-medium text-muted-foreground';
const data = (d?: string) => (d ? formatDateBR(d) : '—');
const periodo = (inicio?: string, fim?: string) => (inicio || fim ? `${data(inicio)} a ${data(fim)}` : '—');

interface CronogramaDeExecucaoProps {
  cronograma: EtapaDoCronograma[];
  onChange?: (cronograma: EtapaDoCronograma[]) => void; // ausente = só consulta
  itens?: CommercialItem[]; // itens do contrato, para incluir etapas manualmente
  numeroDaProposta?: (propostaId: string) => string;
}

export const CronogramaDeExecucao: React.FC<CronogramaDeExecucaoProps> = ({
  cronograma,
  onChange,
  itens = [],
  numeroDaProposta = (id) => id,
}) => {
  if (!onChange) {
    if (cronograma.length === 0)
      return <p className="text-xs text-muted-foreground">Nenhuma etapa de execução registrada para este contrato.</p>;
    return (
      <div className="overflow-x-auto border border-border rounded-lg">
        <table className="tabela w-full text-left border-collapse text-xs">
          <thead>
            <tr>
              <th className="py-2 px-3">Item / Coligada</th>
              <th className="py-2 px-3">Etapa</th>
              <th className="py-2 px-3">Prazo negociado</th>
              <th className="py-2 px-3">Marco inicial</th>
              <th className="py-2 px-3">Previsto</th>
              <th className="py-2 px-3">Efetivo</th>
              <th className="py-2 px-3">Situação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {cronograma.map((e) => {
              const ajustada =
                Boolean(e.propostaId) &&
                ((e.dataPrevistaInicio || '') !== (e.negociadoInicio || '') ||
                  (e.dataPrevistaConclusao || '') !== (e.negociadoConclusao || ''));
              return (
                <tr key={e.id}>
                  <td className="py-2 px-3">
                    <div className="font-medium text-foreground">{e.itemDescricao}</div>
                    <div className="text-muted-foreground">{e.coligada || '—'}</div>
                  </td>
                  <td className="py-2 px-3 font-medium text-foreground">{e.etapa}</td>
                  <td className="py-2 px-3 text-muted-foreground">
                    {e.propostaId ? e.prazoNegociado : 'Incluída pelo Jurídico'}
                  </td>
                  <td className="py-2 px-3 text-muted-foreground">{e.marco || '—'}</td>
                  <td className="py-2 px-3 tabular-nums">
                    {periodo(e.dataPrevistaInicio, e.dataPrevistaConclusao)}
                    {ajustada && (
                      <div className="text-muted-foreground">
                        Negociado: {periodo(e.negociadoInicio, e.negociadoConclusao)}
                      </div>
                    )}
                  </td>
                  <td className="py-2 px-3 tabular-nums">{periodo(e.dataEfetivaInicio, e.dataEfetivaConclusao)}</td>
                  <td className="py-2 px-3">
                    <StatusBadge status={situacaoExibida(e)} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  const alterar = (id: string, patch: Partial<EtapaDoCronograma>) =>
    onChange(cronograma.map((e) => (e.id === id ? { ...e, ...patch } : e)));

  const incluir = () => {
    const item = itens[0];
    onChange([
      ...cronograma,
      {
        id: `cr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        itemId: item?.id,
        itemDescricao: item?.descricao || '',
        coligada: item?.coligada,
        etapa: '',
        prazoNegociado: '',
        situacao: 'Não iniciada',
        historico: [],
      },
    ]);
  };

  return (
    <div className="space-y-2">
      {cronograma.length === 0 && (
        <p className="text-xs text-muted-foreground">
          Nenhuma etapa de execução. O cronograma é opcional e se adapta ao objeto contratado.
        </p>
      )}
      {cronograma.map((e) => {
        const manual = !e.propostaId;
        const exibida = situacaoExibida(e);
        return (
          <div key={e.id} className="p-2.5 bg-muted/30 border border-border rounded-lg space-y-2">
            {manual ? (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end">
                <label className="block md:col-span-6">
                  <span className={ROTULO}>Item de escopo *</span>
                  {itens.length > 0 ? (
                    <select
                      value={e.itemId || ''}
                      onChange={(ev) => {
                        const it = itens.find((i) => i.id === ev.target.value);
                        alterar(e.id, { itemId: it?.id, itemDescricao: it?.descricao || '', coligada: it?.coligada });
                      }}
                      className={CAMPO}
                    >
                      <option value="">Selecione o item</option>
                      {itens.map((it) => (
                        <option key={`${it.propostaOrigemId || ''}-${it.id}`} value={it.id}>
                          {it.descricao || 'Item sem descrição'}
                          {it.coligada ? ` · ${it.coligada}` : ''}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={e.itemDescricao}
                      onChange={(ev) => alterar(e.id, { itemDescricao: ev.target.value })}
                      placeholder="Descrição do item"
                      className={CAMPO}
                    />
                  )}
                </label>
                <label className="block md:col-span-5">
                  <span className={ROTULO}>Etapa de execução *</span>
                  <input
                    type="text"
                    list="tipos-de-etapa"
                    value={e.etapa}
                    onChange={(ev) => alterar(e.id, { etapa: ev.target.value })}
                    placeholder="Selecione ou digite"
                    className={CAMPO}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => onChange(cronograma.filter((x) => x.id !== e.id))}
                  className="md:col-span-1 mb-1.5 justify-self-end p-0.5 text-muted-foreground/70 hover:text-urgente"
                  title="Remover etapa incluída pelo Jurídico"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-start justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <div>
                    <span className="font-semibold text-foreground">{e.etapa}</span>
                    <span className="text-muted-foreground">
                      {' '}
                      · {e.itemDescricao} · {e.coligada || 'coligada não informada'}
                    </span>
                  </div>
                  <div className="text-muted-foreground">
                    Negociado: {e.prazoNegociado}
                    {e.marco ? ` · Marco inicial: ${e.marco}` : ''}
                  </div>
                </div>
                <Selo tom="marca">Proposta {numeroDaProposta(e.propostaId!)}</Selo>
              </div>
            )}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
              {(
                [
                  ['dataPrevistaInicio', 'Início previsto', 'negociadoInicio'],
                  ['dataPrevistaConclusao', 'Conclusão prevista', 'negociadoConclusao'],
                  ['dataEfetivaInicio', 'Início efetivo', undefined],
                  ['dataEfetivaConclusao', 'Conclusão efetiva', undefined],
                ] as const
              ).map(([campo, rotulo, negociado]) => (
                <label key={campo} className="block">
                  <span className={ROTULO}>{rotulo}</span>
                  <input
                    type="date"
                    value={e[campo] || ''}
                    onChange={(ev) => alterar(e.id, { [campo]: ev.target.value || undefined })}
                    className={CAMPO}
                  />
                  {negociado && !manual && (e[campo] || '') !== (e[negociado] || '') && (
                    <span className="block mt-0.5 text-[11px] text-muted-foreground">
                      Negociado: {e[negociado] ? formatDateBR(e[negociado]) : 'sem data'}
                    </span>
                  )}
                </label>
              ))}
              <label className="block">
                <span className={ROTULO}>Situação da execução</span>
                <select
                  value={e.situacao}
                  onChange={(ev) => alterar(e.id, { situacao: ev.target.value as SituacaoDaExecucao })}
                  className={CAMPO}
                >
                  {SITUACOES_DA_EXECUCAO.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                {exibida === 'Atrasada' && (
                  <span className="block mt-0.5 text-[11px] font-semibold text-urgente-forte">
                    Atrasada: conclusão prevista vencida
                  </span>
                )}
              </label>
            </div>
            {e.historico.length > 0 && (
              <details className="group text-xs">
                <summary className="inline-flex items-center gap-1 cursor-pointer select-none list-none text-muted-foreground [&::-webkit-details-marker]:hidden">
                  <ChevronDown className="w-3 h-3 transition-transform -rotate-90 group-open:rotate-0" />
                  Histórico da etapa ({e.historico.length})
                </summary>
                <ul className="mt-1 ml-4 space-y-0.5 text-muted-foreground">
                  {e.historico.map((h) => (
                    <li key={h.id}>
                      <span className="tabular-nums">{formatDateTimeBR(h.data)}</span> · {h.usuario} ·{' '}
                      <span className="text-foreground">{h.acao}</span>
                      {h.detalhe ? ` — ${h.detalhe}` : ''}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        );
      })}
      <datalist id="tipos-de-etapa">
        {TIPOS_DE_ETAPA.filter((t) => t !== 'Outra etapa').map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>
      <button
        type="button"
        onClick={incluir}
        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>Incluir etapa</span>
      </button>
    </div>
  );
};
