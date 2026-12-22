import React, { useState } from 'react';
import { ArrowRight, Check, FileText, Play, Plus, Send, X } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Contract, ContractAdjustment } from '../../types/estos';
import { formatDateBR, formatDateTimeBR, getContractDisplayCode, REFERENCE_TODAY } from '../../utils/formatters';
import { empresasVinculadasDoContrato } from '../../utils/propostasVinculadas';
import { descreverPrazo, situacaoDaData, TOM_DA_SITUACAO_DO_PRAZO } from '../../utils/prazosDeControle';
import {
  dataPrevistaDoReajuste,
  formatarTotais,
  podeIniciarReajuste,
  reajusteEmAndamento,
  reajusteSemProcesso,
  totaisDasLinhas,
} from '../../utils/reajustes';
import {
  aditivoEmPendentes,
  encaminhamentoDoAditivo,
  etapasDoAditivo,
  proximaEtapaDoAditivo,
} from '../../utils/situacoesDoContrato';
import { Modal } from '../ui/Modal';
import { Botao } from '../ui/Botao';
import { Selo } from '../ui/Selo';
import { StatusBadge } from '../ui/StatusBadge';
import { CaminhoDeEtapas } from '../ui/CaminhoDeEtapas';
import { DocumentoDoReajuste } from './DocumentoDoReajuste';
import { ReajusteModal } from './ReajusteModal';

// Aba Reajustes do registro do contrato (pedido de 18/12/2026): reajustes previstos e o histórico
// centralizado de todos os processos, do documento à assinatura do termo aditivo. Nada é sobrescrito:
// cada processo é um registro próprio.

const Dado: React.FC<{ rotulo: string; children: React.ReactNode }> = ({ rotulo, children }) => (
  <div>
    <dt className="text-muted-foreground">{rotulo}</dt>
    <dd className="text-foreground mt-0.5">{children}</dd>
  </div>
);

