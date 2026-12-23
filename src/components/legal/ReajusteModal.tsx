import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, FileText, Mail } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Contract, ContractAdjustment, ModeloDoReajuste } from '../../types/estos';
import { formatCurrency, formatDateBR, getContractDisplayCode, REFERENCE_TODAY, totaisDoContrato } from '../../utils/formatters';
import { empresasVinculadasDoContrato } from '../../utils/propostasVinculadas';
import {
  aplicarPercentual,
  dataPrevistaDoReajuste,
  formatarTotais,
  identificacaoSequencial,
  linhasDoContrato,
  nomeDaVersao,
  nomeDoDocumentoDoReajuste,
  numeroDaVersao,
} from '../../utils/reajustes';
import { Modal } from '../ui/Modal';
import { Botao } from '../ui/Botao';
import { CampoNumerico } from '../ui/CampoNumerico';
import { DocumentoDoReajuste, partesDoReajuste } from './DocumentoDoReajuste';

// Início do processo de reajuste (pedido de 18/12/2026): escolha do modelo documental, preenchimento
// e revisão antes de gerar o documento. Proposta e Ofício usam o mesmo formulário e o mesmo fluxo.
// D-102: em dois momentos. "Iniciar reajuste" (aba Reajustes e Controle) só escolhe o modelo e inicia a
// negociação; na etapa "Em elaboração", "Gerar documento" abre o formulário e a revisão com o modelo escolhido.
// D-104: "Gerar nova versão da proposta" (reajuste recusado) usa a mesma escolha de modelo.

type Passo = 'modelo' | 'formulario' | 'revisao';

const INDICES = ['IPCA', 'IGP-M', 'INPC'];

interface Props {
  open: boolean;
  onClose: () => void;
  contrato: Contract;
  /** Reajuste previsto que dá origem ao processo (sem ele, é um reajuste novo). */
  reajuste?: ContractAdjustment | null;
  /** iniciar: escolha do modelo; elaborar: formulário e revisão do documento do reajuste em elaboração;
   *  nova-versao: escolha do modelo da nova versão da proposta do reajuste recusado. */
  modo?: 'iniciar' | 'elaborar' | 'nova-versao';
}

const MODELOS: Array<{ modelo: ModeloDoReajuste; icone: typeof FileText; descricao: string }> = [
  { modelo: 'Proposta', icone: FileText, descricao: 'Layout de proposta comercial.' },
  { modelo: 'Ofício', icone: Mail, descricao: 'Layout de ofício (carta).' },
];

