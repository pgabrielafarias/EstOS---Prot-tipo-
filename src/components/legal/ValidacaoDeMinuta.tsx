import React from 'react';
import { ChevronDown } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { AttachmentFile, Contract, DemandaJuridica } from '../../types/estos';
import { formatDateBR, formatDateTimeBR, getContractDisplayCode } from '../../utils/formatters';
import { ehMovimentacao } from '../../utils/demandasJuridicas';
import { rotuloDoResponsavel } from '../../utils/responsavelIndividual';
import {
  arquivoDoContrato,
  estadoDaValidacao,
  nomeDaMinuta,
  ROTULO_DA_DECISAO,
  TOM_DA_VALIDACAO,
  validacoesDoContrato,
} from '../../utils/validacaoDeMinuta';
import { Selo } from '../ui/Selo';
import { StatusBadge } from '../ui/StatusBadge';
import { Dados, LinhaDoTempo } from './BlocosDaDemanda';
import { LinhaDoDocumento } from './DocumentoSimulado';

// D-123 e D-124: o resultado da validação, a minuta de cada rodada e o histórico de análises do contrato. São os mesmos
// blocos no contrato (Suprimentos) e na demanda (Jurídico), lidos das demandas, sem cópia.

export const SeloDaValidacao: React.FC<{ demanda: DemandaJuridica }> = ({ demanda }) => {
  const estado = estadoDaValidacao(demanda);
  return <Selo tom={TOM_DA_VALIDACAO[estado]}>{estado}</Selo>;
};

/** Coluna "Validação jurídica" da lista de Suprimentos: a rodada mais recente do contrato. */
export const SeloDaValidacaoDoContrato: React.FC<{ contratoId: string }> = ({ contratoId }) => {
  const { demandas } = useEstOS();
  const [ultima] = validacoesDoContrato(demandas, contratoId);
  return ultima ? <SeloDaValidacao demanda={ultima} /> : <span className="text-xs text-muted-foreground">Não encaminhada</span>;
};

const Texto: React.FC<{ rotulo: string; children?: string }> = ({ rotulo, children }) =>
  children ? (
    <div>
      <div className="text-muted-foreground">{rotulo}</div>
      <p className="mt-0.5 leading-relaxed break-words whitespace-pre-line text-foreground">{children}</p>
    </div>
  ) : null;

const Documentos: React.FC<{ rotulo: string; arquivos: Array<AttachmentFile | undefined>; subtitulo: string }> = ({
  rotulo,
  arquivos,
  subtitulo,
}) => {
  const existentes = arquivos.filter((a): a is AttachmentFile => Boolean(a));
  return existentes.length > 0 ? (
    <div>
      <div className="mb-1 text-muted-foreground">{rotulo}</div>
      <div className="divide-y divide-border/60 rounded-xl border border-border">
        {existentes.map((a) => (
          <LinhaDoDocumento key={a.id} arquivo={a} subtitulo={subtitulo} />
        ))}
      </div>
    </div>
  ) : null;
};

/** A versão encaminhada nesta demanda, com os documentos, as orientações de Suprimentos e a decisão do Jurídico. */
export const RodadaDaDemanda: React.FC<{ demanda: DemandaJuridica; contrato?: Contract }> = ({ demanda, contrato }) => {
  const v = demanda.validacao;
  if (!v) return null;
  const subtitulo = [contrato && getContractDisplayCode(contrato), demanda.codigo].filter(Boolean).join(' · ');
  return (
    <div className="space-y-3 text-xs">
      <Documentos rotulo="Minuta encaminhada" arquivos={[arquivoDoContrato(contrato, v.minutaId)]} subtitulo={subtitulo} />
      <Documentos
        rotulo="Documentos complementares"
        arquivos={v.complementaresIds.map((id) => arquivoDoContrato(contrato, id))}
        subtitulo={subtitulo}
      />
      <Texto rotulo="Orientações de Suprimentos">{v.observacoes}</Texto>
      <Texto rotulo="Observações complementares">{v.observacoesComplementares}</Texto>
      {v.resultado && (
        <div className="space-y-3 border-t border-border/60 pt-3">
          <div className="font-medium text-foreground">
            {v.resultado} por {v.decididaPor} em {formatDateTimeBR(v.decididaEm)}
          </div>
          <Texto rotulo={ROTULO_DA_DECISAO[v.resultado]}>{v.justificativa}</Texto>
          <Documentos
            rotulo="Documentos do Jurídico"
            arquivos={demanda.arquivos.filter((a) => v.documentosIds?.includes(a.id))}
            subtitulo={subtitulo}
          />
        </div>
      )}
    </div>
  );
};

/**
 * D-128: as análises da obrigação de validação, da primeira para a mais recente, cada uma aberta em separado. As
 * tratativas da demanda são internas do Jurídico (D-127); aqui entram só as movimentações.
 */
