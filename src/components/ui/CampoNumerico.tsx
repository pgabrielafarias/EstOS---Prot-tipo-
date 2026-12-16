import React, { useState } from 'react';
import { Moeda } from '../../types/estos';
import { formatCurrency } from '../../utils/formatters';

/**
 * Campo numérico padrão dos formulários.
 * - Abre vazio quando não há valor (e, com `zeroComoVazio`, quando o valor é 0), mostrando só o placeholder.
 * - Durante a digitação o texto fica livre: dá para apagar tudo, selecionar e substituir, digitar "100" direto.
 * - A formatação (R$ 1.500,50, US$ 1.500,50 / 4,85) é aplicada ao sair do campo; ao voltar, o número aparece sem máscara.
 * - Mínimo e máximo são aplicados só ao sair do campo, nunca durante a digitação.
 * - Setas do teclado: inteiros usam o controle nativo; decimais usam `passo`, quando informado.
 */
type Formato = 'inteiro' | 'decimal' | 'moeda';

interface CampoNumericoProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'value' | 'onChange' | 'type' | 'min' | 'max' | 'step' | 'inputMode'
  > {
  value: number | null | undefined;
  /** Recebe o número digitado, ou null quando o campo fica vazio. */
  onValueChange: (valor: number | null) => void;
  formato?: Formato;
  /** Moeda exibida no formato "moeda" (padrão BRL). */
  moeda?: Moeda;
  /** Casas decimais aceitas em "decimal" (padrão 2). "moeda" usa sempre 2. */
  casasDecimais?: number;
  min?: number;
  max?: number;
  /** Incremento das setas ↑/↓ em campos decimais (inteiros usam 1). */
  passo?: number;
  /** Mostra o campo vazio quando o valor guardado é 0 (campos em que 0 significa "não informado"). */
  zeroComoVazio?: boolean;
}

const arredondar = (n: number, casas: number) => Number(n.toFixed(casas));

/** Texto pt-BR → número. Vírgula é decimal; pontos são milhar (um ponto seguido de 1 ou 2 dígitos vale como decimal). */
function lerNumero(texto: string): number | null {
  let s = texto.replace(/[^\d.,-]/g, '');
  if (s === '' || s === '-' || s === ',' || s === '-,') return null;
  if (s.includes(',')) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else {
    const pontos = s.split('.').length - 1;
    const decimalComPonto = pontos === 1 && /\.\d{1,2}$/.test(s);
    if (!decimalComPonto) s = s.replace(/\./g, '');
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function CampoNumerico({
  value,
  onValueChange,
  formato = 'inteiro',
  moeda = 'BRL',
  casasDecimais = 2,
  min,
  max,
  passo,
  zeroComoVazio = false,
  onFocus,
  onBlur,
  onKeyDown,
  ...resto
}: CampoNumericoProps) {
  const [emEdicao, setEmEdicao] = useState(false);
  const [texto, setTexto] = useState('');

  const casas = formato === 'moeda' ? 2 : formato === 'inteiro' ? 0 : casasDecimais;
  const permiteNegativo = min === undefined || min < 0;
  const vazio = value === null || value === undefined || (zeroComoVazio && value === 0);

  const paraEdicao = (n: number | null | undefined): string => {
    if (n === null || n === undefined || (zeroComoVazio && n === 0)) return '';
    if (formato === 'inteiro') return String(n);
    return n.toLocaleString('pt-BR', {
      useGrouping: false,
      minimumFractionDigits: formato === 'moeda' && !Number.isInteger(n) ? 2 : 0,
      maximumFractionDigits: casas,
    });
  };

  const paraExibicao = (): string => {
    if (vazio) return '';
    const n = value as number;
    if (formato === 'moeda') return formatCurrency(n, moeda);
    if (formato === 'decimal') return n.toLocaleString('pt-BR', { maximumFractionDigits: casas });
    return String(n);
  };

  const limitar = (n: number) => {
    let r = n;
    if (min !== undefined && r < min) r = min;
    if (max !== undefined && r > max) r = max;
    return arredondar(r, casas);
  };

  const limparDigitacao = (bruto: string): string => {
    let s = bruto.replace(/R\$/g, '').replace(/\s/g, '');
    s = s.replace(permiteNegativo ? /[^\d.,-]/g : /[^\d.,]/g, '');
    if (permiteNegativo) s = (s.startsWith('-') ? '-' : '') + s.replace(/-/g, '');
    const virgula = s.indexOf(',');
    if (virgula >= 0) {
      const inteira = s.slice(0, virgula);
      const fracao = s.slice(virgula + 1).replace(/[,.]/g, '').slice(0, casas);
      s = `${inteira},${fracao}`;
    }
    return s;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const novo = formato === 'inteiro' ? e.target.value : limparDigitacao(e.target.value);
    setTexto(novo);
    const n = formato === 'inteiro' ? (novo === '' ? null : Number(novo)) : lerNumero(novo);
    onValueChange(n === null || !Number.isFinite(n) ? null : arredondar(n, casas));
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setTexto(paraEdicao(value));
    setEmEdicao(true);
    onFocus?.(e);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setEmEdicao(false);
    const n = formato === 'inteiro' ? (texto === '' ? null : Number(texto)) : lerNumero(texto);
    if (n !== null && Number.isFinite(n)) {
      const ajustado = limitar(n);
      if (ajustado !== value) onValueChange(ajustado);
    }
    onBlur?.(e);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (formato === 'inteiro') {
      const bloqueadas = ['e', 'E', '+', '.', ','];
      if (bloqueadas.includes(e.key) || (!permiteNegativo && e.key === '-')) e.preventDefault();
    } else if (passo && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      const base = lerNumero(texto) ?? 0;
      const novo = limitar(base + (e.key === 'ArrowUp' ? passo : -passo));
      setTexto(paraEdicao(novo));
      onValueChange(novo);
    }
    onKeyDown?.(e);
  };

  if (formato === 'inteiro') {
    return (
      <input
        {...resto}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        value={emEdicao ? texto : paraEdicao(value)}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
      />
    );
  }

  return (
    <input
      {...resto}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={emEdicao ? texto : paraExibicao()}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
    />
  );
}