export const ReajusteModal: React.FC<Props> = ({ open, onClose, contrato, reajuste, modo = 'iniciar' }) => {
  const { proposals, adjustments, gerarDocumentoDoReajuste, iniciarReajuste, gerarNovaVersaoDoReajuste } = useEstOS();
  const [passo, setPasso] = useState<Passo>('modelo');
  const [modelo, setModelo] = useState<ModeloDoReajuste | null>(null);
  const [indice, setIndice] = useState('');
  const [percentual, setPercentual] = useState<number | null>(null);
  const [selecionadas, setSelecionadas] = useState<Set<number>>(new Set());
  const [dataPrevista, setDataPrevista] = useState('');
  const [condicoes, setCondicoes] = useState('');
  const [justificativa, setJustificativa] = useState('');
  const [erro, setErro] = useState('');

  const linhasBase = useMemo(() => linhasDoContrato(contrato), [contrato]);

  // Cada abertura começa do zero, com os dados cadastrados no contrato e no reajuste previsto
  useEffect(() => {
    if (!open) return;
    setPasso(modo === 'elaborar' ? 'formulario' : 'modelo');
    setModelo(modo === 'elaborar' ? reajuste?.modelo || null : null);
    setIndice(reajuste?.indice || contrato.indiceReajuste || '');
    setPercentual(null);
    setSelecionadas(new Set(linhasBase.map((_, i) => i)));
    setDataPrevista(reajuste?.proximoReajuste || '');
    setCondicoes('');
    setJustificativa('');
    setErro('');
  }, [open, reajuste?.id, contrato.id, modo]);

  const { representantes, coligadas } = empresasVinculadasDoContrato(contrato, proposals);
  const { destinatario, papel } = partesDoReajuste(contrato);
  const doContrato = adjustments.filter((a) => a.contratoId === contrato.id);
  const identificacao = reajuste?.identificacao || identificacaoSequencial(doContrato.length + 1);
  // D-104: versão da proposta (no documento e no nome do arquivo) e a que será gerada após a recusa
  const versao = reajuste ? numeroDaVersao(reajuste) : 1;
  const novaVersao = modo === 'nova-versao';
  const identificacaoDoDocumento = reajuste ? nomeDaVersao({ ...reajuste, identificacao }) : identificacao;
  const codigo = getContractDisplayCode(contrato);

  // Sem percentual informado, o proposto não é calculado (nenhum percentual é presumido)
  const linhasCalculadas =
    percentual === null ? linhasBase : aplicarPercentual(linhasBase, percentual, contrato.itens);
  const linhasDoProcesso = linhasCalculadas.filter((_, i) => selecionadas.has(i));

  const alternar = (i: number) =>
    setSelecionadas((atual) => {
      const novo = new Set(atual);
      if (novo.has(i)) novo.delete(i);
      else novo.add(i);
      return novo;
    });

  const revisar = () => {
    const faltas: string[] = [];
    if (!indice.trim()) faltas.push('o índice de reajuste');
    if (percentual === null) faltas.push('o percentual aplicado');
    if (linhasDoProcesso.length === 0) faltas.push('ao menos um item sujeito ao reajuste');
    if (!dataPrevista) faltas.push('a data prevista para aplicação');
    if (faltas.length > 0) {
      setErro(`Informe ${faltas.join(', ')}.`);
      return;
    }
    setErro('');
    setPasso('revisao');
  };

  const iniciar = (m: ModeloDoReajuste) => {
    if (novaVersao && reajuste) gerarNovaVersaoDoReajuste(reajuste.id, m);
    else iniciarReajuste(contrato.id, reajuste?.id || null, m);
    onClose();
  };

  const gerar = () => {
    if (!modelo || percentual === null || !reajuste) return;
    gerarDocumentoDoReajuste(contrato.id, {
      adjustmentId: reajuste.id,
      modelo,
      indice: indice.trim(),
      percentual,
      linhas: linhasDoProcesso,
      dataPrevistaAplicacao: dataPrevista,
      condicoesComerciais: condicoes,
      justificativa,
    });
    onClose();
  };

  const titulo =
    passo === 'modelo' && novaVersao
      ? `Gerar nova versão da proposta — modelo documental · ${identificacao} · versão ${versao + 1}`
      : passo === 'modelo'
      ? `Iniciar reajuste — modelo documental${reajuste?.identificacao ? ` · ${reajuste.identificacao}` : ''}`
      : passo === 'formulario'
      ? `Reajuste por ${modelo === 'Ofício' ? 'ofício' : 'proposta'} — informações`
      : `Revisar ${modelo === 'Ofício' ? 'ofício' : 'proposta'} de reajuste`;

  const rodape =
    passo === 'modelo' ? (
      <Botao variante="contorno" onClick={onClose}>
        Cancelar
      </Botao>
    ) : passo === 'formulario' ? (
      <>
        <Botao variante="contorno" onClick={onClose}>
          Cancelar
        </Botao>
        <Botao variante="principal" onClick={revisar}>
          Revisar documento
          <ArrowRight />
        </Botao>
      </>
    ) : (
      <>
        <Botao variante="contorno" onClick={() => setPasso('formulario')}>
          <ArrowLeft />
          Voltar e corrigir
        </Botao>
        <Botao variante="principal" onClick={gerar}>
          <FileText />
          Gerar documento
        </Botao>
      </>
    );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={titulo}
      subtitle={`${codigo} · ${contrato.titulo}`}
      size={passo === 'modelo' ? 'lg' : 'xl'}
      footer={rodape}
    >
      {passo === 'modelo' && (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            O modelo muda só a apresentação do documento. O fluxo, as regras, a aprovação do cliente, as situações e a
            formalização jurídica são os mesmos para Proposta e Ofício.
          </p>
          {novaVersao ? (
            <p className="text-xs text-muted-foreground">
              A versão {versao} recusada fica preservada, com os seus valores, documento, decisão e histórico. Ao escolher o
              modelo, a versão {versao + 1} começa no mesmo reajuste (sem novo registro) em{' '}
              <strong className="text-foreground">Reajuste em negociação</strong> (etapa Pendente), com a data de hoje e
              você como responsável, e passa pelas mesmas etapas. O documento é preenchido na etapa Em elaboração.
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              {reajuste
                ? `Data prevista do reajuste: ${formatDateBR(dataPrevistaDoReajuste(reajuste))}. `
                : 'Reajuste fora do cronograma da vigência. '}
              Ao escolher o modelo, o reajuste passa a <strong className="text-foreground">Reajuste em negociação</strong>{' '}
              (etapa Pendente), com a data de hoje e você como responsável. O documento é preenchido na etapa Em elaboração.
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {MODELOS.map(({ modelo: m, icone: Icone, descricao }) => (
              <button
                key={m}
                type="button"
                onClick={() => iniciar(m)}
                className="text-left p-4 border border-border rounded-2xl bg-card hover:border-primary/50 hover:bg-primary/5 transition"
              >
                <Icone className="w-5 h-5 text-primary mb-2" />
                <div className="text-sm font-semibold text-foreground">{m}</div>
                <div className="text-xs text-muted-foreground">{descricao}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {passo === 'formulario' && (
        <div className="space-y-5 text-xs">
          {/* Dados do contrato de origem: vêm do cadastro, sem novo preenchimento */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 p-4 bg-muted/40 border border-border rounded-2xl">
            <div>
              <div className="text-muted-foreground">Contrato de origem</div>
              <div className="font-medium text-foreground">
                <span className="font-mono">{codigo}</span> — {contrato.titulo}
              </div>
            </div>
            <div>
              <div className="text-muted-foreground">{papel}</div>
              <div className="font-medium text-foreground">{destinatario.nome || '—'}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Empresa representante e coligadas</div>
              <div className="text-foreground">
                {representantes.filter(Boolean).join(', ') || '—'}
                <span className="text-muted-foreground"> · Coligadas: {coligadas.length > 0 ? coligadas.join(', ') : 'Nenhuma'}</span>
              </div>
            </div>
            <div>
              <div className="text-muted-foreground">Valores atuais do contrato</div>
              <div className="font-mono text-foreground">{formatarTotais(totaisDoContrato(contrato))}</div>
            </div>
            <div className="md:col-span-2 text-muted-foreground">
              Reajuste cadastrado no contrato: índice {contrato.indiceReajuste || 'não definido'} · periodicidade{' '}
              {contrato.periodicidadeReajuste} · data-base {formatDateBR(contrato.dataBaseReajuste)}
              {reajuste ? ` · reajuste previsto para ${formatDateBR(dataPrevistaDoReajuste(reajuste))}` : ''}
            </div>
          </section>

          <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="font-medium text-foreground">Índice de reajuste</span>
              <select
                value={indice}
                onChange={(e) => setIndice(e.target.value)}
                className="mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl bg-card"
              >
                <option value="">Selecione</option>
                {Array.from(new Set([...INDICES, ...(indice && !INDICES.includes(indice) ? [indice] : [])])).map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="font-medium text-foreground">Percentual aplicado (%)</span>
              <CampoNumerico
                value={percentual}
                onValueChange={setPercentual}
                formato="decimal"
                casasDecimais={4}
                placeholder="Ex.: 4,62"
                className="mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl"
              />
            </label>
            <label className="block">
              <span className="font-medium text-foreground">Data prevista para aplicação</span>
              <input
                type="date"
                value={dataPrevista}
                onChange={(e) => setDataPrevista(e.target.value)}
                className="mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl"
              />
            </label>
          </section>

          <section className="space-y-2">
            <div className="font-medium text-foreground">Itens ou serviços sujeitos ao reajuste</div>
            <div className="border border-border rounded-2xl overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/45 font-semibold text-muted-foreground [&>th]:h-9">
                    <th className="px-3 w-8"></th>
                    <th className="px-3">Item</th>
                    <th className="px-3 text-right">Unitário atual</th>
                    <th className="px-3 text-right">Total atual</th>
                    <th className="px-3 text-right">Novo valor proposto</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {linhasCalculadas.map((l, i) => (
                    <tr key={l.itemId || `${l.moeda}-${i}`} className={selecionadas.has(i) ? '' : 'text-muted-foreground'}>
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          checked={selecionadas.has(i)}
                          onChange={() => alternar(i)}
                          aria-label={`Reajustar ${l.descricao}`}
                        />
                      </td>
                      <td className="px-3 py-2">{l.descricao}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {l.valorUnitarioAtual !== undefined ? formatCurrency(l.valorUnitarioAtual, l.moeda) : '—'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{formatCurrency(l.valorAtual, l.moeda)}</td>
                      <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">
                        {percentual === null || !selecionadas.has(i) ? '—' : formatCurrency(l.valorProposto, l.moeda)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-muted-foreground">
              O novo valor é o valor unitário atual acrescido do percentual informado (o desconto do item é mantido).
              Sem percentual, nada é calculado.
            </p>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="block">
              <span className="font-medium text-foreground">Condições comerciais</span>
              <textarea
                value={condicoes}
                onChange={(e) => setCondicoes(e.target.value)}
                rows={3}
                placeholder="Condições comerciais do reajuste"
                className="mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl"
              />
            </label>
            <label className="block">
              <span className="font-medium text-foreground">Justificativa ou observações</span>
              <textarea
                value={justificativa}
                onChange={(e) => setJustificativa(e.target.value)}
                rows={3}
                className="mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl"
              />
            </label>
          </section>

          {erro && (
            <div className="p-3 bg-urgente-suave border border-urgente/30 rounded-xl text-urgente-forte" role="alert">
              {erro}
            </div>
          )}
        </div>
      )}

      {passo === 'revisao' && modelo && (
        <div className="space-y-3">
          <div className="text-xs text-muted-foreground">
            Documento a gerar:{' '}
            <span className="font-mono text-foreground">{nomeDoDocumentoDoReajuste(contrato, identificacao, modelo, versao)}</span>
            . Depois de gerado, ele fica no registro do contrato, na aba Reajustes; o reajuste segue para a análise do{' '}
            {papel === 'Cliente' ? 'cliente' : 'fornecedor'} pelo botão de avanço da etapa.
          </div>
          <DocumentoDoReajuste
            contrato={contrato}
            representantes={representantes}
            coligadas={coligadas}
            dados={{
              modelo,
              identificacao: identificacaoDoDocumento,
              dataElaboracao: REFERENCE_TODAY,
              indice,
              percentual,
              linhas: linhasDoProcesso,
              dataPrevistaAplicacao: dataPrevista,
              condicoesComerciais: condicoes,
              justificativa,
            }}
          />
        </div>
      )}
    </Modal>
  );
};
