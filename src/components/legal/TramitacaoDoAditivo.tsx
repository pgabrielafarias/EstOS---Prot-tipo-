import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Ban, Check, FilePlus2, Pencil, Play, Plus, Send, Snowflake, UserCheck } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import {
  CategoriaDaPendenciaDoAditivo,
  Contract,
  ContractAddendum,
  DadosDaPendenciaDoAditivo,
  PendenciaDoAditivo,
  TipoDoDocumentoDoAditivo,
} from '../../types/estos';
import { formatDateBR, formatDateTimeBR } from '../../utils/formatters';
import { documentoAssinadoDoAditivo } from '../../utils/formalizacaoDoAditivo';
import { contratoDeSuprimentos, departamentoGestor } from '../../utils/validacaoDeMinuta';
import { chave } from '../../utils/minhasAtividades';
import {
  aditivoAguardaAssuncao,
  aditivoFinalizado,
  aditivoSemResponsavel,
  documentosDoAditivo,
  encaminhamentoDoAditivo,
  ETAPAS_DO_ADITIVO_EM_PENDENTES,
  etapaNoFluxoDoAditivo,
  etapasDoAditivo,
  pendenciasAbertasDoAditivo,
  podeEncaminharDepois,
  proximaEtapaDoAditivo,
} from '../../utils/situacoesDoContrato';
import { Modal } from '../ui/Modal';
import { Botao } from '../ui/Botao';
import { CaminhoDeEtapas } from '../ui/CaminhoDeEtapas';
import { Selo } from '../ui/Selo';
import { ExecucaoDaAtividade, OpcoesDeResponsavel, ResponsavelDaAtividade } from '../atividades/AtribuicaoDaAtividade';
import { AcoesDeAssinaturaDoAditivo } from './AcoesDeAssinaturaDoAditivo';
import { AnexoDoAditivoModal } from './AnexoDoAditivoModal';
import { DocumentosDoAditivo } from './DocumentosDoAditivo';

// D-106: condução do termo aditivo (tramitação jurídica): Em análise (pendências do termo), Em elaboração (documento
// anexado) e Em análise do cliente (devolução ou avanço). D-115: em Pendente de assinatura, anexar o assinado e confirmar
// a assinatura também são feitos aqui. D-112: o mesmo componente no registro do contrato e em Controle › Aditivos, com
// encaminhamento, assunção, interrupções, cancelamento, linha de etapas e histórico.

const CATEGORIAS: CategoriaDaPendenciaDoAditivo[] = [
  'Informações comerciais incompletas',
  'Divergência de valores',
  'Documentação ausente',
  'Esclarecimento jurídico',
  'Informações contratuais inconsistentes',
  'Outros',
];
const CAMPO = 'mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl bg-card';
const MENSAGEM_PENDENCIAS =
  'Existem pendências em aberto vinculadas a este termo aditivo. Resolva as pendências antes de avançar ou registre uma justificativa para continuar a tramitação.';

// Ações que pedem justificativa obrigatória
type AcaoJustificada = 'devolver' | 'congelar' | 'cancelar';
const TEXTOS_DA_ACAO: Record<AcaoJustificada, { titulo: string; explicacao: string; rotulo: string }> = {
  devolver: {
    titulo: 'Retornar para Em elaboração',
    explicacao:
      'Use quando o cliente pedir alterações ou correções. O documento enviado fica preservado e uma nova versão pode ser anexada em Em elaboração.',
    rotulo: 'Justificativa ou observação da devolução (obrigatória)',
  },
  congelar: {
    titulo: 'Congelar termo aditivo',
    explicacao:
      'O termo fica parado na etapa em que está, sem avanço nem tratamento de pendências, até ser retomado. O contrato original não é congelado.',
    rotulo: 'Justificativa do congelamento (obrigatória)',
  },
  cancelar: {
    titulo: 'Cancelar termo aditivo',
    explicacao:
      'O cancelamento é definitivo: o termo não pode ser retomado. Ele, os documentos e o histórico continuam disponíveis para consulta, e o contrato original não é alterado pelo termo.',
    rotulo: 'Justificativa do cancelamento (obrigatória)',
  },
};