export const ReajustesDoContrato: React.FC<{ contract: Contract }> = ({ contract }) => {
  const {
    adjustments,
    proposals,
    registrarDecisaoDoReajuste,
    registrarAssinaturaDoReajuste,
    advanceAddendum,
    decidirEncaminhamentoDoAditivo,
  } = useEstOS();
  const [iniciando, setIniciando] = useState<{ reajuste: ContractAdjustment | null } | null>(null);
  const [documentoAberto, setDocumentoAberto] = useState<ContractAdjustment | null>(null);
  const [decisao, setDecisao] = useState<{ processo: ContractAdjustment; tipo: 'Aprovado' | 'Recusado' } | null>(null);
  // D-101: decisão da Gestão de Contratos sobre o encaminhamento do termo aditivo
  const [encaminhando, setEncaminhando] = useState<{
    aditivoId: string;
    identificacao: string;
    tipo: 'Encaminhado' | 'Não encaminhado';
  } | null>(null);
  const [nota, setNota] = useState('');
  const [assinatura, setAssinatura] = useState<ContractAdjustment | null>(null);
  const [dataAssinatura, setDataAssinatura] = useState('');
  const [dataAplicacao, setDataAplicacao] = useState('');
  const [erroAssinatura, setErroAssinatura] = useState('');

  const doContrato = adjustments.filter((a) => a.contratoId === contract.id);
  const previstos = doContrato
    .filter(reajusteSemProcesso)
    .sort((a, b) => dataPrevistaDoReajuste(a).localeCompare(dataPrevistaDoReajuste(b)));
  // Processos (com documento) e registros antigos já concluídos, do mais recente ao mais antigo
  const processos = doContrato
    .filter((a) => !reajusteSemProcesso(a))
    .sort((a, b) => (b.dataElaboracao || b.dataBase).localeCompare(a.dataElaboracao || a.dataBase));
  const emAndamento = doContrato.some(reajusteEmAndamento);
  const podeIniciar = podeIniciarReajuste(contract);
  const { representantes, coligadas } = empresasVinculadasDoContrato(contract, proposals);
  const parte = contract.tipoParte === 'Cliente' ? 'cliente' : 'fornecedor';
  const motivoBloqueio = emAndamento
    ? 'Há um processo de reajuste em andamento neste contrato.'
    : !podeIniciar
    ? `O processo de reajuste começa com o contrato Vigente (situação atual: ${contract.situacao}).`
    : '';

  const abrirAssinatura = (p: ContractAdjustment) => {
    setAssinatura(p);
    setDataAssinatura(REFERENCE_TODAY);
    setDataAplicacao(p.dataPrevistaAplicacao || '');
    setErroAssinatura('');
  };

  const confirmarAssinatura = () => {
    if (!assinatura) return;
    if (!dataAssinatura || !dataAplicacao) {
      setErroAssinatura('Informe a data da assinatura e a data efetiva de aplicação dos novos valores.');
      return;
    }
    registrarAssinaturaDoReajuste(assinatura.id, dataAssinatura, dataAplicacao);
    setAssinatura(null);
  };

  const confirmarEncaminhamento = () => {
    if (!encaminhando) return;
    decidirEncaminhamentoDoAditivo(contract.id, encaminhando.aditivoId, encaminhando.tipo, nota);
    setEncaminhando(null);
    setNota('');
  };

  const confirmarDecisao = () => {
    if (!decisao) return;
    registrarDecisaoDoReajuste(decisao.processo.id, decisao.tipo, nota);
    setDecisao(null);
    setNota('');
  };

  // As janelas ficam fora do bloco animado da aba (senão o cabeçalho fixo do registro passa por cima delas)
  return (
    <>
    <div className="space-y-5">
      {/* Reajustes previstos: o alerta permite iniciar o processo direto daqui */}
      <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Reajustes previstos</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Cadastro do contrato: índice {contract.indiceReajuste || 'não definido'} · periodicidade{' '}
              {contract.periodicidadeReajuste} · data-base {formatDateBR(contract.dataBaseReajuste)}
            </p>
          </div>
          {previstos.length === 0 && (
            <Botao
              variante="contorno"
              tamanho="pequeno"
              disabled={Boolean(motivoBloqueio)}
              title={motivoBloqueio || undefined}
              onClick={() => setIniciando({ reajuste: null })}
            >
              <Plus />
              Novo reajuste
            </Botao>
          )}
        </div>
        {previstos.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted-foreground">
            Nenhum reajuste previsto.
            {motivoBloqueio && previstos.length === 0 ? ` ${motivoBloqueio}` : ''}
          </div>
        ) : (
          <div className="divide-y divide-border">
            {previstos.map((a) => {
              const data = dataPrevistaDoReajuste(a);
              const situacao = situacaoDaData(data);
              return (
                <div key={a.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-foreground">Reajuste {a.indice || ''}</span>
                      <StatusBadge status={a.situacao} />
                      {(situacao === 'vencido' || situacao === 'proximo') && (
                        <Selo tom={TOM_DA_SITUACAO_DO_PRAZO[situacao]}>
                          {situacao === 'vencido' ? 'Reajuste vencido' : 'Reajuste próximo'}
                        </Selo>
                      )}
                    </div>
                    <div className="text-muted-foreground">
                      Data prevista {formatDateBR(data)} · {descreverPrazo(situacao, data)}
                      {a.observacao ? ` · ${a.observacao}` : ''}
                    </div>
                  </div>
                  <Botao
                    variante="principal"
                    tamanho="pequeno"
                    disabled={Boolean(motivoBloqueio)}
                    title={motivoBloqueio || undefined}
                    onClick={() => setIniciando({ reajuste: a })}
                  >
                    <Play />
                    Iniciar reajuste
                  </Botao>
                </div>
              );
            })}
            {motivoBloqueio && <div className="px-5 py-2.5 text-xs text-muted-foreground">{motivoBloqueio}</div>}
          </div>
        )}
      </div>

      {/* Histórico centralizado dos processos */}
      <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border">
          <h2 className="text-sm font-semibold text-foreground">Processos de reajuste</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Todos os reajustes realizados ou em andamento, com documentos, valores, datas e movimentações.
          </p>
        </div>
        {processos.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted-foreground">Nenhum processo de reajuste registrado.</div>
        ) : (
          <div className="divide-y divide-border">
            {processos.map((p) => {
              const aditivo = p.aditivoId ? contract.aditivos.find((ad) => ad.id === p.aditivoId) : undefined;
              const etapas = aditivo ? etapasDoAditivo(aditivo) : [];
              const idxAditivo = aditivo ? etapas.indexOf(aditivo.situacaoFormalizacao) : -1;
              const proxima = aditivo ? proximaEtapaDoAditivo(aditivo) : undefined;
              // D-101: encaminhado → as etapas avançam só em Contratos Pendentes; aqui fica para consulta.
              // Não encaminhado → a Gestão de Contratos avança as etapas neste registro.
              const encaminhamento = aditivo ? encaminhamentoDoAditivo(aditivo) : undefined;
              const emPendentes = aditivo ? aditivoEmPendentes(aditivo) : false;
              const linhas = p.linhas || [];
              const anteriores = linhas.length > 0 ? formatarTotais(totaisDasLinhas(linhas, 'valorAtual')) : null;
              const propostos = linhas.length > 0 ? formatarTotais(totaisDasLinhas(linhas, 'valorProposto')) : null;
              return (
                <div key={p.id} className="p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {p.identificacao || `Reajuste ${p.indice}`}
                        </span>
                        {p.modelo && <Selo tom="neutro">{p.modelo}</Selo>}
                        <StatusBadge status={p.situacao} />
                      </div>
                      {!p.documentoGerado && (
                        <div className="text-xs text-muted-foreground">
                          Registro anterior ao processo de reajuste{p.observacao ? ` · ${p.observacao}` : ''}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {p.documentoGerado && (
                        <Botao variante="contorno" tamanho="pequeno" onClick={() => setDocumentoAberto(p)}>
                          <FileText />
                          Ver {p.modelo === 'Ofício' ? 'ofício' : 'proposta'}
                        </Botao>
                      )}
                      {p.situacao === 'Aguardando aprovação do cliente' && (
                        <>
                          <Botao variante="excluir" tamanho="pequeno" onClick={() => setDecisao({ processo: p, tipo: 'Recusado' })}>
                            <X />
                            Registrar recusa
                          </Botao>
                          <Botao variante="principal" tamanho="pequeno" onClick={() => setDecisao({ processo: p, tipo: 'Aprovado' })}>
                            <Check />
                            Registrar aprovação
                          </Botao>
                        </>
                      )}
                      {aditivo && encaminhamento === 'Aguardando decisão' && (
                        <>
                          <Botao
                            variante="contorno"
                            tamanho="pequeno"
                            onClick={() =>
                              setEncaminhando({ aditivoId: aditivo.id, identificacao: aditivo.identificacao, tipo: 'Não encaminhado' })
                            }
                          >
                            <X />
                            Não encaminhar
                          </Botao>
                          <Botao
                            variante="principal"
                            tamanho="pequeno"
                            onClick={() =>
                              setEncaminhando({ aditivoId: aditivo.id, identificacao: aditivo.identificacao, tipo: 'Encaminhado' })
                            }
                          >
                            <Send />
                            Encaminhar para Contratos Pendentes
                          </Botao>
                        </>
                      )}
                      {aditivo && encaminhamento === 'Não encaminhado' && proxima && proxima !== 'Assinado' && (
                        <Botao
                          variante="principal"
                          tamanho="pequeno"
                          onClick={() => advanceAddendum(contract.id, aditivo.id, proxima)}
                        >
                          Avançar para {proxima}
                          <ArrowRight />
                        </Botao>
                      )}
                      {aditivo && proxima === 'Assinado' && (
                        <Botao variante="principal" tamanho="pequeno" onClick={() => abrirAssinatura(p)}>
                          <Check />
                          Registrar assinatura
                        </Botao>
                      )}
                    </div>
                  </div>

                  <dl className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-3 text-xs">
                    <Dado rotulo="Modelo documental">{p.modelo || '—'}</Dado>
                    <Dado rotulo="Data de elaboração">{formatDateBR(p.dataElaboracao)}</Dado>
                    <Dado rotulo="Índice e percentual">
                      {p.indice || '—'}
                      {p.percentualAplicado !== undefined ? ` · ${p.percentualAplicado.toLocaleString('pt-BR')}%` : ''}
                    </Dado>
                    <Dado rotulo="Data prevista para aplicação">
                      {formatDateBR(p.dataPrevistaAplicacao || dataPrevistaDoReajuste(p))}
                    </Dado>
                    <Dado rotulo="Valores anteriores">
                      <span className="font-mono">{anteriores ?? formatarTotais([{ moeda: 'BRL', total: p.valorAnterior }])}</span>
                    </Dado>
                    <Dado rotulo="Valores propostos">
                      <span className="font-mono font-semibold">
                        {propostos ?? (p.valorNovo ? formatarTotais([{ moeda: 'BRL', total: p.valorNovo }]) : '—')}
                      </span>
                    </Dado>
                    <Dado rotulo={`Aprovação do ${parte}`}>
                      {p.aprovacaoCliente
                        ? `${p.aprovacaoCliente}${p.dataDecisaoCliente ? ` em ${formatDateBR(p.dataDecisaoCliente)}` : ''}`
                        : '—'}
                    </Dado>
                    <Dado rotulo="Termo aditivo vinculado">
                      {aditivo ? (
                        <span className="inline-flex flex-wrap items-center gap-1.5">
                          {aditivo.identificacao}
                          <StatusBadge status={aditivo.situacaoFormalizacao} />
                        </span>
                      ) : p.situacao === 'Recusado pelo cliente' ? (
                        'Não gerado (recusa)'
                      ) : (
                        '—'
                      )}
                    </Dado>
                    <Dado rotulo="Encaminhamento para Pendentes">
                      {encaminhamento ? (
                        `${encaminhamento}${aditivo?.dataEncaminhamento ? ` em ${formatDateBR(aditivo.dataEncaminhamento)}` : ''}`
                      ) : (
                        '—'
                      )}
                    </Dado>
                    <Dado rotulo="Data de assinatura">{formatDateBR(p.dataAssinatura)}</Dado>
                    <Dado rotulo="Data de aplicação">{formatDateBR(p.dataAplicacao)}</Dado>
                    <Dado rotulo="Documentos relacionados">
                      <div className="space-y-0.5 font-mono text-[11px]">
                        {p.documentoGerado && <div>{p.documentoGerado}</div>}
                        {aditivo && (
                          <div>
                            {aditivo.documentoVinculado}
                            <span className="font-sans text-muted-foreground">
                              {aditivo.situacaoFormalizacao === 'Assinado' ? ' (assinado)' : ' (em formalização)'}
                            </span>
                          </div>
                        )}
                        {!p.documentoGerado && !aditivo && '—'}
                      </div>
                    </Dado>
                    {(p.condicoesComerciais || p.justificativa) && (
                      <Dado rotulo="Condições e justificativa">
                        {[p.condicoesComerciais, p.justificativa].filter(Boolean).join(' · ')}
                      </Dado>
                    )}
                  </dl>

                  {aditivo && idxAditivo >= 0 && (
                    <div className="space-y-1.5">
                      <CaminhoDeEtapas
                        rotulo={`Formalização de ${aditivo.identificacao}`}
                        etapas={etapas.map((etapa, i) => ({
                          nome: etapa,
                          estado:
                            i < idxAditivo || (i === idxAditivo && etapa === 'Assinado')
                              ? 'feita'
                              : i === idxAditivo
                              ? 'atual'
                              : 'falta',
                        }))}
                      />
                      <p className="text-xs text-muted-foreground">
                        {encaminhamento === 'Aguardando decisão'
                          ? 'Termo aditivo aguardando a decisão da Gestão de Contratos: encaminhar ou não para Contratos Pendentes.'
                          : emPendentes
                          ? 'Encaminhado para Contratos Pendentes: as etapas avançam naquela tela, com o Jurídico. Aqui, apenas consulta.'
                          : aditivo.situacaoFormalizacao === 'Pendente de assinatura'
                          ? 'Conteúdo aprovado; falta concluir a assinatura. Acompanhamento pela Gestão de Contratos, neste registro.'
                          : aditivo.situacaoFormalizacao === 'Assinado'
                          ? `Assinado; alterações aplicadas: ${aditivo.alteracoesAplicadas || 'não registradas'}`
                          : 'Não encaminhado: a Gestão de Contratos conduz as etapas neste registro, sem pendência jurídica.'}
                      </p>
                    </div>
                  )}

                  {p.valoresAnteriores && (
                    <div className="p-3 bg-muted/40 border border-border rounded-xl text-xs">
                      <div className="font-medium text-foreground mb-1">Valores e condições anteriores (preservados)</div>
                      <div className="text-muted-foreground">
                        Valor total: <span className="font-mono">{formatarTotais([{ moeda: 'BRL', total: p.valoresAnteriores.valorTotal }])}</span>
                        {p.valoresAnteriores.itens.length > 0 &&
                          ` · ${p.valoresAnteriores.itens
                            .map((i) => `${i.descricao}: ${formatarTotais([{ moeda: i.moeda, total: i.valorUnitario }])} (unitário)`)
                            .join(' · ')}`}
                      </div>
                    </div>
                  )}

                  {(p.historico || []).length > 0 && (
                    <details className="text-xs">
                      <summary className="cursor-pointer font-medium text-foreground">
                        Histórico de movimentações ({(p.historico || []).length})
                      </summary>
                      <div className="mt-2 divide-y divide-border/60">
                        {(p.historico || []).map((h) => (
                          <div key={h.id} className="py-1.5 flex flex-wrap items-baseline justify-between gap-2">
                            <div>
                              <span className="font-medium text-foreground">{h.acao}</span>
                              {h.detalhe && <span className="text-muted-foreground"> — {h.detalhe}</span>}
                            </div>
                            <span className="text-muted-foreground/70 tabular-nums">
                              {h.usuario} · {formatDateTimeBR(h.data)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>

      <ReajusteModal
        open={Boolean(iniciando)}
        onClose={() => setIniciando(null)}
        contrato={contract}
        reajuste={iniciando?.reajuste}
      />

      {documentoAberto && documentoAberto.modelo && (
        <Modal
          open
          onClose={() => setDocumentoAberto(null)}
          title={`Documento demonstrativo — ${documentoAberto.documentoGerado}`}
          subtitle="Pré-visualização simulada · Sem armazenamento real"
          size="xl"
          footer={
            <Botao variante="principal" onClick={() => setDocumentoAberto(null)}>
              Fechar
            </Botao>
          }
        >
          <DocumentoDoReajuste
            contrato={contract}
            representantes={representantes}
            coligadas={coligadas}
            dados={{
              modelo: documentoAberto.modelo,
              identificacao: documentoAberto.identificacao || 'Reajuste',
              documento: documentoAberto.documentoGerado,
              dataElaboracao: documentoAberto.dataElaboracao || '',
              indice: documentoAberto.indice,
              percentual: documentoAberto.percentualAplicado ?? null,
              linhas: documentoAberto.linhas || [],
              dataPrevistaAplicacao: documentoAberto.dataPrevistaAplicacao || '',
              condicoesComerciais: documentoAberto.condicoesComerciais,
              justificativa: documentoAberto.justificativa,
            }}
          />
        </Modal>
      )}

      <Modal
        open={Boolean(decisao)}
        onClose={() => setDecisao(null)}
        title={decisao?.tipo === 'Aprovado' ? `Registrar aprovação do ${parte}` : `Registrar recusa do ${parte}`}
        subtitle={`${getContractDisplayCode(contract)} · ${decisao?.processo.identificacao || ''}`}
        size="md"
        footer={
          <>
            <Botao variante="contorno" onClick={() => setDecisao(null)}>
              Cancelar
            </Botao>
            <Botao variante={decisao?.tipo === 'Aprovado' ? 'principal' : 'excluir'} onClick={confirmarDecisao}>
              {decisao?.tipo === 'Aprovado' ? 'Registrar aprovação' : 'Registrar recusa'}
            </Botao>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <p className="text-muted-foreground">
            {decisao?.tipo === 'Aprovado'
              ? 'A aprovação gera o termo aditivo vinculado a este contrato (Termo aditivo pendente) e o contrato passa a "Aditivo em negociação". Em seguida, a Gestão de Contratos decide se o encaminha para Contratos Pendentes.'
              : 'A recusa fica no histórico. O documento e os valores propostos são preservados; o contrato não é alterado e não há termo aditivo.'}
          </p>
          <label className="block">
            <span className="font-medium text-foreground">Observação (opcional)</span>
            <textarea
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              rows={3}
              className="mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl"
            />
          </label>
        </div>
      </Modal>

      <Modal
        open={Boolean(encaminhando)}
        onClose={() => setEncaminhando(null)}
        title={
          encaminhando?.tipo === 'Encaminhado' ? 'Encaminhar para Contratos Pendentes' : 'Não encaminhar o termo aditivo'
        }
        subtitle={`${getContractDisplayCode(contract)} · ${encaminhando?.identificacao || ''}`}
        size="md"
        footer={
          <>
            <Botao variante="contorno" onClick={() => setEncaminhando(null)}>
              Cancelar
            </Botao>
            <Botao variante="principal" onClick={confirmarEncaminhamento}>
              {encaminhando?.tipo === 'Encaminhado' ? 'Encaminhar' : 'Não encaminhar'}
            </Botao>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <p className="text-muted-foreground">
            {encaminhando?.tipo === 'Encaminhado'
              ? 'O termo aditivo passa a aparecer em Contratos Pendentes, vinculado a este contrato, e tramita pelo Jurídico (Em análise, Em elaboração, Em análise do cliente). Em Pendente de assinatura, o acompanhamento volta a este registro.'
              : 'Não é gerada pendência jurídica. O termo aditivo, os documentos e o histórico ficam neste contrato, e a Gestão de Contratos conduz as etapas aqui. Não equivale a aprovação, assinatura ou conclusão.'}
          </p>
          <p className="text-muted-foreground">A decisão é definitiva.</p>
          <label className="block">
            <span className="font-medium text-foreground">Observação (opcional)</span>
            <textarea
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              rows={3}
              className="mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl"
            />
          </label>
        </div>
      </Modal>

      <Modal
        open={Boolean(assinatura)}
        onClose={() => setAssinatura(null)}
        title="Registrar assinatura do termo aditivo"
        subtitle={`${getContractDisplayCode(contract)} · ${assinatura?.identificacao || ''}`}
        size="md"
        footer={
          <>
            <Botao variante="contorno" onClick={() => setAssinatura(null)}>
              Cancelar
            </Botao>
            <Botao variante="principal" onClick={confirmarAssinatura}>
              <Check />
              Registrar como Assinado
            </Botao>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <p className="text-muted-foreground">
            Os valores do contrato passam aos valores formalizados no termo aditivo; os anteriores ficam preservados no
            processo e no histórico. A data de aplicação é a data de início dos novos valores e não se confunde com a data
            da assinatura.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="font-medium text-foreground">Data da assinatura</span>
              <input
                type="date"
                value={dataAssinatura}
                onChange={(e) => setDataAssinatura(e.target.value)}
                className="mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl"
              />
            </label>
            <label className="block">
              <span className="font-medium text-foreground">Data efetiva de aplicação</span>
              <input
                type="date"
                value={dataAplicacao}
                onChange={(e) => setDataAplicacao(e.target.value)}
                className="mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl"
              />
            </label>
          </div>
          {erroAssinatura && (
            <div className="p-3 bg-urgente-suave border border-urgente/30 rounded-xl text-urgente-forte" role="alert">
              {erroAssinatura}
            </div>
          )}
        </div>
      </Modal>
    </>
  );
};
