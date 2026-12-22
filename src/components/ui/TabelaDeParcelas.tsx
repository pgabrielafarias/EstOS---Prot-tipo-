import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Moeda, ParcelaDePagamento, TotalPorMoeda } from '../../types/estos';
import { CampoNumerico } from './CampoNumerico';
import { OUTRO_EVENTO } from '../../utils/condicoesDeExecucao';
import {
  EVENTOS_DE_FATURAMENTO,
  novaParcela,
  REFERENCIAS_DE_VENCIMENTO,
} from '../../utils/parcelasDePagamento';
import { formatCurrency, simboloDaMoeda } from '../../utils/formatters';

// Tabela dinâmica de parcelas (D-91), usada na proposta e no contrato.
// Valor fixo só quando há uma moeda (decisão de 17/12/2026); com várias, só percentuais.

const CAMPO = 'w-full px-2 py-1.5 text-xs bg-card border border-input rounded-lg';

interface TabelaDeParcelasProps<T extends ParcelaDePagamento> {
  parcelas: T[];
  onChange: (parcelas: T[]) => void;
  totais: TotalPorMoeda[]; // totais por moeda a que as parcelas se referem
  criar?: () => T;
  // Linha extra abaixo da parcela (ex.: condição negociada, no contrato)
  nota?: (p: T) => React.ReactNode;
  textoVazio?: string;
}

