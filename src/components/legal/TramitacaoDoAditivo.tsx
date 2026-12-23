import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, FilePlus2, Pencil, Plus } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import {
  CategoriaDaPendenciaDoAditivo,
  Contract,
  ContractAddendum,
  DadosDaPendenciaDoAditivo,
  PendenciaDoAditivo,
} from '../../types/estos';
import { formatDateBR, formatDateTimeBR } from '../../utils/formatters';
import {
  aditivoAguardaAssuncao,
  documentosDoAditivo,
  encaminhamentoDoAditivo,
  pendenciasAbertasDoAditivo,
  proximaEtapaDoAditivo,
} from '../../utils/situacoesDoContrato';
import { Modal } from '../ui/Modal';
import { Botao } from '../ui/Botao';
import { Selo } from '../ui/Selo';
import { AnexoDoAditivoModal } from './AnexoDoAditivoModal';

// D-106: condução do termo aditivo na aba Continuidade e aditivos (tramitação jurídica): Em análise (pendências do
// termo), Em elaboração (documento anexado) e Em análise do cliente (devolução ou avanço). Em Pendente de assinatura
// o termo passa à Gestão de Contratos e aqui fica só a consulta.

const CATEGORIAS: CategoriaDaPendenciaDoAditivo[] = [
  'Informações comerciais incompletas',
  'Divergência de valores',
  'Documentação ausente',
  'Esclarecimento jurídico',
  'Informações contratuais inconsistentes',
  'Outros',
];
const ETAPAS_COM_PENDENCIAS = ['Em análise', 'Em elaboração', 'Em análise do cliente'];
const CAMPO = 'mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl bg-card';
const MENSAGEM_PENDENCIAS =
  'Existem pendências em aberto vinculadas a este termo aditivo. Resolva as pendências antes de avançar ou registre uma justificativa para continuar a tramitação.';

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
    users,
    advanceAddendum,
    registrarPendenciaDoAditivo,
    atualizarPendenciaDoAditivo,
    resolverPendenciaDoAditivo,
    retornarAditivoParaElaboracao,
  } = useEstOS();
  const etapa = aditivo.situacaoFormalizacao;
  const proxima = proximaEtapaDoAditivo(aditivo);
  const encaminhamento = encaminhamentoDoAditivo(aditivo);
  const pendencias = aditivo.pendencias || [];
  const abertas = pendenciasAbertasDoAditivo(aditivo);
  const elaborados = documentosDoAditivo(contract, aditivo.id, 'Elaborado');
  const assinados = documentosDoAditivo(contract, aditivo.id, 'Assinado');
  const justificativas = aditivo.justificativas || [];
  const podeRegistrarPendencia = ETAPAS_COM_PENDENCIAS.includes(etapa);

  // Pendência: cadastro e edição na mesma janela
  const [pendencia, setPendencia] = useState<{ id?: string; dados: DadosDaPendenciaDoAditivo } | null>(null);
  const [erroPendencia, setErroPendencia] = useState('');
  const [resolvendo, setResolvendo] = useState<PendenciaDoAditivo | null>(null);
  const [observacaoResolucao, setObservacaoResolucao] = useState('');
  // Avanço com pendências abertas: aviso → justificativa obrigatória
  const [bloqueio, setBloqueio] = useState<'aviso' | 'justificativa' | null>(null);
  const [justificativa, setJustificativa] = useState('');
  const [erroJustificativa, setErroJustificativa] = useState('');
  const [devolvendo, setDevolvendo] = useState(false);
  const [anexando, setAnexando] = useState(false);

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
  const confirmarDevolucao = () => {
    const erro = retornarAditivoParaElaboracao(contract.id, aditivo.id, justificativa);
    if (erro) {
      setErroJustificativa(erro);
      return;
    }
    setDevolvendo(false);
  };

  // Situação da tramitação, em uma linha, e as ações da etapa
  const aguardaDecisao = encaminhamento === 'Aguardando decisão';
  const situacaoDaTramitacao =
    etapa === 'Termo aditivo pendente'
      ? aguardaDecisao
        ? 'Aguardando a decisão de encaminhamento, na aba Reajustes.'
        : aditivoAguardaAssuncao(aditivo)
        ? 'Aguardando ser assumido em Contratos Pendentes para iniciar a análise.'
        : 'Não encaminhado para Contratos Pendentes: sem assunção; a análise começa aqui.'
      : etapa === 'Pendente de assinatura'
      ? 'Com a Gestão de Contratos: anexar o termo aditivo assinado e confirmar a assinatura, na tela Gestão de Contratos. Aqui, só consulta.'
      : etapa === 'Assinado'
      ? `Assinatura confirmada${aditivo.confirmadoPor ? ` por ${aditivo.confirmadoPor}` : ''}${
          aditivo.dataAssinatura ? ` · assinado em ${formatDateBR(aditivo.dataAssinatura.slice(0, 10))}` : ''
        }.`
      : etapa === 'Em elaboração' && elaborados.length === 0
      ? 'Anexe o documento elaborado do termo aditivo para avançar para Em análise do cliente.'
      : '';

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-muted-foreground space-y-0.5">
          {aditivo.assumidoPor && (
            <div>
              Assumido por <strong className="font-medium text-foreground">{aditivo.assumidoPor}</strong>
              {aditivo.dataAssuncao ? ` em ${formatDateTimeBR(aditivo.dataAssuncao)}` : ''}
            </div>
          )}
          {situacaoDaTramitacao && <div>{situacaoDaTramitacao}</div>}
        </div>
        <div className="flex flex-wrap gap-2">
          {etapa === 'Termo aditivo pendente' && aguardaDecisao && (
            <Botao variante="contorno" tamanho="pequeno" onClick={onIrParaReajustes}>
              Decidir o encaminhamento na aba Reajustes
              <ArrowRight />
            </Botao>
          )}
          {etapa === 'Termo aditivo pendente' && !aguardaDecisao && !aditivoAguardaAssuncao(aditivo) && (
            <Botao variante="principal" tamanho="pequeno" onClick={avancar}>
              Avançar para Em análise
              <ArrowRight />
            </Botao>
          )}
          {podeRegistrarPendencia && (
            <Botao variante="contorno" tamanho="pequeno" onClick={() => abrirPendencia()}>
              <Plus />
              Registrar pendência
            </Botao>
          )}
          {etapa === 'Em elaboração' && (
            <Botao variante={elaborados.length > 0 ? 'contorno' : 'principal'} tamanho="pequeno" onClick={() => setAnexando(true)}>
              <FilePlus2 />
              {elaborados.length > 0 ? 'Anexar nova versão' : 'Anexar documento'}
            </Botao>
          )}
          {etapa === 'Em análise do cliente' && (
            <Botao
              variante="contorno"
              tamanho="pequeno"
              onClick={() => {
                setDevolvendo(true);
                setJustificativa('');
                setErroJustificativa('');
              }}
            >
              <ArrowLeft />
              Retornar para Em elaboração
            </Botao>
          )}
          {proxima && ['Em análise', 'Em elaboração', 'Em análise do cliente'].includes(etapa) && (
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
                      {p.categoria} · Responsável: {p.responsavel || '—'} · Registrada em {formatDateTimeBR(p.dataRegistro)} por{' '}
                      {p.registradoPor}
                      {p.dataResolucao
                        ? ` · Resolvida em ${formatDateTimeBR(p.dataResolucao)}${p.resolvidoPor ? ` por ${p.resolvidoPor}` : ''}`
                        : ''}
                    </div>
                    {p.observacoes && <div className="text-muted-foreground">Observações: {p.observacoes}</div>}
                  </div>
                  {p.situacao === 'Aberta' && etapa !== 'Assinado' && (
                    <div className="flex gap-2">
                      <Botao variante="contorno" tamanho="pequeno" onClick={() => abrirPendencia(p)}>
                        <Pencil />
                        Editar
                      </Botao>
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
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {(elaborados.length > 0 || assinados.length > 0) && (
        <div className="text-xs">
          <div className="font-medium text-foreground mb-1">Documentos do termo aditivo (também na aba Arquivos do contrato)</div>
          <div className="divide-y divide-border/60">
            {[...assinados, ...elaborados].map((f) => (
              <div key={f.id} className="py-1.5 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <span className="font-mono text-foreground">{f.nome}</span>
                  <span className="text-muted-foreground">
                    {' '}
                    · {f.tipoDocumentoDoAditivo === 'Assinado' ? 'assinado' : 'elaborado'} · {f.versao}
                  </span>
                </div>
                <span className="text-muted-foreground/70 tabular-nums">
                  {f.usuario} · {formatDateBR(f.dataUpload)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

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
              <label className="block">
                <span className="font-medium text-foreground">Responsável (quando aplicável)</span>
                <select
                  value={pendencia.dados.responsavel || ''}
                  onChange={(e) => alterarPendencia('responsavel', e.target.value)}
                  className={CAMPO}
                >
                  <option value="">—</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.nome}>
                      {u.nome}
                    </option>
                  ))}
                </select>
              </label>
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
        open={devolvendo}
        onClose={() => setDevolvendo(false)}
        title="Retornar para Em elaboração"
        subtitle={aditivo.identificacao}
        size="md"
        footer={
          <>
            <Botao variante="contorno" onClick={() => setDevolvendo(false)}>
              Cancelar
            </Botao>
            <Botao variante="principal" onClick={confirmarDevolucao}>
              <ArrowLeft />
              Retornar para Em elaboração
            </Botao>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <p className="text-muted-foreground">
            Use quando o cliente pedir alterações ou correções. O documento enviado fica preservado e uma nova versão pode
            ser anexada em Em elaboração.
          </p>
          <label className="block">
            <span className="font-medium text-foreground">Justificativa ou observação da devolução (obrigatória)</span>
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
        tipo="Elaborado"
        onClose={() => setAnexando(false)}
      />
    </div>
  );
};
