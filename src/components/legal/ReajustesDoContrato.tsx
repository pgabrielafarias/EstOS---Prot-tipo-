import React, { useState } from 'react';
import { ArrowRight, Check, ChevronDown, FileCheck2, FileText, Play, Plus, Send, X } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Contract, ContractAdjustment } from '../../types/estos';
import { formatDateBR, formatDateTimeBR, getContractDisplayCode } from '../../utils/formatters';
import { empresasVinculadasDoContrato } from '../../utils/propostasVinculadas';
import { descreverPrazo, situacaoDaData, TOM_DA_SITUACAO_DO_PRAZO } from '../../utils/prazosDeControle';
import {
  aguardaFormalizacao,
  apostilamentoDoReajuste,
  dataPrevistaDoReajuste,
  ETAPAS_DO_REAJUSTE,
  formalizacaoPendente,
  formatarTotais,
  identificacaoPrevistaDoManual,
  motivoParaNaoCadastrar,
  motivoParaNaoIniciar,
  nomeDaVersao,
  numeroDaVersao,
  podeGerarNovaVersao,
  quantidadeDeVersoes,
  validarReajusteManual,
  type DadosDoReajusteManual,
  reajusteNaoIniciado,
  situacaoDoReajuste,
  totaisDasLinhas,
  versoesDoReajuste,
} from '../../utils/reajustes';
import {
  aditivoEmPendentes,
  aditivoFinalizado,
  aditivoSemResponsavel,
  documentosDoAditivo,
  encaminhamentoDoAditivo,
  etapaNoFluxoDoAditivo,
  etapasDoAditivo,
} from '../../utils/situacoesDoContrato';
import { Modal } from '../ui/Modal';
import { Botao } from '../ui/Botao';
import { Selo } from '../ui/Selo';
import { StatusBadge } from '../ui/StatusBadge';
import { CaminhoDeEtapas } from '../ui/CaminhoDeEtapas';
import { AcoesDeAssinaturaDoAditivo } from './AcoesDeAssinaturaDoAditivo';
import { ApostilamentoDoReajuste } from './ApostilamentoDoReajuste';
import { DocumentoDoReajuste } from './DocumentoDoReajuste';
import { FormalizacaoDoReajusteModal } from './FormalizacaoDoReajusteModal';
import { SituacaoDoAditivo, textoDoResponsavel } from './SituacaoDoAditivo';
import { ReajusteModal } from './ReajusteModal';

// Aba Reajustes do registro do contrato (pedido de 18/12/2026): reajustes previstos e o histórico
// centralizado de todos os processos, do documento à assinatura do termo aditivo. Nada é sobrescrito:
// cada processo é um registro próprio. D-102: os reajustes vêm do cronograma automático da vigência; cada um
// é iniciado aqui ou no Controle e passa pelas etapas do reajuste em negociação até Aprovado ou Recusado.
// D-103: sem os cartões de indicadores (ficam no Controle); "Novo reajuste" cadastra uma ocorrência à mão;
// etapa "Em análise" no fluxo; histórico de cada processo abre e fecha.
// D-104: em "Processos de reajuste", um bloco por reajuste (abre e fecha) com as versões da proposta. A recusa
// encerra só a versão; "Gerar nova versão da proposta" cria a seguinte no mesmo reajuste, sem novo registro.
// D-105: o termo aditivo do reajuste fica aqui só para consulta (dados, etapa, linha do tempo e documentos); as
// etapas e a assinatura avançam na aba Continuidade e aditivos. O encaminhamento para Pendentes continua aqui.
// D-130: aprovado o reajuste, a forma de formalização é escolhida aqui (ou no Controle). O apostilamento é conduzido aqui.

const INDICES_DO_REAJUSTE = ['IPCA', 'IGP-M', 'INPC'];
const PERIODICIDADES_DO_REAJUSTE = ['Anual', 'Semestral'];
const CAMPO = 'mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl bg-card';

const Dado: React.FC<{ rotulo: string; children: React.ReactNode }> = ({ rotulo, children }) => (
  <div>
    <dt className="text-muted-foreground">{rotulo}</dt>
    <dd className="text-foreground mt-0.5">{children}</dd>
  </div>
);

