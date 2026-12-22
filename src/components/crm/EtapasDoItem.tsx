import React, { useState } from 'react';
import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import {
  CommercialItem,
  DefinicaoDaCondicao,
  EtapaDeExecucao,
  GarantiaDoItem,
  TipoDeEtapa,
  UnidadeDePrazo,
} from '../../types/estos';
import { CampoNumerico } from '../ui/CampoNumerico';
import {
  CategoriaDeCondicao,
  categoriasDisponiveis,
  CONFIGURACAO_DA_ETAPA,
  DEFINICOES,
  descreverEtapa,
  descreverGarantia,
  MARCOS_DA_GARANTIA,
  marcosDaEtapa,
  nomeDaEtapa,
  novaEtapa,
  OUTRA_CONDICAO,
  OUTRO_EVENTO,
  resumoDasCondicoes,
  SEM_CONDICOES,
  UNIDADES_DE_GARANTIA,
  UNIDADES_DE_PERIODO,
} from '../../utils/condicoesDeExecucao';
import { prazosInformados } from '../../utils/prazosDoItem';

// Seção "Prazos e condições de execução" de um item da proposta (D-91). Só os campos pertinentes a
// cada etapa aparecem; nenhum é obrigatório, e "A definir" / "Não aplicável" não pedem prazos.
// D-94: o item começa sem nenhuma etapa ou condição (nem garantia). O Comercial seleciona a categoria
// e depois usa "Adicionar outra etapa"; só "Outra etapa" pode se repetir no mesmo item.

const CAMPO = 'mt-1 w-full px-2 py-1.5 text-xs bg-card border border-input rounded-lg';
const ROTULO = 'text-xs font-medium text-muted-foreground';

interface EtapasDoItemProps {
  item: CommercialItem;
  onChange: (patch: Pick<CommercialItem, 'etapas' | 'garantia'>) => void;
}

