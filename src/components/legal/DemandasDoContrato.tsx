import React from 'react';
import { useEstOS } from '../../context/EstOSContext';
import { formatDateTimeBR } from '../../utils/formatters';
import { demandasDoContrato } from '../../utils/demandasJuridicas';
import { rotuloDoResponsavel } from '../../utils/responsavelIndividual';
import { StatusBadge } from '../ui/StatusBadge';
import { BotaoAbrirDemanda, PrazoDaDemanda, SeloDePrioridade } from './SinaisDaDemanda';

// D-120 e D-122: aba "Demandas Jurídicas" do contrato. Só consulta: lê as demandas originais vinculadas pelo identificador
// do contrato, em qualquer situação, e abre o registro do módulo Demandas Jurídicas. O contrato não guarda nada delas.
export const DemandasDoContrato: React.FC<{ contratoId: string }> = ({ contratoId }) => {
  const { demandas, openDemanda } = useEstOS();
  const vinculadas = demandasDoContrato(demandas, contratoId);

  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-cartao">
      <div className="border-b border-border px-5 py-3.5">
        <h2 className="text-sm font-semibold text-foreground">Demandas Jurídicas</h2>
        <p className="text-xs text-muted-foreground">
          Demandas relacionadas a este contrato, com fluxo próprio. Não alteram a situação do contrato.
        </p>
      </div>
      {vinculadas.length === 0 ? (
        <div className="p-8 text-center text-sm text-muted-foreground">Não existem demandas jurídicas vinculadas a este contrato.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="tabela tabela-compacta w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                <th>Código</th>
                <th>Assunto</th>
                <th>Tipo</th>
                <th>Solicitante</th>
                <th>Departamento</th>
                <th>Recebimento</th>
                <th>Responsável</th>
                <th>Prazo</th>
                <th>Prioridade</th>
                <th>Situação</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {vinculadas.map((d) => (
                <tr key={d.id} className="transition-colors hover:bg-muted/40 [&>td]:py-3">
                  <td className="font-mono whitespace-nowrap">
                    <button type="button" onClick={() => openDemanda(d.id)} className="font-semibold text-primary hover:underline">
                      {d.codigo}
                    </button>
                  </td>
                  <td className="min-w-42 text-sm font-medium text-foreground">{d.assunto}</td>
                  <td>{d.tipo}</td>
                  <td>{d.solicitanteNome}</td>
                  <td>{d.departamento}</td>
                  <td className="tabular-nums">{formatDateTimeBR(d.recebidaEm)}</td>
                  <td>{rotuloDoResponsavel(d.responsavel)}</td>
                  <td>
                    <PrazoDaDemanda demanda={d} />
                  </td>
                  <td>
                    <SeloDePrioridade prioridade={d.prioridade} />
                  </td>
                  <td>
                    <StatusBadge status={d.situacao} />
                  </td>
                  <td>
                    <BotaoAbrirDemanda demanda={d} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