export const ReajustesDoContrato: React.FC<{ contract: Contract; onAbrirContinuidade?: () => void }> = ({
  contract,
  onAbrirContinuidade,
}) => {
  const {
    adjustments,
    proposals,
    registrarDecisaoDoReajuste,
    decidirEncaminhamentoDoAditivo,
    avancarEtapaDoReajuste,
    cadastrarReajusteManual,
    users,
  } = useEstOS();
  // D-103: cadastro manual ("Novo reajuste") e histórico aberto por versão
  const [cadastro, setCadastro] = useState<DadosDoReajusteManual | null>(null);
  const [erroCadastro, setErroCadastro] = useState('');
  const [historicoAberto, setHistoricoAberto] = useState<Set<string>>(new Set());
  // D-104: blocos de reajuste e detalhes de versão abertos ou fechados. Guarda o que foi alternado em relação ao
  // padrão: o reajuste em negociação ou com o termo aditivo em formalização (D-105: só consulta) e a versão atual
  // começam abertos; os demais, fechados.
  const [blocosAlternados, setBlocosAlternados] = useState<Set<string>>(new Set());
  const [versoesAlternadas, setVersoesAlternadas] = useState<Set<string>>(new Set());
  const alternarNoConjunto = (setter: React.Dispatch<React.SetStateAction<Set<string>>>, chave: string) =>
    setter((atual) => {
      const novo = new Set(atual);
      if (novo.has(chave)) novo.delete(chave);
      else novo.add(chave);
      return novo;
    });
  const comAcaoPendente = (a: ContractAdjustment) =>
    a.situacao === 'Reajuste em negociação' ||
    formalizacaoPendente(a, contract) ||
    Boolean(a.aditivoId && contract.aditivos.some((ad) => ad.id === a.aditivoId && !aditivoFinalizado(ad)));
  const blocoAberto = (a: ContractAdjustment) => comAcaoPendente(a) !== blocosAlternados.has(a.id);
  const versaoAberta = (chave: string, atual: boolean) => atual !== versoesAlternadas.has(chave);
  const [iniciando, setIniciando] = useState<{
    reajuste: ContractAdjustment | null;
    modo: 'iniciar' | 'elaborar' | 'nova-versao';
  } | null>(null);
  const [documentoAberto, setDocumentoAberto] = useState<ContractAdjustment | null>(null);
  const [decisao, setDecisao] = useState<{ processo: ContractAdjustment; tipo: 'Aprovado' | 'Recusado' } | null>(null);
  // D-101: decisão da Gestão de Contratos sobre o encaminhamento do termo aditivo
  const [encaminhando, setEncaminhando] = useState<{
    aditivoId: string;
    identificacao: string;
    tipo: 'Encaminhado' | 'Não encaminhado';
  } | null>(null);
  const [nota, setNota] = useState('');
  const [formalizando, setFormalizando] = useState<ContractAdjustment | null>(null); // D-130

  // D-102: todos os reajustes do contrato, cada um com a sua situação, na ordem da data prevista
  const doContrato = adjustments
    .filter((a) => a.contratoId === contract.id)
    .sort((a, b) => (a.proximoReajuste || '9999').localeCompare(b.proximoReajuste || '9999'));
  // Processos iniciados (em negociação, aprovados ou recusados), do mais recente ao mais antigo
  const processos = doContrato
    .filter((a) => !reajusteNaoIniciado(a))
    .sort((a, b) =>
      (b.dataInicioNegociacao || b.dataElaboracao || b.proximoReajuste || '').localeCompare(
        a.dataInicioNegociacao || a.dataElaboracao || a.proximoReajuste || ''
      )
    );
  const motivoBloqueio = motivoParaNaoIniciar(contract, adjustments);
  const { representantes, coligadas } = empresasVinculadasDoContrato(contract, proposals);
  const parte = contract.tipoParte === 'Cliente' ? 'cliente' : 'fornecedor';
  const motivoCadastro = motivoParaNaoCadastrar(contract);
  const abrirCadastro = () => {
    setCadastro({
      dataBase: contract.dataBaseReajuste || '',
      proximoReajuste: '',
      periodicidade: PERIODICIDADES_DO_REAJUSTE.includes(contract.periodicidadeReajuste) ? contract.periodicidadeReajuste : '',
      indice: contract.indiceReajuste || '',
      responsavel: contract.responsavelJuridico || '',
      observacao: '',
    });
    setErroCadastro('');
  };
  const alterarCadastro = (campo: keyof DadosDoReajusteManual, valor: string) => {
    setCadastro((atual) => (atual ? { ...atual, [campo]: valor } : atual));
    setErroCadastro('');
  };
  const salvarCadastro = () => {
    if (!cadastro) return;
    const erro = cadastrarReajusteManual(contract.id, cadastro);
    if (erro) {
      setErroCadastro(erro);
      return;
    }
    setCadastro(null);
  };
  // "Acompanhar" na tabela de previstos: abre o bloco do reajuste e rola até ele
  const acompanhar = (a: ContractAdjustment) => {
    if (!blocoAberto(a)) alternarNoConjunto(setBlocosAlternados, a.id);
    document.getElementById(`processo-${a.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

  // D-104: valores anteriores e propostos de uma versão (por moeda, pelas linhas do documento)
  const valoresDaVersao = (v: ContractAdjustment) => {
    const linhas = v.linhas || [];
    return {
      anteriores:
        linhas.length > 0
          ? formatarTotais(totaisDasLinhas(linhas, 'valorAtual'))
          : formatarTotais([{ moeda: 'BRL', total: v.valorAnterior }]),
      propostos:
        linhas.length > 0
          ? formatarTotais(totaisDasLinhas(linhas, 'valorProposto'))
          : v.valorNovo
          ? formatarTotais([{ moeda: 'BRL', total: v.valorNovo }])
          : '—',
    };
  };

  // Detalhes de uma versão da proposta (o conteúdo do processo até a D-103). A versão atual tem as ações do
  // processo e o termo aditivo; as anteriores são só consulta (detalhes, documento e histórico).
  const detalhesDaVersao = (p: ContractAdjustment, chave: string, atual: boolean) => {
    const aditivo = atual && p.aditivoId ? contract.aditivos.find((ad) => ad.id === p.aditivoId) : undefined;
    const etapas = aditivo ? etapasDoAditivo(aditivo) : [];
    const idxAditivo = aditivo ? etapas.indexOf(etapaNoFluxoDoAditivo(aditivo)) : -1;
    const semResponsavel = aditivo ? aditivoSemResponsavel(aditivo) : false;
    const apostilamento = atual ? apostilamentoDoReajuste(p, contract) : undefined;
    // D-105: aqui o termo aditivo é só consulta; as etapas e a assinatura avançam na aba Continuidade e aditivos.
    // O encaminhamento para Contratos Pendentes (D-101) continua sendo decidido aqui.
    const encaminhamento = aditivo ? encaminhamentoDoAditivo(aditivo) : undefined;
    const emPendentes = aditivo ? aditivoEmPendentes(aditivo) : false;
    // D-102: etapas do reajuste em negociação e o fim do ciclo (Aprovado ou Recusado)
    const emNegociacao = atual && p.situacao === 'Reajuste em negociação';
    const idxEtapa = emNegociacao && p.etapa ? ETAPAS_DO_REAJUSTE.indexOf(p.etapa) : ETAPAS_DO_REAJUSTE.length;
    const proximaEtapa = emNegociacao ? ETAPAS_DO_REAJUSTE[idxEtapa + 1] : undefined;
    const semDocumento = p.etapa === 'Em elaboração' && !p.documentoGerado;
    const { anteriores, propostos } = valoresDaVersao(p);
    const historico = p.historico || [];
    return (
      <>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-0.5 text-xs text-muted-foreground">
            {p.dataInicioNegociacao && (
              <div>
                Iniciada em {formatDateBR(p.dataInicioNegociacao)} por {p.responsavel || '—'}
                {p.proximoReajuste ? ` · data prevista ${formatDateBR(p.proximoReajuste)}` : ''}
              </div>
            )}
            {!p.documentoGerado && !p.dataInicioNegociacao && (
              <div>Registro anterior ao processo de reajuste{p.observacao ? ` · ${p.observacao}` : ''}</div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {p.documentoGerado && (
              <Botao variante="contorno" tamanho="pequeno" onClick={() => setDocumentoAberto(p)}>
                <FileText />
                Ver {p.modelo === 'Ofício' ? 'ofício' : 'proposta'}
              </Botao>
            )}
            {emNegociacao && semDocumento && (
              <Botao variante="principal" tamanho="pequeno" onClick={() => setIniciando({ reajuste: p, modo: 'elaborar' })}>
                <FileText />
                Gerar {p.modelo === 'Ofício' ? 'ofício' : 'proposta'}
              </Botao>
            )}
            {emNegociacao && proximaEtapa && (
              <Botao
                variante="principal"
                tamanho="pequeno"
                disabled={semDocumento}
                title={semDocumento ? 'Gere o documento do reajuste antes de enviá-lo ao cliente.' : undefined}
                onClick={() => avancarEtapaDoReajuste(p.id)}
              >
                Avançar para {proximaEtapa}
                <ArrowRight />
              </Botao>
            )}
            {emNegociacao && p.etapa === 'Pendente de aprovação' && (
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
            {atual && aguardaFormalizacao(p) && (
              <Botao variante="principal" tamanho="pequeno" onClick={() => setFormalizando(p)}>
                <FileCheck2 />
                Escolher formalização
              </Botao>
            )}
            {aditivo && encaminhamento === 'Aguardando decisão' && (
              <>
                <Botao
                  variante="contorno"
                  tamanho="pequeno"
                  onClick={() => setEncaminhando({ aditivoId: aditivo.id, identificacao: aditivo.identificacao, tipo: 'Não encaminhado' })}
                >
                  <X />
                  Não encaminhar
                </Botao>
                <Botao
                  variante="principal"
                  tamanho="pequeno"
                  onClick={() => setEncaminhando({ aditivoId: aditivo.id, identificacao: aditivo.identificacao, tipo: 'Encaminhado' })}
                >
                  <Send />
                  Encaminhar para Contratos Pendentes
                </Botao>
              </>
            )}
          </div>
        </div>

        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-3 text-xs">
          <Dado rotulo="Modelo documental">{p.modelo || '—'}</Dado>
          <Dado rotulo="Início da negociação">
            {p.dataInicioNegociacao ? `${formatDateBR(p.dataInicioNegociacao)} · ${p.responsavel || '—'}` : '—'}
          </Dado>
          <Dado rotulo="Data prevista do reajuste">{formatDateBR(p.proximoReajuste)}</Dado>
          <Dado rotulo="Data de elaboração">{formatDateBR(p.dataElaboracao)}</Dado>
          <Dado rotulo="Índice e percentual">
            {p.indice || '—'}
            {p.percentualAplicado !== undefined ? ` · ${p.percentualAplicado.toLocaleString('pt-BR')}%` : ''}
          </Dado>
          <Dado rotulo="Data prevista para aplicação">{formatDateBR(p.dataPrevistaAplicacao || dataPrevistaDoReajuste(p))}</Dado>
          <Dado rotulo="Valores anteriores">
            <span className="font-mono">{anteriores}</span>
          </Dado>
          <Dado rotulo="Valores propostos">
            <span className="font-mono font-semibold">{propostos}</span>
          </Dado>
          <Dado rotulo={`Aceite formal do ${parte}`}>
            {p.aprovacaoCliente ? `${p.aprovacaoCliente}${p.dataDecisaoCliente ? ` em ${formatDateBR(p.dataDecisaoCliente)}` : ''}` : '—'}
          </Dado>
          <Dado rotulo={apostilamento ? 'Apostilamento vinculado' : p.formalizacao === 'Aguardando escolha' ? 'Forma de formalização' : 'Termo aditivo vinculado'}>
            {aditivo ? (
              <span className="inline-flex flex-wrap items-center gap-1.5">
                {aditivo.identificacao}
                <SituacaoDoAditivo aditivo={aditivo} />
              </span>
            ) : apostilamento ? (
              <span className="inline-flex flex-wrap items-center gap-1.5">
                {apostilamento.identificacao}
                <StatusBadge status={apostilamento.situacao} />
              </span>
            ) : atual && aguardaFormalizacao(p) ? (
              <StatusBadge status="Aguardando formalização" />
            ) : p.situacao === 'Recusado' ? (
              'Não gerado (recusa)'
            ) : (
              '—'
            )}
          </Dado>
          {aditivo && (
            <>
              <Dado rotulo="Proposta aprovada (versão)">
                {`${p.modelo || 'Proposta'} · versão ${aditivo.versaoDaProposta ?? numeroDaVersao(p)}`}
              </Dado>
              <Dado rotulo="Reajuste de origem do aditivo">{nomeDaVersao(p)}</Dado>
              <Dado rotulo="Etapa atual do aditivo">{aditivo.situacaoFormalizacao}</Dado>
              <Dado rotulo="Criação do aditivo">
                {formatDateBR(aditivo.dataRegistro)} · {aditivo.responsavel || '—'}
              </Dado>
              <Dado rotulo="Responsável pelo aditivo">{textoDoResponsavel(aditivo)}</Dado>
            </>
          )}
          {/* D-130: o apostilamento não passa por Contratos Pendentes nem tem assinatura; os dados dele ficam no próprio bloco */}
          {!apostilamento && (
            <>
              <Dado rotulo="Encaminhamento para Pendentes">
                {encaminhamento
                  ? `${encaminhamento}${aditivo?.dataEncaminhamento ? ` em ${formatDateBR(aditivo.dataEncaminhamento)}` : ''}`
                  : '—'}
              </Dado>
              <Dado rotulo="Data de assinatura">{formatDateBR(atual ? p.dataAssinatura : undefined)}</Dado>
            </>
          )}
          <Dado rotulo="Data de aplicação">{formatDateBR(atual ? p.dataAplicacao : undefined)}</Dado>
          <Dado rotulo="Documentos relacionados">
            <div className="space-y-0.5 font-mono text-[11px]">
              {p.documentoGerado && <div>{p.documentoGerado}</div>}
              {/* D-106: documentos anexados ao termo aditivo (elaborados e assinado), os mesmos da aba Arquivos */}
              {aditivo &&
                documentosDoAditivo(contract, aditivo.id).map((f) => (
                  <div key={f.id}>
                    {f.nome}
                    <span className="font-sans text-muted-foreground">
                      {' '}
                      ({f.tipoDocumentoDoAditivo === 'Assinado' ? 'termo aditivo assinado' : `termo aditivo · ${f.versao}`})
                    </span>
                  </div>
                ))}
              {aditivo && documentosDoAditivo(contract, aditivo.id).length === 0 && (
                <div className="font-sans text-muted-foreground">Termo aditivo: documento ainda não anexado</div>
              )}
              {!p.documentoGerado && !aditivo && '—'}
            </div>
          </Dado>
          {(p.condicoesComerciais || p.justificativa) && (
            <Dado rotulo="Condições e justificativa">{[p.condicoesComerciais, p.justificativa].filter(Boolean).join(' · ')}</Dado>
          )}
        </dl>

        {p.dataInicioNegociacao && (
          <CaminhoDeEtapas
            rotulo={`Etapas de ${nomeDaVersao(p)}`}
            etapas={[
              ...ETAPAS_DO_REAJUSTE.map((etapa, i) => ({
                nome: etapa,
                estado: (i < idxEtapa ? 'feita' : i === idxEtapa ? 'atual' : 'falta') as 'feita' | 'atual' | 'falta',
              })),
              {
                nome: emNegociacao ? 'Aprovado ou Recusado' : p.situacao,
                estado: p.situacao === 'Aprovado' ? 'feita' : p.situacao === 'Recusado' ? 'parou' : 'falta',
              },
            ]}
          />
        )}

        {atual && aguardaFormalizacao(p) && (
          <p className="rounded-xl border border-atencao/30 bg-atencao-suave p-3 text-xs text-atencao-forte">
            Reajuste aprovado. Nenhum instrumento foi gerado: escolha se ele será formalizado por termo aditivo ou por
            apostilamento.
          </p>
        )}

        {apostilamento && <ApostilamentoDoReajuste contract={contract} processo={p} apostilamento={apostilamento} />}

        {aditivo && idxAditivo >= 0 && (
          <div className="space-y-1.5">
            <CaminhoDeEtapas
              rotulo={`Formalização de ${aditivo.identificacao}`}
              etapas={etapas.map((etapa, i) => ({
                nome: etapa,
                estado:
                  i < idxAditivo || (i === idxAditivo && etapa === 'Assinado')
                    ? 'feita'
                    : i > idxAditivo || (semResponsavel && etapa === 'Termo aditivo pendente')
                    ? 'falta'
                    : aditivo.situacaoFormalizacao === 'Cancelado'
                    ? 'parou'
                    : 'atual',
              }))}
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                {encaminhamento === 'Aguardando decisão'
                  ? 'Termo aditivo aguardando a decisão da Gestão de Contratos: encaminhar ou não para Contratos Pendentes. Depois, as etapas avançam na aba Continuidade e aditivos.'
                  : aditivo.situacaoFormalizacao === 'Assinado'
                  ? `Reajuste formalizado: termo aditivo assinado${aditivo.confirmadoPor ? ` (assinatura confirmada por ${aditivo.confirmadoPor})` : ''}; alterações aplicadas: ${aditivo.alteracoesAplicadas || 'não registradas'}`
                  : aditivo.situacaoFormalizacao === 'Cancelado'
                  ? `Termo aditivo cancelado${aditivo.cancelamento ? `: ${aditivo.cancelamento.justificativa}` : ''}. Os novos valores não foram aplicados.`
                  : semResponsavel
                  ? 'Consulta: o termo aditivo ainda não tem responsável. Depois de assumido, as etapas avançam na aba Continuidade e aditivos ou em Controle › Aditivos.'
                  : aditivo.situacaoFormalizacao === 'Pendente de assinatura'
                  ? 'Consulta: o documento assinado é anexado e a assinatura é confirmada na aba Continuidade e aditivos ou em Controle › Aditivos.'
                  : `Consulta: as etapas do termo aditivo avançam na aba Continuidade e aditivos ou em Controle › Aditivos, até a confirmação da assinatura${
                      emPendentes ? '. Ele também aparece em Contratos Pendentes' : ''
                    }.`}
              </p>
              {/* D-130: concluído o termo, encaminhar as informações aos departamentos ou consultar o que foi enviado */}
              {aditivo.situacaoFormalizacao === 'Assinado' && <AcoesDeAssinaturaDoAditivo contract={contract} aditivo={aditivo} />}
              {onAbrirContinuidade && encaminhamento !== 'Aguardando decisão' && !aditivoFinalizado(aditivo) && (
                <Botao variante="contorno" tamanho="pequeno" onClick={onAbrirContinuidade}>
                  Acompanhar em Continuidade e aditivos
                  <ArrowRight />
                </Botao>
              )}
            </div>
          </div>
        )}

        {atual && p.valoresAnteriores && (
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

        {historico.length > 0 && (
          <div className="text-xs border border-border rounded-xl">
            <button
              type="button"
              onClick={() => alternarNoConjunto(setHistoricoAberto, chave)}
              aria-expanded={historicoAberto.has(chave)}
              aria-controls={`historico-${chave}`}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 font-medium text-foreground hover:bg-muted/40 rounded-xl"
            >
              <span>Histórico de movimentações ({historico.length})</span>
              <ChevronDown
                className={`size-4 text-muted-foreground transition-transform ${historicoAberto.has(chave) ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            {historicoAberto.has(chave) && (
              <div id={`historico-${chave}`} className="px-3 pb-2 divide-y divide-border/60 border-t border-border">
                {historico.map((h) => {
                  // Movimentação de etapa: etapa anterior e nova etapa, como registradas
                  const etapa = /^Etapa: (.+) → (.+)$/.exec(h.acao);
                  return (
                    <div key={h.id} className="py-1.5 flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        {etapa ? (
                          <span className="font-medium text-foreground">
                            Etapa anterior: {etapa[1]} → nova etapa: {etapa[2]}
                          </span>
                        ) : (
                          <span className="font-medium text-foreground">{h.acao}</span>
                        )}
                        {h.detalhe && <span className="text-muted-foreground"> — {h.detalhe}</span>}
                      </div>
                      <span className="text-muted-foreground/70 tabular-nums">
                        {h.usuario} · {formatDateTimeBR(h.data)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </>
    );
  };

  // As janelas ficam fora do bloco animado da aba (senão o cabeçalho fixo do registro passa por cima delas)
  return (
    <>
    <div className="space-y-5">
      {/* Reajustes previstos na vigência: cada ocorrência com a sua situação; o início é por aqui ou pelo Controle */}
      <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Reajustes previstos na vigência</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Gerados automaticamente pelo cadastro do contrato: índice {contract.indiceReajuste || 'não definido'} ·
              periodicidade {contract.periodicidadeReajuste} · data-base {formatDateBR(contract.dataBaseReajuste)} ·
              vigência até {formatDateBR(contract.dataTermino)}. Ocorrências fora do cronograma: "Novo reajuste".
            </p>
          </div>
          <Botao
            variante="contorno"
            tamanho="pequeno"
            disabled={Boolean(motivoCadastro)}
            title={motivoCadastro || undefined}
            onClick={abrirCadastro}
          >
            <Plus />
            Novo reajuste
          </Botao>
        </div>
        {doContrato.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted-foreground">
            Nenhum reajuste previsto na vigência.
            {contract.periodicidadeReajuste === 'Sem reajuste' || contract.periodicidadeReajuste === 'Não definido'
              ? ' O contrato não tem periodicidade de reajuste definida.'
              : ' Os reajustes são gerados quando o contrato está Vigente, a partir da data-base e da periodicidade, antes do término da vigência.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="tabela w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                  <th className="py-2.5 px-4">Reajuste</th>
                  <th className="py-2.5 px-4">Data-base</th>
                  <th className="py-2.5 px-4">Data prevista</th>
                  <th className="py-2.5 px-4">Periodicidade · índice</th>
                  <th className="py-2.5 px-4">Situação</th>
                  <th className="py-2.5 px-4">Responsável</th>
                  <th className="py-2.5 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-xs">
                {doContrato.map((a) => {
                  const situacao = situacaoDoReajuste(a);
                  const data = a.proximoReajuste;
                  const naoIniciado = reajusteNaoIniciado(a);
                  return (
                    // O iniciado é destacado no bloco do processo, onde ele é conduzido
                    <tr key={a.id} data-registro={naoIniciado ? a.id : undefined} className="hover:bg-muted/40">
                      <td className="py-2.5 px-4 font-medium text-foreground whitespace-nowrap">
                        {a.identificacao || 'Reajuste'}
                        {a.origem === 'Manual' && <div className="text-[11px] font-normal text-muted-foreground">Cadastro manual</div>}
                      </td>
                      <td className="py-2.5 px-4 tabular-nums text-muted-foreground">{formatDateBR(a.dataBase)}</td>
                      <td className="py-2.5 px-4 tabular-nums text-foreground">
                        {formatDateBR(data)}
                        {naoIniciado && situacao !== 'Programado' && (
                          <div className="text-[11px] text-muted-foreground">{descreverPrazo(situacaoDaData(data), data)}</div>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-muted-foreground">
                        {a.periodicidade || contract.periodicidadeReajuste} · {a.indice || '—'}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusBadge status={situacao} />
                        {situacao === 'Reajuste em negociação' && a.etapa && (
                          <div className="mt-1 text-[11px] text-muted-foreground">Etapa: {a.etapa}</div>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-foreground">
                        {a.responsavel || '—'}
                        {a.dataInicioNegociacao && (
                          <div className="text-[11px] text-muted-foreground">Início em {formatDateBR(a.dataInicioNegociacao)}</div>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        {naoIniciado ? (
                          <Botao
                            variante="principal"
                            tamanho="pequeno"
                            disabled={Boolean(motivoBloqueio)}
                            title={motivoBloqueio || undefined}
                            onClick={() => setIniciando({ reajuste: a, modo: 'iniciar' })}
                          >
                            <Play />
                            Iniciar reajuste
                          </Botao>
                        ) : (
                          <Botao variante="contorno" tamanho="pequeno" onClick={() => acompanhar(a)}>
                            Acompanhar
                          </Botao>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {motivoBloqueio && doContrato.some(reajusteNaoIniciado) && (
              <div className="px-5 py-2.5 border-t border-border text-xs text-muted-foreground">{motivoBloqueio}</div>
            )}
          </div>
        )}
      </div>

      {/* Histórico centralizado dos processos. D-104: um bloco por reajuste, com as versões da proposta */}
      <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border">
          <h2 className="text-sm font-semibold text-foreground">Processos de reajuste</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Todos os reajustes realizados ou em andamento. Cada reajuste reúne as versões da sua proposta, com
            documentos, valores, datas e movimentações; a recusa encerra só a versão, e a aprovação encerra a negociação.
          </p>
        </div>
        {processos.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted-foreground">Nenhum processo de reajuste registrado.</div>
        ) : (
          <div className="divide-y divide-border">
            {processos.map((p) => {
              const versoes = versoesDoReajuste(p);
              const aberto = blocoAberto(p);
              const emNegociacao = p.situacao === 'Reajuste em negociação';
              const quantidade = quantidadeDeVersoes(p);
              return (
                <div key={p.id} id={`processo-${p.id}`} data-registro={p.id} className="scroll-mt-40">
                  <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {p.identificacao || `Reajuste ${p.indice}`}
                        </span>
                        <StatusBadge status={p.situacao} />
                        {emNegociacao && p.etapa && <Selo tom="marca">Etapa: {p.etapa}</Selo>}
                        {aguardaFormalizacao(p) && <StatusBadge status="Aguardando formalização" />}
                        {/* D-106: reajuste formalizado = termo aditivo assinado (a situação continua Aprovado). D-130: ou
                            apostilamento concluído */}
                        {(contract.aditivos.find((ad) => ad.id === p.aditivoId)?.situacaoFormalizacao === 'Assinado' ||
                          apostilamentoDoReajuste(p, contract)?.situacao === 'Concluído') && (
                          <Selo tom="bom">Formalizado</Selo>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Data prevista {formatDateBR(p.proximoReajuste)} · {quantidade}{' '}
                        {quantidade === 1 ? 'versão' : 'versões'} da proposta · versão atual: {numeroDaVersao(p)}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {podeGerarNovaVersao(p) && (
                        <Botao
                          variante="principal"
                          tamanho="pequeno"
                          disabled={Boolean(motivoBloqueio)}
                          title={motivoBloqueio || undefined}
                          onClick={() => setIniciando({ reajuste: p, modo: 'nova-versao' })}
                        >
                          <Plus />
                          Gerar nova versão da proposta
                        </Botao>
                      )}
                      <Botao
                        variante="contorno"
                        tamanho="pequeno"
                        onClick={() => alternarNoConjunto(setBlocosAlternados, p.id)}
                        aria-expanded={aberto}
                        aria-controls={`versoes-${p.id}`}
                      >
                        {aberto ? 'Recolher' : 'Acompanhar'}
                        <ChevronDown className={`transition-transform ${aberto ? 'rotate-180' : ''}`} aria-hidden="true" />
                      </Botao>
                    </div>
                  </div>
                  {podeGerarNovaVersao(p) && motivoBloqueio && (
                    <div className="px-5 -mt-1.5 pb-3 text-xs text-muted-foreground">{motivoBloqueio}</div>
                  )}
                  {aberto && (
                    <div id={`versoes-${p.id}`} className="px-5 pb-5 space-y-2.5">
                      {versoes.map(({ versao, atual, processo: v }) => {
                        const chave = `${p.id}-v${versao}`;
                        const detalhes = versaoAberta(chave, atual);
                        const { anteriores, propostos } = valoresDaVersao(v);
                        return (
                          <div key={chave} className="border border-border rounded-2xl">
                            <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                                <span className="font-semibold text-foreground">Versão {versao}</span>
                                {atual && quantidade > 1 && <Selo tom="neutro">Atual</Selo>}
                                {v.modelo && <Selo tom="neutro">{v.modelo}</Selo>}
                                <StatusBadge status={v.situacao} />
                                {v.situacao === 'Reajuste em negociação' && v.etapa && (
                                  <span className="text-muted-foreground">Etapa: {v.etapa}</span>
                                )}
                                <span className="text-muted-foreground">
                                  {v.indice || '—'}
                                  {v.percentualAplicado !== undefined ? ` · ${v.percentualAplicado.toLocaleString('pt-BR')}%` : ''}
                                </span>
                                <span className="font-mono text-muted-foreground">
                                  {anteriores} → <span className="font-semibold text-foreground">{propostos}</span>
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => alternarNoConjunto(setVersoesAlternadas, chave)}
                                aria-expanded={detalhes}
                                aria-controls={`versao-${chave}`}
                                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                              >
                                {detalhes ? 'Ocultar detalhes' : 'Ver detalhes'}
                                <ChevronDown
                                  className={`size-4 transition-transform ${detalhes ? 'rotate-180' : ''}`}
                                  aria-hidden="true"
                                />
                              </button>
                            </div>
                            {detalhes && (
                              <div id={`versao-${chave}`} className="px-4 pb-4 pt-3 border-t border-border space-y-4">
                                {detalhesDaVersao(v, chave, atual)}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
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
        modo={iniciando?.modo}
      />

      {formalizando && (
        <FormalizacaoDoReajusteModal contract={contract} processo={formalizando} onClose={() => setFormalizando(null)} />
      )}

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
              identificacao: nomeDaVersao(documentoAberto),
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

      {/* D-103: cadastro manual de reajuste, vinculado a este contrato */}
      <Modal
        open={Boolean(cadastro)}
        onClose={() => setCadastro(null)}
        title="Novo reajuste"
        subtitle={`${getContractDisplayCode(contract)} · ${contract.titulo}`}
        size="md"
        footer={
          <>
            <Botao variante="contorno" onClick={() => setCadastro(null)}>
              Cancelar
            </Botao>
            <Botao variante="principal" onClick={salvarCadastro}>
              <Check />
              Salvar reajuste
            </Botao>
          </>
        }
      >
        {cadastro && (
          <div className="space-y-3 text-xs">
            <p className="text-muted-foreground">
              O reajuste entra na tabela de reajustes previstos e no Controle, com a situação pela data prevista
              (Programado, Próximo do vencimento ou Vencido), e segue as mesmas etapas dos gerados pelo cronograma.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <span className="font-medium text-foreground">Identificação do reajuste</span>
                <div className="mt-1 px-2.5 py-1.5 border border-border rounded-xl bg-muted/40 text-foreground">
                  {cadastro.proximoReajuste
                    ? identificacaoPrevistaDoManual(adjustments, contract.id, cadastro.proximoReajuste)
                    : 'Definida pela data prevista'}
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Automática e sequencial pela data prevista; os reajustes não iniciados seguintes são renumerados.
                </p>
              </div>
              <label className="block">
                <span className="font-medium text-foreground">Data-base</span>
                <input type="date" value={cadastro.dataBase} onChange={(e) => alterarCadastro('dataBase', e.target.value)} className={CAMPO} />
              </label>
              <label className="block">
                <span className="font-medium text-foreground">Data prevista do reajuste</span>
                <input
                  type="date"
                  value={cadastro.proximoReajuste}
                  onChange={(e) => alterarCadastro('proximoReajuste', e.target.value)}
                  className={CAMPO}
                />
              </label>
              <label className="block">
                <span className="font-medium text-foreground">Periodicidade</span>
                <select value={cadastro.periodicidade} onChange={(e) => alterarCadastro('periodicidade', e.target.value)} className={CAMPO}>
                  <option value="">Selecione</option>
                  {PERIODICIDADES_DO_REAJUSTE.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="font-medium text-foreground">Índice de reajuste</span>
                <select value={cadastro.indice} onChange={(e) => alterarCadastro('indice', e.target.value)} className={CAMPO}>
                  <option value="">Selecione</option>
                  {INDICES_DO_REAJUSTE.map((i) => (
                    <option key={i} value={i}>
                      {i}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block col-span-2">
                <span className="font-medium text-foreground">Responsável</span>
                <select value={cadastro.responsavel} onChange={(e) => alterarCadastro('responsavel', e.target.value)} className={CAMPO}>
                  <option value="">Selecione</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.nome}>
                      {u.nome}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block col-span-2">
                <span className="font-medium text-foreground">Observações (opcional)</span>
                <textarea
                  value={cadastro.observacao}
                  onChange={(e) => alterarCadastro('observacao', e.target.value)}
                  rows={3}
                  className={CAMPO}
                />
              </label>
            </div>
            {erroCadastro && (
              <div className="p-3 bg-urgente-suave border border-urgente/30 rounded-xl text-urgente-forte" role="alert">
                {erroCadastro}
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(decisao)}
        onClose={() => setDecisao(null)}
        title={decisao?.tipo === 'Aprovado' ? `Registrar aprovação do ${parte}` : `Registrar recusa do ${parte}`}
        subtitle={`${getContractDisplayCode(contract)} · ${decisao ? nomeDaVersao(decisao.processo) : ''}`}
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
              ? 'Aceite formal: o reajuste passa a Aprovado. Nenhum instrumento é gerado agora: em seguida, você escolhe se a formalização será por termo aditivo ou por apostilamento. O contrato continua em "Reajuste em negociação" e os valores só mudam com a formalização.'
              : 'A versão atual da proposta passa a Recusado e a recusa fica no histórico. O documento e os valores propostos são preservados; o contrato não é alterado e não há termo aditivo. A recusa encerra só esta versão: em seguida é possível gerar uma nova versão da proposta no mesmo reajuste.'}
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
              ? 'O termo aditivo passa a aparecer em Contratos Pendentes, vinculado a este contrato, e precisa ser assumido antes da análise. As etapas avançam na aba Continuidade e aditivos ou em Controle › Aditivos, até a confirmação da assinatura.'
              : 'O termo aditivo não aparece em Contratos Pendentes e pode ser encaminhado depois. Ele, os documentos e o histórico ficam neste contrato e em Controle › Aditivos; também precisa ser assumido antes da análise. As etapas avançam na aba Continuidade e aditivos ou em Controle › Aditivos, até a confirmação da assinatura. Não equivale a aprovação, assinatura ou conclusão.'}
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
    </>
  );
};