const Erro: React.FC<{ texto: string }> = ({ texto }) =>
  texto ? (
    <div className="p-3 bg-urgente-suave border border-urgente/30 rounded-xl text-urgente-forte" role="alert">
      {texto}
    </div>
  ) : null;

export const TramitacaoDoAditivo: React.FC<{
  contract: Contract;
  aditivo: ContractAddendum;
  onIrParaReajustes: () => void;
}> = ({ contract, aditivo, onIrParaReajustes }) => {
  const {
    advanceAddendum,
    registrarPendenciaDoAditivo,
    atualizarPendenciaDoAditivo,
    resolverPendenciaDoAditivo,
    retornarAditivoParaElaboracao,
    podeOperarContratos,
    assumirAditivo,
    congelarAditivo,
    retomarAditivo,
    cancelarAditivo,
    decidirEncaminhamentoDoAditivo,
  } = useEstOS();
  const etapa = aditivo.situacaoFormalizacao;
  const proxima = proximaEtapaDoAditivo(aditivo);
  const encaminhamento = encaminhamentoDoAditivo(aditivo);
  const pendencias = aditivo.pendencias || [];
  const abertas = pendenciasAbertasDoAditivo(aditivo);
  const elaborados = documentosDoAditivo(contract, aditivo.id, 'Elaborado');
  const daAnaliseDoCliente = documentosDoAditivo(contract, aditivo.id, 'Análise do cliente');
  const justificativas = aditivo.justificativas || [];
  // D-112: sem responsável, só assumir, encaminhar ou cancelar; congelado, só retomar ou cancelar
  const semResponsavel = aditivoSemResponsavel(aditivo);
  const conduz = podeOperarContratos && !semResponsavel;
  const emTratativa = ETAPAS_DO_ADITIVO_EM_PENDENTES.includes(etapa) || etapa === 'Informações pendentes';
  const podeRegistrarPendencia = conduz && emTratativa;
  const congelamento = etapa === 'Congelado' ? aditivo.congelamentos?.[0] : undefined;
  const interrompidoNaAnalise = etapa === 'Informações pendentes' && aditivo.etapaAntesDaPendencia === 'Em análise';
  const etapas = etapasDoAditivo(aditivo);
  const idx = etapas.indexOf(etapaNoFluxoDoAditivo(aditivo));

  // Pendência: cadastro e edição na mesma janela
  const [pendencia, setPendencia] = useState<{ id?: string; dados: DadosDaPendenciaDoAditivo } | null>(null);
  const [erroPendencia, setErroPendencia] = useState('');
  const [resolvendo, setResolvendo] = useState<PendenciaDoAditivo | null>(null);
  const [observacaoResolucao, setObservacaoResolucao] = useState('');
  // Avanço com pendências abertas: aviso → justificativa obrigatória
  const [bloqueio, setBloqueio] = useState<'aviso' | 'justificativa' | null>(null);
  const [justificativa, setJustificativa] = useState('');
  const [erroJustificativa, setErroJustificativa] = useState('');
  const [acao, setAcao] = useState<AcaoJustificada | null>(null);
  const [encaminhando, setEncaminhando] = useState(false);
  const [notaDoEncaminhamento, setNotaDoEncaminhamento] = useState('');
  const [anexando, setAnexando] = useState<TipoDoDocumentoDoAditivo | null>(null);

  const abrirPendencia = (p?: PendenciaDoAditivo) => {
    setPendencia({
      id: p?.id,
      dados: {
        descricao: p?.descricao || '',
        categoria: p?.categoria || ('' as CategoriaDaPendenciaDoAditivo),
        responsavel: p?.responsavel || '',
        observacoes: p?.observacoes || '',
      },
    });
    setErroPendencia('');
  };
  const alterarPendencia = (campo: keyof DadosDaPendenciaDoAditivo, valor: string) => {
    setPendencia((atual) => (atual ? { ...atual, dados: { ...atual.dados, [campo]: valor } } : atual));
    setErroPendencia('');
  };
  const salvarPendencia = () => {
    if (!pendencia) return;
    const erro = pendencia.id
      ? atualizarPendenciaDoAditivo(contract.id, aditivo.id, pendencia.id, pendencia.dados)
      : registrarPendenciaDoAditivo(contract.id, aditivo.id, pendencia.dados);
    if (erro) {
      setErroPendencia(erro);
      return;
    }
    setPendencia(null);
  };
  const confirmarResolucao = () => {
    if (!resolvendo) return;
    resolverPendenciaDoAditivo(contract.id, aditivo.id, resolvendo.id, observacaoResolucao);
    setResolvendo(null);
    setObservacaoResolucao('');
  };

  const avancar = () => {
    if (!proxima) return;
    if (etapa === 'Em análise' && abertas.length > 0) {
      setBloqueio('aviso');
      setJustificativa('');
      setErroJustificativa('');
      return;
    }
    advanceAddendum(contract.id, aditivo.id, proxima);
  };
  const avancarComJustificativa = () => {
    if (!justificativa.trim()) {
      setErroJustificativa('Informe a justificativa para continuar com pendências abertas.');
      return;
    }
    advanceAddendum(contract.id, aditivo.id, 'Em elaboração', justificativa);
    setBloqueio(null);
  };
  const abrirAcao = (tipo: AcaoJustificada) => {
    setAcao(tipo);
    setJustificativa('');
    setErroJustificativa('');
  };
  const confirmarAcao = () => {
    if (!acao) return;
    const executar = { devolver: retornarAditivoParaElaboracao, congelar: congelarAditivo, cancelar: cancelarAditivo }[acao];
    const erro = executar(contract.id, aditivo.id, justificativa);
    if (erro) {
      setErroJustificativa(erro);
      return;
    }
    setAcao(null);
  };
  const confirmarEncaminhamento = () => {
    decidirEncaminhamentoDoAditivo(contract.id, aditivo.id, 'Encaminhado', notaDoEncaminhamento);
    setEncaminhando(false);
    setNotaDoEncaminhamento('');
  };

  // Situação da tramitação, em uma linha, e as ações da etapa
  const aguardaDecisao = encaminhamento === 'Aguardando decisão';
  const situacaoDaTramitacao =
    aguardaDecisao && semResponsavel
      ? 'Aguardando a decisão de encaminhamento, na aba Reajustes do contrato.'
      : semResponsavel
      ? 'Sem responsável: assuma a responsabilidade para liberar a análise e as próximas etapas.'
      : etapa === 'Cancelado'
      ? `Cancelado${aditivo.cancelamento ? ` em ${formatDateTimeBR(aditivo.cancelamento.data)} por ${aditivo.cancelamento.usuario} · ${aditivo.cancelamento.justificativa}` : ''}.`
      : etapa === 'Congelado'
      ? `Congelado${congelamento ? ` em ${formatDateTimeBR(congelamento.inicio)} por ${congelamento.iniciadoPor} (estava em ${congelamento.etapaAnterior}) · ${congelamento.justificativa}` : ''}`
      : etapa === 'Informações pendentes'
      ? `Fluxo interrompido: resolvidas as pendências, o termo volta para ${aditivo.etapaAntesDaPendencia ?? 'Em análise'}.`
      : etapa === 'Termo aditivo pendente'
      ? 'Responsabilidade assumida: a análise já pode ser iniciada.'
      : etapa === 'Pendente de assinatura'
      ? documentoAssinadoDoAditivo(contract, aditivo.id)
        ? 'Documento assinado anexado: falta confirmar a assinatura para o termo passar a Assinado e atualizar o contrato.'
        : 'Anexe o documento assinado para liberar a confirmação da assinatura.'
      : etapa === 'Assinado'
      ? `Assinatura confirmada${aditivo.confirmadoPor ? ` por ${aditivo.confirmadoPor}` : ''}${
          aditivo.dataConfirmacao ? ` em ${formatDateTimeBR(aditivo.dataConfirmacao)}` : ''
        }${
          aditivo.dataAssinatura ? ` · assinado em ${formatDateBR(aditivo.dataAssinatura.slice(0, 10))}` : ''
        }.`
      : etapa === 'Em elaboração' && elaborados.length === 0
      ? 'Anexe o documento elaborado do termo aditivo para avançar para Em análise do cliente.'
      : '';

  return (
    <div className="space-y-3">
      {idx >= 0 && (
        <CaminhoDeEtapas
          rotulo={`Tramitação de ${aditivo.identificacao}`}
          etapas={etapas.map((nome, i) => ({
            nome,
            estado:
              i < idx || etapa === 'Assinado'
                ? 'feita'
                : i > idx || (semResponsavel && etapa === 'Termo aditivo pendente')
                ? 'falta'
                : etapa === 'Cancelado'
                ? 'parou'
                : 'atual',
          }))}
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-muted-foreground space-y-0.5">
          {aditivo.assumidoPor && (
            <div>
              Responsável pelo termo aditivo: <strong className="font-medium text-foreground">{aditivo.assumidoPor}</strong>
              {aditivo.dataAssuncao ? ` · assumido em ${formatDateTimeBR(aditivo.dataAssuncao)}` : ''}
            </div>
          )}
          {situacaoDaTramitacao && <div>{situacaoDaTramitacao}</div>}
        </div>
        <div className="flex flex-wrap gap-2">
          {podeOperarContratos && !aditivoFinalizado(aditivo) && (
            <Botao variante="excluir" tamanho="pequeno" onClick={() => abrirAcao('cancelar')}>
              <Ban />
              Cancelar termo
            </Botao>
          )}
          {podeRegistrarPendencia && (
            <Botao variante="contorno" tamanho="pequeno" onClick={() => abrirAcao('congelar')}>
              <Snowflake />
              Congelar
            </Botao>
          )}
          {podeOperarContratos && podeEncaminharDepois(aditivo) && !contratoDeSuprimentos(contract) && (
            <Botao variante="contorno" tamanho="pequeno" onClick={() => setEncaminhando(true)}>
              <Send />
              Encaminhar para Contratos Pendentes
            </Botao>
          )}
          {podeOperarContratos && aditivoAguardaAssuncao(aditivo) && (
            <Botao variante="principal" tamanho="pequeno" onClick={() => assumirAditivo(contract.id, aditivo.id)}>
              <UserCheck />
              Assumir responsabilidade
            </Botao>
          )}
          {conduz && etapa === 'Congelado' && (
            <Botao variante="principal" tamanho="pequeno" onClick={() => retomarAditivo(contract.id, aditivo.id)}>
              <Play />
              Retomar
            </Botao>
          )}
          {podeOperarContratos && semResponsavel && aguardaDecisao && (
            <Botao variante="contorno" tamanho="pequeno" onClick={onIrParaReajustes}>
              Decidir o encaminhamento na aba Reajustes
              <ArrowRight />
            </Botao>
          )}
          {conduz && etapa === 'Termo aditivo pendente' && (
            <Botao variante="principal" tamanho="pequeno" onClick={avancar}>
              Iniciar análise
              <ArrowRight />
            </Botao>
          )}
          {conduz && interrompidoNaAnalise && (
            <Botao
              variante="contorno"
              tamanho="pequeno"
              onClick={() => {
                setBloqueio('aviso');
                setJustificativa('');
                setErroJustificativa('');
              }}
            >
              Avançar com justificativa
              <ArrowRight />
            </Botao>
          )}
          {podeRegistrarPendencia && (
            <Botao variante="contorno" tamanho="pequeno" onClick={() => abrirPendencia()}>
              <Plus />
              Registrar pendência
            </Botao>
          )}
          {conduz && etapa === 'Em elaboração' && (
            <Botao variante={elaborados.length > 0 ? 'contorno' : 'principal'} tamanho="pequeno" onClick={() => setAnexando('Elaborado')}>
              <FilePlus2 />
              {elaborados.length > 0 ? 'Anexar nova versão' : 'Anexar documento'}
            </Botao>
          )}
          {conduz && etapa === 'Em análise do cliente' && (
            <Botao variante="contorno" tamanho="pequeno" onClick={() => setAnexando('Análise do cliente')}>
              <FilePlus2 />
              {daAnaliseDoCliente.length > 0 ? 'Anexar nova versão' : 'Anexar documento'}
            </Botao>
          )}
          {conduz && etapa === 'Em análise do cliente' && (
            <Botao variante="contorno" tamanho="pequeno" onClick={() => abrirAcao('devolver')}>
              <ArrowLeft />
              Retornar para Em elaboração
            </Botao>
          )}
          <AcoesDeAssinaturaDoAditivo contract={contract} aditivo={aditivo} />
          {conduz && proxima && ETAPAS_DO_ADITIVO_EM_PENDENTES.includes(etapa) && (
            <Botao
              variante="principal"
              tamanho="pequeno"
              onClick={avancar}
              disabled={etapa === 'Em elaboração' && elaborados.length === 0}
              title={
                etapa === 'Em elaboração' && elaborados.length === 0
                  ? 'Anexe o documento elaborado do termo aditivo antes de avançar.'
                  : undefined
              }
            >
              Avançar para {proxima}
              <ArrowRight />
            </Botao>
          )}
        </div>
      </div>

      {(pendencias.length > 0 || podeRegistrarPendencia) && (
        <div className="border border-border rounded-xl overflow-hidden">
          <div className="px-3 py-2 bg-muted/40 text-xs font-medium text-foreground">
            Pendências do termo aditivo{' '}
            <span className="text-muted-foreground font-normal">
              · {abertas.length} aberta(s) de {pendencias.length} · não são as pendências do contrato original
            </span>
          </div>
          {pendencias.length === 0 ? (
            <div className="px-3 py-2.5 text-xs text-muted-foreground">Nenhuma pendência registrada.</div>
          ) : (
            <div className="divide-y divide-border/60 text-xs">
              {pendencias.map((p) => (
                <div key={p.id} className="px-3 py-2.5 flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-medium text-foreground">{p.descricao}</span>
                      <Selo tom={p.situacao === 'Aberta' ? 'atencao' : 'bom'}>{p.situacao}</Selo>
                    </div>
                    <div className="text-muted-foreground">
                      {p.categoria} · Registrada em {formatDateTimeBR(p.dataRegistro)} por {p.registradoPor}
                      {p.dataResolucao
                        ? ` · Resolvida em ${formatDateTimeBR(p.dataResolucao)}${p.resolvidoPor ? ` por ${p.resolvidoPor}` : ''}`
                        : ''}
                    </div>
                    {p.observacoes && <div className="text-muted-foreground">Observações: {p.observacoes}</div>}
                    <ResponsavelDaAtividade chave={chave('pendencias', p.id)} nome={p.responsavel} />
                  </div>
                  {p.situacao === 'Aberta' && conduz && !aditivoFinalizado(aditivo) && etapa !== 'Congelado' && (
                    <div className="flex gap-2">
                      <Botao variante="contorno" tamanho="pequeno" onClick={() => abrirPendencia(p)}>
                        <Pencil />
                        Editar
                      </Botao>
                      <ExecucaoDaAtividade chave={chave('pendencias', p.id)}>
                        <Botao
                          variante="contorno"
                          tamanho="pequeno"
                          onClick={() => {
                            setResolvendo(p);
                            setObservacaoResolucao('');
                          }}
                        >
                          <Check />
                          Resolver
                        </Botao>
                      </ExecucaoDaAtividade>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <DocumentosDoAditivo contract={contract} aditivo={aditivo} />

      {justificativas.length > 0 && (
        <div className="text-xs">
          <div className="font-medium text-foreground mb-1">Justificativas registradas</div>
          <div className="divide-y divide-border/60">
            {justificativas.map((j) => (
              <div key={j.id} className="py-1.5 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <span className="font-medium text-foreground">{j.tipo}</span>
                  {j.pendenciasAbertas ? <span className="text-muted-foreground"> ({j.pendenciasAbertas} aberta(s))</span> : null}
                  <span className="text-muted-foreground"> — {j.texto}</span>
                </div>
                <span className="text-muted-foreground/70 tabular-nums">
                  {j.usuario} · {formatDateTimeBR(j.data)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {etapa === 'Assinado' && (
        <div className="p-3 bg-bom-suave/60 border border-bom/25 rounded-lg text-xs text-bom-forte">
          Assinado{aditivo.dataAssinatura ? ` em ${formatDateTimeBR(aditivo.dataAssinatura)}` : ''}. Alterações aplicadas ao
          contrato: {aditivo.alteracoesAplicadas || 'não registradas'}
        </div>
      )}

      {(aditivo.historico || []).length > 0 && (
        <div className="text-xs">
          <div className="font-medium text-foreground mb-1">Histórico do termo aditivo</div>
          <div className="divide-y divide-border/60">
            {(aditivo.historico || []).map((h) => (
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
        </div>
      )}

      <Modal
        open={encaminhando}
        onClose={() => setEncaminhando(false)}
        title="Encaminhar para Contratos Pendentes"
        subtitle={aditivo.identificacao}
        size="md"
        footer={
          <>
            <Botao variante="contorno" onClick={() => setEncaminhando(false)}>
              Cancelar
            </Botao>
            <Botao variante="principal" onClick={confirmarEncaminhamento}>
              <Send />
              Encaminhar
            </Botao>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <p className="text-muted-foreground">
            O mesmo termo aditivo passa a aparecer também em Contratos Pendentes. Situação, responsável e histórico não mudam;
            sem responsável, ele continua aguardando assunção.
          </p>
          <label className="block">
            <span className="font-medium text-foreground">Observação (opcional)</span>
            <textarea
              value={notaDoEncaminhamento}
              onChange={(e) => setNotaDoEncaminhamento(e.target.value)}
              rows={3}
              className={CAMPO}
            />
          </label>
        </div>
      </Modal>

      <Modal
        open={Boolean(pendencia)}
        onClose={() => setPendencia(null)}
        title={pendencia?.id ? 'Editar pendência do termo aditivo' : 'Registrar pendência do termo aditivo'}
        subtitle={aditivo.identificacao}
        size="md"
        footer={
          <>
            <Botao variante="contorno" onClick={() => setPendencia(null)}>
              Cancelar
            </Botao>
            <Botao variante="principal" onClick={salvarPendencia}>
              <Check />
              Salvar
            </Botao>
          </>
        }
      >
        {pendencia && (
          <div className="space-y-3 text-xs">
            <label className="block">
              <span className="font-medium text-foreground">Descrição</span>
              <textarea
                value={pendencia.dados.descricao}
                onChange={(e) => alterarPendencia('descricao', e.target.value)}
                rows={2}
                className={CAMPO}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="font-medium text-foreground">Categoria</span>
                <select
                  value={pendencia.dados.categoria}
                  onChange={(e) => alterarPendencia('categoria', e.target.value)}
                  className={CAMPO}
                >
                  <option value="">Selecione</option>
                  {CATEGORIAS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              {/* D-134: depois do registro, o responsável muda pela gestão central, na própria pendência */}
              {!pendencia.id && (
                <label className="block">
                  <span className="font-medium text-foreground">Responsável (opcional)</span>
                  <select
                    value={pendencia.dados.responsavel || ''}
                    onChange={(e) => alterarPendencia('responsavel', e.target.value)}
                    className={CAMPO}
                  >
                    <OpcoesDeResponsavel departamento={departamentoGestor(contract)} />
                  </select>
                </label>
              )}
            </div>
            <label className="block">
              <span className="font-medium text-foreground">Observações</span>
              <textarea
                value={pendencia.dados.observacoes || ''}
                onChange={(e) => alterarPendencia('observacoes', e.target.value)}
                rows={2}
                className={CAMPO}
              />
            </label>
            <Erro texto={erroPendencia} />
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(resolvendo)}
        onClose={() => setResolvendo(null)}
        title="Registrar resolução da pendência"
        subtitle={`${aditivo.identificacao} · ${resolvendo?.descricao || ''}`}
        size="md"
        footer={
          <>
            <Botao variante="contorno" onClick={() => setResolvendo(null)}>
              Cancelar
            </Botao>
            <Botao variante="principal" onClick={confirmarResolucao}>
              <Check />
              Marcar como resolvida
            </Botao>
          </>
        }
      >
        <label className="block text-xs">
          <span className="font-medium text-foreground">Observação da resolução (opcional)</span>
          <textarea
            value={observacaoResolucao}
            onChange={(e) => setObservacaoResolucao(e.target.value)}
            rows={3}
            className={CAMPO}
          />
        </label>
      </Modal>

      <Modal
        open={Boolean(bloqueio)}
        onClose={() => setBloqueio(null)}
        title="Pendências em aberto"
        subtitle={`${aditivo.identificacao} · ${abertas.length} pendência(s) aberta(s)`}
        size="md"
        footer={
          bloqueio === 'aviso' ? (
            <>
              <Botao variante="contorno" onClick={() => setBloqueio(null)}>
                <ArrowLeft />
                Retornar para tratar as pendências
              </Botao>
              <Botao variante="laranja" onClick={() => setBloqueio('justificativa')}>
                Continuar com justificativa
              </Botao>
            </>
          ) : (
            <>
              <Botao variante="contorno" onClick={() => setBloqueio(null)}>
                Cancelar
              </Botao>
              <Botao variante="principal" onClick={avancarComJustificativa}>
                Avançar para Em elaboração
                <ArrowRight />
              </Botao>
            </>
          )
        }
      >
        <div className="space-y-3 text-xs">
          <p className="p-3 bg-atencao-suave border border-atencao/30 rounded-xl text-atencao-forte">{MENSAGEM_PENDENCIAS}</p>
          <ul className="list-disc pl-5 text-muted-foreground">
            {abertas.map((p) => (
              <li key={p.id}>
                {p.descricao} <span className="text-muted-foreground/70">({p.categoria})</span>
              </li>
            ))}
          </ul>
          {bloqueio === 'justificativa' && (
            <>
              <label className="block">
                <span className="font-medium text-foreground">Justificativa (obrigatória)</span>
                <textarea
                  value={justificativa}
                  onChange={(e) => {
                    setJustificativa(e.target.value);
                    setErroJustificativa('');
                  }}
                  rows={3}
                  className={CAMPO}
                />
              </label>
              <p className="text-muted-foreground">
                A autorização fica registrada com o seu usuário, a data e a hora. As pendências continuam abertas para
                acompanhamento.
              </p>
              <Erro texto={erroJustificativa} />
            </>
          )}
        </div>
      </Modal>

      <Modal
        open={Boolean(acao)}
        onClose={() => setAcao(null)}
        title={acao ? TEXTOS_DA_ACAO[acao].titulo : ''}
        subtitle={aditivo.identificacao}
        size="md"
        footer={
          <>
            <Botao variante="contorno" onClick={() => setAcao(null)}>
              Voltar
            </Botao>
            <Botao variante={acao === 'cancelar' ? 'excluir' : 'principal'} onClick={confirmarAcao}>
              {acao ? TEXTOS_DA_ACAO[acao].titulo : ''}
            </Botao>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <p className="text-muted-foreground">{acao ? TEXTOS_DA_ACAO[acao].explicacao : ''}</p>
          <label className="block">
            <span className="font-medium text-foreground">{acao ? TEXTOS_DA_ACAO[acao].rotulo : ''}</span>
            <textarea
              value={justificativa}
              onChange={(e) => {
                setJustificativa(e.target.value);
                setErroJustificativa('');
              }}
              rows={3}
              className={CAMPO}
            />
          </label>
          <Erro texto={erroJustificativa} />
        </div>
      </Modal>

      <AnexoDoAditivoModal
        contract={contract}
        aditivo={anexando ? aditivo : null}
        tipo={anexando ?? 'Elaborado'}
        onClose={() => setAnexando(null)}
      />
    </div>
  );
};