export function TabelaDeParcelas<T extends ParcelaDePagamento>({
  parcelas,
  onChange,
  totais,
  criar,
  nota,
  textoVazio = 'Nenhuma parcela informada.',
}: TabelaDeParcelasProps<T>) {
  const moedaUnica: Moeda | undefined = totais.length <= 1 ? totais[0]?.moeda ?? 'BRL' : undefined;
  const total = moedaUnica ? totais[0]?.total ?? 0 : 0;
  const alterar = (id: string, patch: Partial<ParcelaDePagamento>) =>
    onChange(parcelas.map((p) => (p.id === id ? ({ ...p, ...patch } as T) : p)));

  const somaPercentual = parcelas.reduce((acc, p) => acc + (p.tipoValor === 'Percentual' ? p.percentual ?? 0 : 0), 0);
  const temFixa = parcelas.some((p) => p.tipoValor === 'Valor fixo');
  const somaValor =
    parcelas.reduce((acc, p) => acc + (p.tipoValor === 'Valor fixo' ? p.valor ?? 0 : 0), 0) + (somaPercentual / 100) * total;
  const fecha = temFixa ? Math.abs(somaValor - total) <= 0.01 : Math.abs(somaPercentual - 100) <= 0.005;

  return (
    <div className="space-y-2">
      {parcelas.length === 0 ? (
        <p className="text-xs text-muted-foreground">{textoVazio}</p>
      ) : (
        <div className="space-y-1.5">
          <div className="hidden md:grid md:grid-cols-12 gap-2 px-1 text-[11px] font-semibold text-muted-foreground">
            <span className="md:col-span-1">Parcela</span>
            <span className="md:col-span-2">Forma</span>
            <span className="md:col-span-2">Valor</span>
            <span className="md:col-span-3">Evento que gera o faturamento</span>
            <span className="md:col-span-1">Vencimento</span>
            <span className="md:col-span-1">Unidade</span>
            <span className="md:col-span-2">Contado a partir de</span>
          </div>
          {parcelas.map((p, i) => (
            <div key={p.id} className="p-2 bg-muted/30 border border-border rounded-lg space-y-1.5">
              <div className="grid grid-cols-2 md:grid-cols-12 gap-2 items-start">
                <div className="md:col-span-1 flex items-center gap-1 pt-1.5 text-xs font-semibold text-foreground">
                  <span>{i + 1}ª</span>
                  <button
                    type="button"
                    onClick={() => onChange(parcelas.filter((x) => x.id !== p.id))}
                    className="ml-auto md:ml-1 p-0.5 text-muted-foreground/70 hover:text-urgente"
                    title={`Excluir parcela ${i + 1}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <select
                  value={p.tipoValor}
                  onChange={(e) => alterar(p.id, { tipoValor: e.target.value as ParcelaDePagamento['tipoValor'] })}
                  aria-label={`Forma da parcela ${i + 1}`}
                  className={`md:col-span-2 ${CAMPO}`}
                >
                  <option value="Percentual">Percentual</option>
                  <option value="Valor fixo" disabled={!moedaUnica}>
                    Valor fixo{moedaUnica ? '' : ' (só com uma moeda)'}
                  </option>
                </select>
                <div className="md:col-span-2">
                  {p.tipoValor === 'Percentual' ? (
                    <CampoNumerico
                      formato="decimal"
                      min={0}
                      max={100}
                      passo={1}
                      zeroComoVazio
                      placeholder="0 %"
                      aria-label={`Percentual da parcela ${i + 1}`}
                      value={p.percentual ?? null}
                      onValueChange={(n) => alterar(p.id, { percentual: n ?? undefined })}
                      className={`${CAMPO} font-mono`}
                    />
                  ) : (
                    <CampoNumerico
                      formato="moeda"
                      min={0}
                      zeroComoVazio
                      moeda={moedaUnica}
                      placeholder={`${simboloDaMoeda(moedaUnica || 'BRL')} 0,00`}
                      aria-label={`Valor da parcela ${i + 1}`}
                      value={p.valor ?? null}
                      onValueChange={(n) => alterar(p.id, { valor: n ?? undefined, moeda: moedaUnica })}
                      className={`${CAMPO} font-mono`}
                    />
                  )}
                </div>
                <div className="md:col-span-3 space-y-1">
                  <select
                    value={p.evento || ''}
                    onChange={(e) => alterar(p.id, { evento: e.target.value || undefined })}
                    aria-label={`Evento de faturamento da parcela ${i + 1}`}
                    className={CAMPO}
                  >
                    <option value="">Selecione o evento</option>
                    {EVENTOS_DE_FATURAMENTO.map((ev) => (
                      <option key={ev} value={ev}>
                        {ev}
                      </option>
                    ))}
                  </select>
                  {p.evento === OUTRO_EVENTO && (
                    <input
                      type="text"
                      value={p.eventoOutro || ''}
                      onChange={(e) => alterar(p.id, { eventoOutro: e.target.value })}
                      placeholder="Qual evento?"
                      aria-label={`Outro evento da parcela ${i + 1}`}
                      className={CAMPO}
                    />
                  )}
                </div>
                <CampoNumerico
                  min={0}
                  zeroComoVazio
                  placeholder="dias"
                  aria-label={`Prazo de vencimento da parcela ${i + 1}`}
                  value={p.vencimentoDias ?? null}
                  onValueChange={(n) => alterar(p.id, { vencimentoDias: n ?? undefined })}
                  className={`md:col-span-1 ${CAMPO} font-mono`}
                />
                <select
                  value={p.vencimentoUnidade || 'dias corridos'}
                  onChange={(e) =>
                    alterar(p.id, { vencimentoUnidade: e.target.value as ParcelaDePagamento['vencimentoUnidade'] })
                  }
                  aria-label={`Unidade do vencimento da parcela ${i + 1}`}
                  className={`md:col-span-1 ${CAMPO} px-1`}
                >
                  <option value="dias corridos">corridos</option>
                  <option value="dias úteis">úteis</option>
                </select>
                <div className="md:col-span-2 space-y-1">
                  <select
                    value={p.vencimentoReferencia || ''}
                    onChange={(e) => alterar(p.id, { vencimentoReferencia: e.target.value || undefined })}
                    aria-label={`Marco do vencimento da parcela ${i + 1}`}
                    className={CAMPO}
                  >
                    <option value="">{(p.vencimentoDias ?? 0) > 0 ? 'Selecione *' : '—'}</option>
                    {REFERENCIAS_DE_VENCIMENTO.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  {p.vencimentoReferencia === OUTRO_EVENTO && (
                    <input
                      type="text"
                      value={p.vencimentoReferenciaOutra || ''}
                      onChange={(e) => alterar(p.id, { vencimentoReferenciaOutra: e.target.value })}
                      placeholder="Qual evento?"
                      aria-label={`Outro marco do vencimento da parcela ${i + 1}`}
                      className={CAMPO}
                    />
                  )}
                </div>
              </div>
              {nota && nota(p)}
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <button
          type="button"
          onClick={() => onChange([...parcelas, criar ? criar() : (novaParcela() as T)])}
          className="inline-flex items-center gap-1 font-medium text-primary hover:text-primary"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Adicionar parcela</span>
        </button>
        {parcelas.length > 0 && (
          <span className={`font-medium ${fecha ? 'text-bom-forte' : 'text-urgente-forte'}`}>
            {temFixa && moedaUnica
              ? `Soma das parcelas: ${formatCurrency(somaValor, moedaUnica)} de ${formatCurrency(total, moedaUnica)}`
              : `Soma dos percentuais: ${somaPercentual.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}% de 100%`}
            {/* D-93: saldo que falta (ou que excede) para fechar o total */}
            {!fecha &&
              (temFixa && moedaUnica
                ? ` · ${total - somaValor >= 0 ? 'Saldo restante' : 'Excedente'}: ${formatCurrency(Math.abs(total - somaValor), moedaUnica)}`
                : ` · ${100 - somaPercentual >= 0 ? 'Saldo restante' : 'Excedente'}: ${Math.abs(100 - somaPercentual).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`)}
          </span>
        )}
      </div>
    </div>
  );
}
