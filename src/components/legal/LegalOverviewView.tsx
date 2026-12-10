import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FileSignature,
  RefreshCw,
} from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { daysUntil, formatCurrency, formatDateBR } from '../../utils/formatters';
import { StatusBadge } from '../ui/StatusBadge';

export const LegalOverviewView: React.FC = () => {
  const {
    contracts,
    adjustments,
    controlledDocs,
    obligations,
    openContract,
    navigateTo,
  } = useEstOS();

  const totalContracts = contracts.length;
  const activeContracts = contracts.filter((c) => c.situacao === 'Vigente').length;
  const draftOrSigning = contracts.filter(
    (c) => c.situacao === 'Em elaboração' || c.situacao === 'Pendente de assinatura'
  ).length;
  const expiringSoon = contracts.filter(
    (c) => c.situacao === 'Vigente' && daysUntil(c.dataTermino) <= 60
  );
  const pendingContinuity = contracts.filter(
    (c) =>
      c.situacao === 'Vigente' &&
      (daysUntil(c.dataTermino) <= 90 || c.decisaoContinuidade === 'Em análise')
  );
  const pendingAdjustments = adjustments.filter((a) => a.situacao === 'Pendente de análise');
  const pendingJuridicoObligations = obligations.filter(
    (o) => o.departamento === 'Jurídico' && o.situacao !== 'Concluída'
  );
  const criticalDocs = controlledDocs.filter(
    (d) => d.situacao === 'Próximo do vencimento' || d.situacao === 'Vencido' || d.situacao === 'Pendente de atualização'
  );

  const pendenciasTotais = pendingJuridicoObligations.length + criticalDocs.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <span>Contratos — Jurídico</span>
            <span aria-hidden="true">·</span>
            <span>Consolidação Executiva</span>
          </div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Visão Geral</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigateTo('juridico-contratos')}
            className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
          >
            Gestão de Contratos
          </button>
          <button
            type="button"
            onClick={() => navigateTo('juridico-controle')}
            className="px-3.5 py-2 text-sm font-medium text-white bg-[#1B56B5] rounded-md hover:bg-[#164796]"
          >
            Ir para Controle
          </button>
        </div>
      </div>

      {/* Moderate KPI summary cards — ONLY on Visão Geral per spec */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">Total de contratos</div>
          <div className="text-2xl font-semibold text-slate-900 mt-1.5 tabular-nums">
            {totalContracts}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">Contratos vigentes</div>
          <div className="text-2xl font-semibold text-emerald-700 mt-1.5 tabular-nums">
            {activeContracts}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">Em elaboração / assinatura</div>
          <div className="text-2xl font-semibold text-[#1B56B5] mt-1.5 tabular-nums">
            {draftOrSigning}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">Próximos do vencimento</div>
          <div className="text-2xl font-semibold text-amber-700 mt-1.5 tabular-nums">
            {expiringSoon.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">Pendências contratuais</div>
          <div className="text-2xl font-semibold text-red-700 mt-1.5 tabular-nums">
            {pendenciasTotais}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">Reajustes pendentes</div>
          <div className="text-2xl font-semibold text-amber-700 mt-1.5 tabular-nums">
            {pendingAdjustments.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">Continuidade pendente</div>
          <div className="text-2xl font-semibold text-slate-900 mt-1.5 tabular-nums">
            {pendingContinuity.length}
          </div>
        </div>
      </div>

      {/* Prioritized action tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Continuidade & Vencimentos */}
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-amber-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                Decisões de Continuidade e Vencimentos (≤ 90 dias)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('juridico-controle', { controlSubTab: 'continuidade' })}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1B56B5] hover:underline"
            >
              <span>Abrir Continuidade</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {pendingContinuity.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              Nenhum contrato com decisão de continuidade pendente nos próximos 90 dias.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {pendingContinuity.map((c) => {
                const days = daysUntil(c.dataTermino);
                return (
                  <div
                    key={c.id}
                    className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openContract(c.id)}
                          className="font-mono text-xs font-semibold text-[#1B56B5] hover:underline"
                        >
                          {c.numero}
                        </button>
                        <span className="text-xs text-slate-400">·</span>
                        <span className="text-xs text-slate-600">{c.tipoParte}</span>
                      </div>
                      <div className="text-sm font-medium text-slate-900 truncate">{c.titulo}</div>
                      <div className="text-xs text-slate-500">
                        {c.tipoParte === 'Cliente' ? c.contratanteNome : c.contratadaNome} ·{' '}
                        {formatCurrency(c.valorTotal)}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className={`text-xs font-semibold tabular-nums ${
                          days < 0 ? 'text-red-700' : days <= 30 ? 'text-amber-700' : 'text-slate-700'
                        }`}
                      >
                        {days < 0 ? `${Math.abs(days)} dias em atraso` : `${days} dias p/ vencer`}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        Venc.: {formatDateBR(c.dataTermino)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Obrigações do Jurídico */}
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-[#1B56B5]" />
              <h2 className="text-sm font-semibold text-slate-900">
                Obrigações Pendentes do Jurídico
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('juridico-controle', { controlSubTab: 'obrigacoes' })}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1B56B5] hover:underline"
            >
              <span>Ver todas</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {pendingJuridicoObligations.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500 flex flex-col items-center gap-1.5">
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              <span>Nenhuma obrigação pendente para o Jurídico.</span>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {pendingJuridicoObligations.slice(0, 5).map((obr) => {
                const ct = contracts.find((c) => c.id === obr.contratoId);
                return (
                  <div
                    key={obr.id}
                    className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        {ct && (
                          <button
                            type="button"
                            onClick={() => openContract(ct.id)}
                            className="font-mono font-semibold text-[#1B56B5] hover:underline"
                          >
                            {ct.numero}
                          </button>
                        )}
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-500">{obr.responsavel}</span>
                      </div>
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {obr.descricao}
                      </div>
                      {obr.exigeDocumento && (
                        <div className="text-[11px] text-blue-700 mt-0.5">
                          Exige documento: {obr.tipoDocumentoExigido}
                        </div>
                      )}
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <StatusBadge status={obr.situacao} />
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        Prazo: {formatDateBR(obr.prazo)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Reajustes pendentes */}
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-amber-600" />
              <h2 className="text-sm font-semibold text-slate-900">Reajustes Pendentes de Análise</h2>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('juridico-controle', { controlSubTab: 'reajustes' })}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1B56B5] hover:underline"
            >
              <span>Abrir Reajustes</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {pendingAdjustments.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              Nenhum reajuste pendente no momento.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {pendingAdjustments.map((adj) => {
                const ct = contracts.find((c) => c.id === adj.contratoId);
                return (
                  <div
                    key={adj.id}
                    className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        {ct && (
                          <button
                            type="button"
                            onClick={() => openContract(ct.id)}
                            className="font-mono font-semibold text-[#1B56B5] hover:underline"
                          >
                            {ct.numero}
                          </button>
                        )}
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-600">{adj.indice}</span>
                      </div>
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {ct ? (ct.tipoParte === 'Cliente' ? ct.contratanteNome : ct.contratadaNome) : '—'}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(adj.valorAnterior)}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        Data-base: {formatDateBR(adj.dataBase)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Documentos Controlados críticos */}
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                Documentos Controlados em Alerta
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('juridico-controle', { controlSubTab: 'documentos' })}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1B56B5] hover:underline"
            >
              <span>Abrir Documentos</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {criticalDocs.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              Todos os documentos controlados estão regulares.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {criticalDocs.map((doc) => {
                const ct = contracts.find((c) => c.id === doc.contratoId);
                return (
                  <div
                    key={doc.id}
                    className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        {ct && (
                          <button
                            type="button"
                            onClick={() => openContract(ct.id)}
                            className="font-mono font-semibold text-[#1B56B5] hover:underline"
                          >
                            {ct.numero}
                          </button>
                        )}
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-600">{doc.tipo}</span>
                      </div>
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {doc.documento}
                      </div>
                      <div className="text-xs text-slate-500 font-mono">{doc.numero}</div>
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <StatusBadge status={doc.situacao} />
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        Venc.: {formatDateBR(doc.vencimento)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Em encerramento / elaboração quick note */}
      <div className="bg-white border border-slate-200 rounded-lg px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <FileSignature className="w-4 h-4 text-slate-400" />
          <span>
            Contratos em formalização ou encerramento:{' '}
            <strong className="text-slate-900">
              {contracts.filter((c) => c.situacao === 'Em encerramento').length} em encerramento
            </strong>{' '}
            ·{' '}
            <strong className="text-slate-900">{draftOrSigning} em elaboração/assinatura</strong>.
          </span>
        </div>
        <span>
          O vencimento da vigência não encerra o contrato automaticamente; o encerramento exige fluxo formal com checklist.
        </span>
      </div>
    </div>
  );
};