export const EtapasDoItem: React.FC<EtapasDoItemProps> = ({ item, onChange }) => {
  const [escolhendo, setEscolhendo] = useState(false);
  const etapas = item.etapas || [];
  const semCondicoes = etapas.length === 0 && !item.garantia;
  const disponiveis = categoriasDisponiveis(item);
  const textoAnterior = etapas.length === 0 ? prazosInformados(item.prazos) : [];

  const alterarEtapa = (id: string, patch: Partial<EtapaDeExecucao>) =>
    onChange({ etapas: etapas.map((e) => (e.id === id ? { ...e, ...patch } : e)), garantia: item.garantia });
  const incluir = (tipo: TipoDeEtapa) => onChange({ etapas: [...etapas, novaEtapa(tipo)], garantia: item.garantia });
  const remover = (id: string) => onChange({ etapas: etapas.filter((e) => e.id !== id), garantia: item.garantia });
  const alterarGarantia = (g?: GarantiaDoItem) => onChange({ etapas: item.etapas, garantia: g });

  const adicionar = (categoria: CategoriaDeCondicao) => {
    if (categoria === 'Garantia') alterarGarantia({ definicao: 'Definida', unidade: 'meses' });
    else incluir(categoria);
    setEscolhendo(false);
  };

  return (
    <details className="group md:col-span-12 bg-card border border-dashed border-border rounded-lg">
      <summary className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-xs cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden">
        <ChevronDown className="w-3.5 h-3.5 text-muted-foreground transition-transform -rotate-90 group-open:rotate-0" />
        <span className="font-medium text-foreground">Prazos e condições de execução</span>
        <span className="text-muted-foreground">{resumoDasCondicoes(item)}</span>
      </summary>
      <div className="px-3 pb-3 pt-2.5 space-y-2.5 border-t border-dashed border-border">
        {textoAnterior.length > 0 && (
          <div className="p-2.5 text-xs bg-muted/50 border border-border rounded-lg">
            <span className="font-medium text-foreground">Texto anterior</span>{' '}
            <span className="text-muted-foreground">(informado antes da estrutura nova, só leitura):</span>{' '}
            {textoAnterior.map((p) => `${p.rotulo} ${p.valor}`).join(' · ')}
          </div>
        )}

        {semCondicoes && <p className="text-xs text-muted-foreground">{SEM_CONDICOES}.</p>}

        {etapas.map((e) => {
          const cfg = CONFIGURACAO_DA_ETAPA[e.tipo];
          return (
            <div key={e.id} className="p-2.5 bg-muted/30 border border-border rounded-lg space-y-2">
              <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-[9rem]">
                  <span className={ROTULO}>Etapa</span>
                  {e.tipo === 'Outra etapa' ? (
                    <input
                      type="text"
                      value={e.nomeOutra || ''}
                      onChange={(ev) => alterarEtapa(e.id, { nomeOutra: ev.target.value })}
                      placeholder="Nome da etapa"
                      aria-label="Nome da etapa"
                      className={CAMPO}
                    />
                  ) : (
                    <div className="mt-1 px-2 py-1.5 text-xs font-semibold text-foreground">{e.tipo}</div>
                  )}
                </div>
                <label className="block w-52">
                  <span className={ROTULO}>Condição</span>
                  <select
                    value={e.definicao}
                    onChange={(ev) => alterarEtapa(e.id, { definicao: ev.target.value as DefinicaoDaCondicao })}
                    className={CAMPO}
                  >
                    {DEFINICOES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="flex-1 min-w-[12rem] pb-1.5 text-xs text-muted-foreground italic">{descreverEtapa(e)}</p>
                <button
                  type="button"
                  onClick={() => remover(e.id)}
                  className="mb-1.5 p-0.5 text-muted-foreground/70 hover:text-urgente"
                  title={`Remover etapa ${nomeDaEtapa(e)}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {e.definicao === 'Definida' && (
                <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
                  <label className="block">
                    <span className={ROTULO}>{cfg.rotuloDuracao}</span>
                    <CampoNumerico
                      min={0}
                      zeroComoVazio
                      placeholder="—"
                      value={e.duracao ?? null}
                      onValueChange={(n) => alterarEtapa(e.id, { duracao: n ?? undefined })}
                      className={`${CAMPO} font-mono`}
                    />
                  </label>
                  <label className="block">
                    <span className={ROTULO}>Unidade</span>
                    <select
                      value={e.unidade || cfg.unidades[0]}
                      onChange={(ev) => alterarEtapa(e.id, { unidade: ev.target.value as UnidadeDePrazo })}
                      className={CAMPO}
                    >
                      {cfg.unidades.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </label>
                  {cfg.marco && (
                    <label className="block md:col-span-2">
                      <span className={ROTULO}>Marco inicial da contagem{(e.duracao ?? 0) > 0 ? ' *' : ''}</span>
                      <select
                        value={e.marco || ''}
                        onChange={(ev) => alterarEtapa(e.id, { marco: ev.target.value || undefined })}
                        className={CAMPO}
                      >
                        <option value="">Selecione</option>
                        {marcosDaEtapa(e.tipo).map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {cfg.marco && e.marco === OUTRO_EVENTO && (
                    <label className="block md:col-span-2">
                      <span className={ROTULO}>Qual evento? *</span>
                      <input
                        type="text"
                        value={e.marcoOutro || ''}
                        onChange={(ev) => alterarEtapa(e.id, { marcoOutro: ev.target.value })}
                        placeholder="Ex.: a conclusão das obras civis pelo cliente"
                        className={CAMPO}
                      />
                    </label>
                  )}
                  {cfg.periodoMinimo && (
                    <>
                      <label className="block">
                        <span className={ROTULO}>Período mínimo de permanência</span>
                        <CampoNumerico
                          min={0}
                          zeroComoVazio
                          placeholder="—"
                          value={e.periodoMinimo ?? null}
                          onValueChange={(n) => alterarEtapa(e.id, { periodoMinimo: n ?? undefined })}
                          className={`${CAMPO} font-mono`}
                        />
                      </label>
                      <label className="block">
                        <span className={ROTULO}>Unidade do período mínimo</span>
                        <select
                          value={e.unidadePeriodoMinimo || 'meses'}
                          onChange={(ev) =>
                            alterarEtapa(e.id, { unidadePeriodoMinimo: ev.target.value as UnidadeDePrazo })
                          }
                          className={CAMPO}
                        >
                          {UNIDADES_DE_PERIODO.map((u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                        </select>
                      </label>
                    </>
                  )}
                  {cfg.datas.map(({ campo, rotulo }) => (
                    <label key={campo} className="block">
                      <span className={ROTULO}>{rotulo}</span>
                      <input
                        type="date"
                        value={e[campo] || ''}
                        onChange={(ev) => alterarEtapa(e.id, { [campo]: ev.target.value || undefined })}
                        className={CAMPO}
                      />
                    </label>
                  ))}
                  <label className="block md:col-span-6">
                    <span className={ROTULO}>{cfg.rotuloComplemento} (opcional)</span>
                    <input
                      type="text"
                      value={e.condicaoComplementar || ''}
                      onChange={(ev) => alterarEtapa(e.id, { condicaoComplementar: ev.target.value })}
                      className={CAMPO}
                    />
                  </label>
                </div>
              )}
            </div>
          );
        })}

        {/* Garantia estruturada do item: só aparece quando o Comercial a seleciona (D-94) */}
        {item.garantia && (
          <div className="p-2.5 bg-muted/30 border border-border rounded-lg space-y-2">
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-[9rem]">
                <span className={ROTULO}>Condição</span>
                <div className="mt-1 px-2 py-1.5 text-xs font-semibold text-foreground">Garantia</div>
              </div>
              <label className="block w-52">
                <span className={ROTULO}>Situação da garantia</span>
                <select
                  value={item.garantia.definicao}
                  onChange={(ev) =>
                    alterarGarantia({ ...item.garantia!, definicao: ev.target.value as DefinicaoDaCondicao })
                  }
                  className={CAMPO}
                >
                  {DEFINICOES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
              <p className="flex-1 min-w-[12rem] pb-1.5 text-xs text-muted-foreground italic">
                {descreverGarantia(item.garantia)}
              </p>
              <button
                type="button"
                onClick={() => alterarGarantia(undefined)}
                className="mb-1.5 p-0.5 text-muted-foreground/70 hover:text-urgente"
                title="Remover garantia"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            {item.garantia.definicao === 'Definida' && (
              <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
                <label className="block">
                  <span className={ROTULO}>Prazo de garantia *</span>
                  <CampoNumerico
                    min={0}
                    zeroComoVazio
                    placeholder="—"
                    value={item.garantia.duracao ?? null}
                    onValueChange={(n) => alterarGarantia({ ...item.garantia!, duracao: n ?? undefined })}
                    className={`${CAMPO} font-mono`}
                  />
                </label>
                <label className="block">
                  <span className={ROTULO}>Unidade</span>
                  <select
                    value={item.garantia.unidade || 'meses'}
                    onChange={(ev) => alterarGarantia({ ...item.garantia!, unidade: ev.target.value as UnidadeDePrazo })}
                    className={CAMPO}
                  >
                    {UNIDADES_DE_GARANTIA.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block md:col-span-2">
                  <span className={ROTULO}>Marco inicial da garantia *</span>
                  <select
                    value={item.garantia.marco || ''}
                    onChange={(ev) => alterarGarantia({ ...item.garantia!, marco: ev.target.value || undefined })}
                    className={CAMPO}
                  >
                    <option value="">Selecione</option>
                    {MARCOS_DA_GARANTIA.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </label>
                {item.garantia.marco === OUTRA_CONDICAO && (
                  <label className="block md:col-span-2">
                    <span className={ROTULO}>Qual condição? *</span>
                    <input
                      type="text"
                      value={item.garantia.marcoOutro || ''}
                      onChange={(ev) => alterarGarantia({ ...item.garantia!, marcoOutro: ev.target.value })}
                      className={CAMPO}
                    />
                  </label>
                )}
                <label className="block md:col-span-6">
                  <span className={ROTULO}>Condições de cobertura (opcional)</span>
                  <input
                    type="text"
                    value={item.garantia.condicaoComplementar || ''}
                    onChange={(ev) => alterarGarantia({ ...item.garantia!, condicaoComplementar: ev.target.value })}
                    placeholder="Ex.: cobre peças e mão de obra; exclui consumíveis"
                    className={CAMPO}
                  />
                </label>
              </div>
            )}
          </div>
        )}

        {/* Seleção da categoria: ponto de entrada no item vazio; depois, por "Adicionar outra etapa" */}
        {semCondicoes || escolhendo ? (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value=""
              onChange={(ev) => ev.target.value && adicionar(ev.target.value as CategoriaDeCondicao)}
              aria-label="Etapa ou condição a adicionar"
              className="px-2 py-1 text-xs bg-card border border-input rounded-lg"
            >
              <option value="">Selecione a etapa ou condição…</option>
              {disponiveis.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <span className="text-muted-foreground">Selecione uma etapa ou condição para adicionar ao item.</span>
            {escolhendo && !semCondicoes && (
              <button
                type="button"
                onClick={() => setEscolhendo(false)}
                className="font-medium text-muted-foreground hover:text-foreground"
              >
                Cancelar
              </button>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setEscolhendo(true)}
            className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium text-primary bg-primary/5 border border-primary/20 rounded-full hover:bg-primary/10"
          >
            <Plus className="w-3 h-3" />
            <span>Adicionar outra etapa</span>
          </button>
        )}
      </div>
    </details>
  );
};