export const HistoricoDaObrigacao: React.FC<{ contrato: Contract; obrigacaoId: string }> = ({ contrato, obrigacaoId }) => {
  const { demandas, openDemanda } = useEstOS();
  const analises = validacoesDoContrato(demandas, contrato.id)
    .filter((d) => d.validacao.obrigacaoId === obrigacaoId)
    .reverse();
  return (
    <div className="space-y-2" role="group" aria-label="Histórico de análises">
      {analises.map((d) => {
        const { validacao: v } = d;
        const titulo = `${v.rodada}ª análise — ${v.resultado ? 'Concluída' : 'Em andamento'}`;
        return (
          <details key={d.id} className="group rounded-xl border border-border bg-card">
            <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-2.5 gap-y-1 px-3.5 py-3 text-sm select-none [&::-webkit-details-marker]:hidden">
              <ChevronDown className="size-4 -rotate-90 text-muted-foreground transition-transform group-open:rotate-0" />
              <span className="font-medium text-foreground">{titulo}</span>
              <SeloDaValidacao demanda={d} />
              <span className="text-xs text-muted-foreground tabular-nums">
                {nomeDaMinuta(v, contrato)} · encaminhada em {formatDateTimeBR(d.criadaEm)}
              </span>
            </summary>
            <div className="space-y-4 border-t border-border/60 p-3.5">
              <Dados
                colunas="sm:grid-cols-2 lg:grid-cols-4"
                itens={[
                  [
                    'Demanda jurídica',
                    <span className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        aria-label={`Abrir demanda ${d.codigo}`}
                        onClick={() => openDemanda(d.id)}
                        className="font-mono font-semibold text-primary hover:underline"
                      >
                        {d.codigo}
                      </button>
                      <StatusBadge status={d.situacao} />
                    </span>,
                  ],
                  ['Data de encaminhamento', formatDateTimeBR(d.criadaEm)],
                  ['Responsável pela solicitação', d.criadaPor],
                  ['Responsável pela análise jurídica', rotuloDoResponsavel(d.responsavel)],
                  ['Prazo solicitado', d.prazo ? formatDateBR(d.prazo) : 'Sem prazo'],
                  ['Unidade operacional', d.unidade],
                  ['Resultado da análise', v.resultado ?? 'Sem decisão'],
                  ['Data de conclusão', v.decididaEm ? formatDateTimeBR(v.decididaEm) : 'Em andamento'],
                ]}
              />
              <RodadaDaDemanda demanda={d} contrato={contrato} />
              <div className="border-t border-border/60 pt-4">
                <LinhaDoTempo
                  titulo="Movimentações"
                  eventos={d.historico.filter(ehMovimentacao)}
                  vazio="Nenhuma movimentação."
                />
              </div>
            </div>
          </details>
        );
      })}
    </div>
  );
};

/** D-124: todas as rodadas do contrato, uma por demanda, da primeira para a mais recente. */
export const HistoricoDeAnalises: React.FC<{ contrato: Contract; demandaAtualId?: string }> = ({ contrato, demandaAtualId }) => {
  const { demandas, openDemanda } = useEstOS();
  const rodadas = validacoesDoContrato(demandas, contrato.id).reverse();
  if (rodadas.length === 0)
    return <div className="p-8 text-center text-sm text-muted-foreground">Nenhuma minuta foi encaminhada ao Jurídico.</div>;
  return (
    <div className="overflow-x-auto">
      <table className="tabela tabela-compacta w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
            <th>Rodada</th>
            <th>Versão da minuta</th>
            <th>Encaminhada em</th>
            <th>Encaminhada por</th>
            <th>Responsável jurídico</th>
            <th>Resultado</th>
            <th>Justificativa ou observação</th>
            <th>Decisão em</th>
            <th>Demanda</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border text-xs">
          {rodadas.map((d) => (
            <tr key={d.id} className="align-top transition-colors hover:bg-muted/40 [&>td]:py-3">
              <td className="font-medium whitespace-nowrap text-foreground">{d.validacao.rodada}ª análise</td>
              <td className="whitespace-nowrap">{nomeDaMinuta(d.validacao, contrato)}</td>
              <td className="tabular-nums">{formatDateTimeBR(d.criadaEm)}</td>
              <td>{d.criadaPor}</td>
              <td>{rotuloDoResponsavel(d.responsavel)}</td>
              <td>
                <SeloDaValidacao demanda={d} />
              </td>
              <td className="min-w-64 leading-relaxed break-words whitespace-pre-line">{d.validacao.justificativa || '—'}</td>
              <td className="tabular-nums">{formatDateTimeBR(d.validacao.decididaEm)}</td>
              <td>
                {d.id === demandaAtualId ? (
                  <span className="block font-mono font-semibold whitespace-nowrap text-foreground">
                    {d.codigo} <span className="font-sans font-normal text-muted-foreground">(esta)</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    aria-label={`Abrir demanda ${d.codigo}`}
                    onClick={() => openDemanda(d.id)}
                    className="block font-mono font-semibold whitespace-nowrap text-primary hover:underline"
                  >
                    {d.codigo}
                  </button>
                )}
                <span className="mt-1 block">
                  <StatusBadge status={d.situacao} />
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
