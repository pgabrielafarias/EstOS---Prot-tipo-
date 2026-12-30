import React, { useState } from 'react';

export interface ChartDatum {
  key: string;
  label: string;
  value: number;
  color: string;
  secondaryText?: string;
  onClick?: () => void;
}

interface DonutChartProps {
  data: ChartDatum[];
  centerLabel?: string;
  centerValue?: number;
  emptyText?: string;
  /** Rosca menor, para o painel lateral (Minhas Atividades, D-142). */
  compacto?: boolean;
}

export const DonutChart: React.FC<DonutChartProps> = ({
  data,
  centerLabel = 'Total',
  centerValue,
  emptyText = 'Sem registros para os filtros selecionados.',
  compacto = false,
}) => {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const total = data.reduce((acc, d) => acc + d.value, 0);
  const displayCenterValue = centerValue !== undefined ? centerValue : total;

  if (total === 0) {
    return (
      <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border rounded-lg bg-muted/30">
        {emptyText}
      </div>
    );
  }

  const size = compacto ? 108 : 148;
  const strokeWidth = compacto ? 16 : 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  let cumulativePercent = 0;
  const segments = data
    .filter((d) => d.value > 0)
    .map((d) => {
      const pct = d.value / total;
      const dashLength = pct * circumference;
      const dashOffset = -cumulativePercent * circumference;
      cumulativePercent += pct;
      return {
        ...d,
        pct,
        dashLength,
        dashOffset,
      };
    });

  const hoveredItem = hoveredKey ? segments.find((s) => s.key === hoveredKey) : null;

  return (
    <div className={`flex flex-col sm:flex-row items-center ${compacto ? 'gap-2' : 'gap-5'}`}>
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label={`${centerLabel}: ${displayCenterValue}`}
        >
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            style={{ stroke: 'var(--muted)' }}
            strokeWidth={strokeWidth}
          />
          {segments.map((seg) => {
            const isHovered = hoveredKey === seg.key;
            return (
              <circle
                key={seg.key}
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                strokeDasharray={`${Math.max(seg.dashLength - 1.5, 0)} ${circumference}`}
                strokeDashoffset={seg.dashOffset}
                className={seg.onClick ? 'cursor-pointer transition-all duration-150' : 'transition-all duration-150'}
                style={{
                  stroke: seg.color,
                  opacity: hoveredKey && !isHovered ? 0.55 : 1,
                }}
                onMouseEnter={() => setHoveredKey(seg.key)}
                onMouseLeave={() => setHoveredKey(null)}
                onClick={seg.onClick}
              >
                <title>
                  {seg.label}: {seg.value} ({Math.round(seg.pct * 100)}%)
                </title>
              </circle>
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-3 text-center">
          <span className="text-xs font-medium text-muted-foreground leading-tight truncate max-w-[84px]">
            {hoveredItem ? hoveredItem.label : centerLabel}
          </span>
          <span className="text-xl font-bold text-foreground tabular-nums leading-tight mt-0.5">
            {hoveredItem ? hoveredItem.value : displayCenterValue}
          </span>
          {hoveredItem && (
            <span className="text-xs font-mono text-muted-foreground tabular-nums">
              {Math.round(hoveredItem.pct * 100)}%
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 w-full min-w-0 space-y-1.5">
        {data.map((item) => {
          const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
          const clickable = Boolean(item.onClick) && item.value > 0;
          return (
            <button
              key={item.key}
              type="button"
              disabled={!clickable}
              onMouseEnter={() => item.value > 0 && setHoveredKey(item.key)}
              onMouseLeave={() => setHoveredKey(null)}
              onClick={clickable ? item.onClick : undefined}
              // Sem ação, a legenda é só leitura: não fica apagada como um botão indisponível
              className={`w-full flex items-center justify-between gap-2 px-2 py-1 rounded-lg text-left text-xs transition-colors ${
                item.onClick ? '' : 'disabled:opacity-100'
              } ${
                clickable
                  ? 'hover:bg-muted/80 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
                  : 'cursor-default'
              } ${hoveredKey === item.key ? 'bg-muted/80' : ''}`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="min-w-0 leading-tight text-foreground">{item.label}</span>
              </span>
              <span className="flex items-center gap-2 shrink-0 tabular-nums">
                <span className="font-semibold text-foreground">{item.value}</span>
                <span className="text-xs font-mono text-muted-foreground w-9 text-right">
                  {pct}%
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface HorizontalBarChartProps {
  data: ChartDatum[];
  emptyText?: string;
  /** Disposição das barras. Sem valor, uma embaixo da outra. */
  className?: string;
}

export const HorizontalBarChart: React.FC<HorizontalBarChartProps> = ({
  data,
  emptyText = 'Sem registros para os filtros selecionados.',
  className = 'space-y-2.5',
}) => {
  const total = data.reduce((acc, d) => acc + d.value, 0);
  const maxValue = Math.max(...data.map((d) => d.value), 1);

  if (data.length === 0 || total === 0) {
    return (
      <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border rounded-lg bg-muted/30">
        {emptyText}
      </div>
    );
  }

  return (
    <div className={className}>
      {data.map((item) => {
        const widthPct = item.value > 0 ? Math.max((item.value / maxValue) * 100, 4) : 0;
        const sharePct = total > 0 ? Math.round((item.value / total) * 100) : 0;
        const clickable = Boolean(item.onClick) && item.value > 0;

        return (
          <button
            key={item.key}
            type="button"
            disabled={!clickable}
            onClick={clickable ? item.onClick : undefined}
            className={`w-full text-left block group rounded-xl px-1.5 py-1 -mx-1.5 transition-colors ${
              clickable
                ? 'hover:bg-muted/50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
                : 'cursor-default'
            }`}
          >
            <div className="flex items-baseline justify-between gap-2 text-xs mb-1">
              <span className="font-medium text-foreground truncate group-hover:text-primary">
                {item.label}
              </span>
              <span className="flex items-center gap-2 shrink-0 tabular-nums">
                {item.secondaryText && (
                  <span className="text-xs text-muted-foreground hidden sm:inline">
                    {item.secondaryText}
                  </span>
                )}
                <span className="font-semibold text-foreground">{item.value}</span>
                <span className="text-xs font-mono text-muted-foreground w-9 text-right">
                  {sharePct}%
                </span>
              </span>
            </div>
            <div className="w-full h-2.5 bg-muted rounded-sm overflow-hidden">
              <div
                className="h-full rounded-sm transition-all duration-300"
                style={{
                  width: `${widthPct}%`,
                  backgroundColor: item.color,
                }}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
};

interface VerticalBarChartProps {
  data: ChartDatum[];
  emptyText?: string;
}

export const VerticalBarChart: React.FC<VerticalBarChartProps> = ({
  data,
  emptyText = 'Sem registros para os filtros selecionados.',
}) => {
  const total = data.reduce((acc, d) => acc + d.value, 0);
  const maxValue = Math.max(...data.map((d) => d.value), 1);

  if (data.length === 0 || total === 0) {
    return (
      <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border rounded-lg bg-muted/30">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="pt-2">
      <div
        className="grid gap-3 items-end h-40 pb-2 border-b border-border"
        style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}
      >
        {data.map((item) => {
          const heightPct = item.value > 0 ? Math.max((item.value / maxValue) * 100, 8) : 0;
          const clickable = Boolean(item.onClick) && item.value > 0;
          return (
            <button
              key={item.key}
              type="button"
              disabled={!clickable}
              onClick={clickable ? item.onClick : undefined}
              title={
                item.secondaryText
                  ? `${item.label}: ${item.value} (${item.secondaryText})`
                  : `${item.label}: ${item.value}`
              }
              className={`h-full flex flex-col items-center justify-end group rounded-lg px-1 transition-colors ${
                clickable
                  ? 'hover:bg-muted/50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
                  : 'cursor-default'
              }`}
            >
              <span className="text-xs font-bold text-foreground tabular-nums mb-1">
                {item.value}
              </span>
              <div className="w-full max-w-[44px] flex-1 flex items-end">
                <div
                  className="w-full rounded-t-sm transition-all duration-300 group-hover:opacity-90"
                  style={{
                    height: `${heightPct}%`,
                    backgroundColor: item.value > 0 ? item.color : 'var(--border)',
                    minHeight: item.value > 0 ? '8px' : '2px',
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>
      <div
        className="grid gap-3 pt-2"
        style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}
      >
        {data.map((item) => (
          <div key={item.key} className="text-center px-0.5">
            <div className="text-xs font-medium text-foreground leading-tight">
              {item.label}
            </div>
            {item.secondaryText && (
              <div className="text-xs font-mono text-muted-foreground tabular-nums mt-0.5 truncate">
                {item.secondaryText}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
