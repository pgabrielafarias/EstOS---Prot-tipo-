import React from 'react';
import type { AttachmentFile } from '../../types/estos';
import { formatDateTimeBR } from '../../utils/formatters';
import { ehMovimentacao } from '../../utils/demandasJuridicas';
import { Selo } from '../ui/Selo';
import { LinksDosDocumentos } from './DocumentoSimulado';

// Blocos do registro da demanda, usados também no histórico de análises da obrigação de validação (D-128).

export const Dados: React.FC<{ itens: Array<[string, React.ReactNode]>; colunas?: string }> = ({ itens, colunas = 'sm:grid-cols-2' }) => (
  <dl className={`grid grid-cols-1 gap-x-4 gap-y-3 text-xs ${colunas}`}>
    {itens.map(([rotulo, valor]) => (
      <div key={rotulo} className="min-w-0">
        <dt className="text-muted-foreground">{rotulo}</dt>
        <dd className="mt-0.5 font-medium break-words text-foreground">{valor || 'Não informado'}</dd>
      </div>
    ))}
  </dl>
);

/** Registro de um histórico: o da demanda (D-120) ou o da solicitação (D-138). */
export interface EventoDaLinha {
  id: string;
  data: string;
  usuario: string;
  tipo: string;
  acao: string;
  detalhe?: string;
  situacao?: string;
  arquivos?: AttachmentFile[];
}

// Linha do tempo, com o registro mais recente primeiro. As tratativas levam o título em destaque e o ponto da marca;
// nas movimentações, só as mudanças de situação levam o ponto da marca.
export const LinhaDoTempo: React.FC<{ titulo: string; eventos: EventoDaLinha[]; vazio: string }> = ({ titulo, eventos, vazio }) => (
  <div className="space-y-3">
    <div className="flex items-center gap-2">
      <h3 className="text-xs font-semibold text-foreground">{titulo}</h3>
      <Selo>{eventos.length}</Selo>
    </div>
    {eventos.length === 0 && <p className="text-xs text-muted-foreground">{vazio}</p>}
    <ol className="space-y-4" aria-label={titulo}>
      {eventos.map((e, i) => {
        const tratativa = !ehMovimentacao(e);
        return (
          <li key={e.id} className="relative pl-5">
            <span
              className={`absolute top-1.5 left-0 size-2 rounded-full ${tratativa || e.situacao ? 'bg-primary' : 'bg-muted-foreground/40'}`}
              aria-hidden="true"
            />
            {i < eventos.length - 1 && (
              <span className="absolute top-4 -bottom-4 left-[3px] w-px bg-border" aria-hidden="true" />
            )}
            <div className={`break-words text-foreground ${tratativa ? 'text-sm font-semibold' : 'text-xs font-medium'}`}>{e.acao}</div>
            <div className="text-xs text-muted-foreground tabular-nums">
              {e.usuario} · {formatDateTimeBR(e.data)}
            </div>
            {e.detalhe && <p className="mt-1 text-xs leading-relaxed break-words whitespace-pre-line text-foreground">{e.detalhe}</p>}
            <LinksDosDocumentos arquivos={e.arquivos} subtitulo={e.acao} />
          </li>
        );
      })}
    </ol>
  </div>
);
