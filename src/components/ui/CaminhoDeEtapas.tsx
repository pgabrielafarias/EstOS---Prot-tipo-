import React from 'react';
import { Check, X, type LucideIcon } from 'lucide-react';

// Caminho de etapas (blocos/caminho-de-etapas.tsx do estOS-base): bolinhas de 40px ligadas
// numa reta. Verde o que foi feito, azul onde está, vermelho onde parou, cinza o que falta;
// o trecho que chega à etapa atual passa do verde ao azul. As bolinhas entram crescendo, uma
// depois da outra. Abaixo de 640px a reta fica de pé (bolinha de 36px). Quem calcula o
// estado de cada etapa é a tela, pela regra dela.
export type EstadoDaEtapa = 'feita' | 'atual' | 'parou' | 'falta';

export interface Etapa {
  nome: string;
  estado: EstadoDaEtapa;
  icone?: LucideIcon;
  detalhe?: React.ReactNode;
}

const LEITURA: Record<EstadoDaEtapa, string> = {
  feita: 'feita',
  atual: 'etapa atual',
  parou: 'parou aqui',
  falta: 'por fazer',
};

const BOLINHA: Record<EstadoDaEtapa, string> = {
  feita: 'bg-bom text-white',
  atual: 'bg-primary text-primary-foreground ring-[6px] ring-primary/15',
  parou: 'bg-urgente text-white ring-[6px] ring-urgente/15',
  falta: 'border-2 border-border bg-card text-muted-foreground',
};

const NOME: Record<EstadoDaEtapa, string> = {
  feita: 'text-foreground',
  atual: 'text-primary',
  parou: 'text-urgente-forte',
  falta: 'text-muted-foreground',
};

function corDaLinha(de: EstadoDaEtapa, para: EstadoDaEtapa | undefined): string {
  if (de !== 'feita') return 'bg-border';
  if (para === 'atual') return 'bg-primary';
  if (para === 'parou') return 'bg-urgente';
  return para === 'feita' ? 'bg-bom' : 'bg-border';
}

// A metade da reta que sai de uma etapa e a que chega à próxima: do verde ao azul (ou ao vermelho)
function metadeQueSai(de: EstadoDaEtapa, para: EstadoDaEtapa | undefined): string {
  if (de === 'feita' && para === 'atual') return 'bg-linear-to-r from-bom to-[color-mix(in_oklab,var(--bom),var(--primary))]';
  if (de === 'feita' && para === 'parou') return 'bg-linear-to-r from-bom to-[color-mix(in_oklab,var(--bom),var(--urgente))]';
  return corDaLinha(de, para);
}
function metadeQueChega(de: EstadoDaEtapa, para: EstadoDaEtapa): string {
  if (de === 'feita' && para === 'atual') return 'bg-linear-to-r from-[color-mix(in_oklab,var(--bom),var(--primary))] to-primary';
  if (de === 'feita' && para === 'parou') return 'bg-linear-to-r from-[color-mix(in_oklab,var(--bom),var(--urgente))] to-urgente';
  return corDaLinha(de, para);
}
function corDePe(de: EstadoDaEtapa, para: EstadoDaEtapa | undefined): string {
  if (de === 'feita' && para === 'atual') return 'bg-linear-to-b from-bom to-primary';
  if (de === 'feita' && para === 'parou') return 'bg-linear-to-b from-bom to-urgente';
  return corDaLinha(de, para);
}

const Simbolo: React.FC<{ etapa: Etapa; tamanho: string }> = ({ etapa, tamanho }) => {
  if (etapa.estado === 'feita') return <Check className={tamanho} strokeWidth={3} aria-hidden="true" />;
  if (etapa.estado === 'parou') return <X className={tamanho} strokeWidth={3} aria-hidden="true" />;
  if (etapa.icone) {
    const Icone = etapa.icone;
    return <Icone className={tamanho} aria-hidden="true" />;
  }
  return <span className="size-2 rounded-full bg-current" aria-hidden="true" />;
};

export const CaminhoDeEtapas: React.FC<{ etapas: Etapa[]; rotulo?: string }> = ({ etapas, rotulo = 'Etapas' }) => (
  <>
    {/* Computador: reta horizontal */}
    <ol className="hidden sm:flex" aria-label={rotulo}>
      {etapas.map((etapa, i) => (
        <li
          key={etapa.nome}
          className="relative flex min-w-0 flex-1 flex-col items-center px-2 text-center"
          aria-current={etapa.estado === 'atual' || etapa.estado === 'parou' ? 'step' : undefined}
        >
          {i > 0 && (
            <span
              className={`absolute top-5 right-1/2 left-0 h-0.5 -translate-y-1/2 ${metadeQueChega(etapas[i - 1].estado, etapa.estado)}`}
              aria-hidden="true"
            />
          )}
          {i < etapas.length - 1 && (
            <span
              className={`absolute top-5 right-0 left-1/2 h-0.5 -translate-y-1/2 ${metadeQueSai(etapa.estado, etapas[i + 1].estado)}`}
              aria-hidden="true"
            />
          )}
          <span
            style={{ animationDelay: `${150 + i * 90}ms` }}
            className={`bolinha-que-entra relative z-10 grid size-10 shrink-0 place-items-center rounded-full ${BOLINHA[etapa.estado]}`}
          >
            <Simbolo etapa={etapa} tamanho="size-[18px]" />
          </span>
          <span className={`mt-2.5 block text-sm font-medium ${NOME[etapa.estado]}`}>
            {etapa.nome}
            <span className="sr-only">, {LEITURA[etapa.estado]}</span>
          </span>
          {etapa.detalhe && (
            <span className="mt-0.5 line-clamp-2 block max-w-44 text-xs text-muted-foreground">{etapa.detalhe}</span>
          )}
        </li>
      ))}
    </ol>

    {/* Celular: a mesma reta, de pé */}
    <ol className="flex flex-col sm:hidden" aria-label={rotulo}>
      {etapas.map((etapa, i) => (
        <li
          key={etapa.nome}
          className="relative flex gap-3 pb-4 last:pb-0"
          aria-current={etapa.estado === 'atual' || etapa.estado === 'parou' ? 'step' : undefined}
        >
          {i < etapas.length - 1 && (
            <span
              className={`absolute top-9 bottom-0 left-[18px] w-0.5 -translate-x-1/2 ${corDePe(etapa.estado, etapas[i + 1].estado)}`}
              aria-hidden="true"
            />
          )}
          <span className={`relative z-10 grid size-9 shrink-0 place-items-center rounded-full ${BOLINHA[etapa.estado]}`}>
            <Simbolo etapa={etapa} tamanho="size-4" />
          </span>
          <span className="min-w-0 pt-1.5">
            <span className={`block text-sm font-medium ${NOME[etapa.estado]}`}>
              {etapa.nome}
              <span className="sr-only">, {LEITURA[etapa.estado]}</span>
            </span>
            {etapa.detalhe && <span className="block text-xs text-muted-foreground">{etapa.detalhe}</span>}
          </span>
        </li>
      ))}
    </ol>
  </>
);
