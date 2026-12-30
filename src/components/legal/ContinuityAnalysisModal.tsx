import React, { useEffect, useState } from 'react';
import { ArrowRight, FileDiff, PowerOff } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { AddendumDocumentType, AnexoSelecionado, ContractAddendum } from '../../types/estos';
import { formatCurrency, formatDateBR, getContractDisplayCode } from '../../utils/formatters';
import { identificacaoDoProximoAditivo } from '../../utils/reajustes';
import { naturezaDoCliente, planejamentoAtivo } from '../../utils/situacoesDoContrato';
import { contratoDeSuprimentos } from '../../utils/validacaoDeMinuta';
import { Modal } from '../ui/Modal';
import { CampoNumerico } from '../ui/CampoNumerico';
import { AnexosDoRegistro } from './AnexosDoRegistro';

interface ContinuityAnalysisModalProps {
  open: boolean;
  onClose: () => void;
  contractId: string | null;
  onChooseOpenClosure: (contractId: string) => void;
  // D-111: avisa a tela (Controle) para mostrar a aba em que o contrato passa a ser acompanhado
  onDecisao?: (decisao: 'aditivos' | 'encerramentos') => void;
  // D-112: aberta pela aba Aditivos do Controle, já no registro de outro termo aditivo do contrato
  inicio?: 'aditivo';
}

// D-111: a decisão de continuidade tem só duas opções, Termo aditivo e Encerrar contrato (Controle e registro).
// D-132: encerrar abre o Planejamento de Encerramento; o checklist só começa depois dele.

export const ContinuityAnalysisModal: React.FC<ContinuityAnalysisModalProps> = ({
  open,
  onClose,
  contractId,
  onChooseOpenClosure,
  onDecisao,
  inicio,
}) => {
  const { contracts, clients, createAddendum, iniciarPlanejamentoDeEncerramento, abrirPlanejamento } = useEstOS();
  const [selectedPath, setSelectedPath] = useState<'none' | 'aditivo' | 'encerramento'>('none');
  // D-112: encaminhar é uma decisão do usuário, sem opção pré-marcada
  const [encaminhamento, setEncaminhamento] = useState<'Encaminhado' | 'Não encaminhado' | null>(null);

  // Addendum state
  const [identificacao, setIdentificacao] = useState('1º Termo Aditivo');
  const [finalidade, setFinalidade] =
    useState<ContractAddendum['finalidade']>('Renovação de prazo');
  const [objeto, setObjeto] = useState('');
  const [novaDataTermino, setNovaDataTermino] = useState('2028-01-05');
  const [novoValor, setNovoValor] = useState<number | null>(null);
  const [documentoVinculado, setDocumentoVinculado] = useState('');
  // Fornecedor: o Jurídico escolhe o documento da negociação (aditivo ou ofício)
  const [tipoFornecedor, setTipoFornecedor] = useState<AddendumDocumentType>('Aditivo');

  // D-126: documentos anexados antes de registrar; valem só para o termo desta janela
  const [anexos, setAnexos] = useState<AnexoSelecionado[]>([]);
  useEffect(() => {
    if (!open) setAnexos([]);
  }, [open]);

  // Closure state
  const [motivoEncerramento, setMotivoEncerramento] = useState(
    'Decisão de não renovação ao término do ciclo contratual.'
  );

  const contract = contractId ? contracts.find((c) => c.id === contractId) : null;
  const deSuprimentos = contratoDeSuprimentos(contract);
  useEffect(() => {
    if (open && inicio === 'aditivo' && contract) abrirTermoAditivo();
  }, [open, inicio, contractId]);
  if (!contract) return null;

  const codigo = getContractDisplayCode(contract);
  const cliente = contract.clienteId ? clients.find((c) => c.id === contract.clienteId) : null;
  const natureza = naturezaDoCliente(cliente);
  // Cliente privado → proposta; cliente público → ofício (classificação do cadastro do cliente)
  const tipoDocumento: AddendumDocumentType =
    contract.tipoParte === 'Cliente' ? (natureza === 'Pública' ? 'Ofício' : 'Proposta') : tipoFornecedor;
  const sequenciaAditivo = String(contract.aditivos.length + 1).padStart(2, '0');
  const documentoNegociacao = `${codigo}_TA_${sequenciaAditivo}_${tipoDocumento === 'Ofício' ? 'Oficio' : tipoDocumento}.pdf`;

  function abrirTermoAditivo() {
    if (!contract) return;
    const cod = getContractDisplayCode(contract);
    setIdentificacao(identificacaoDoProximoAditivo(contract));
    setObjeto(`Formalização de termo aditivo vinculado ao contrato ${cod}`);
    setDocumentoVinculado(`${cod}_TA_${String(contract.aditivos.length + 1).padStart(2, '0')}.pdf`);
    // D-123: o termo do contrato de Suprimentos não vai para Contratos Pendentes, que é do Jurídico
    setEncaminhamento(deSuprimentos ? 'Não encaminhado' : null);
    setSelectedPath('aditivo');
  }

  const handleCreateAddendum = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identificacao.trim() || !objeto.trim() || !encaminhamento) return;
    createAddendum(contract.id, {
      encaminhamento,
      identificacao: identificacao.trim(),
      finalidade,
      objeto: objeto.trim(),
      novaDataTermino: finalidade === 'Renovação de prazo' ? novaDataTermino : undefined,
      novoValor: novoValor || undefined,
      documentoVinculado:
        documentoVinculado.trim() || `${codigo}_${identificacao.replace(/\s+/g, '_')}.pdf`,
      tipoDocumento,
      documentoNegociacao,
    }, anexos);
    setSelectedPath('none');
    onClose();
    onDecisao?.('aditivos');
  };

  const handleStartClosure = (e: React.FormEvent) => {
    e.preventDefault();
    if (!iniciarPlanejamentoDeEncerramento(contract.id, motivoEncerramento)) return;
    setSelectedPath('none');
    onClose();
    onDecisao?.('encerramentos');
    abrirPlanejamento(contract.id);
  };

  const resetAndClose = () => {
    setSelectedPath('none');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title={`${inicio === 'aditivo' ? 'Registrar termo aditivo' : 'Análise de Continuidade'} — ${contract.numero}`}
      subtitle={`${contract.titulo} · Vencimento: ${formatDateBR(contract.dataTermino)} · Valor: ${formatCurrency(contract.valorTotal)}`}
      size="xl"
      footer={
        <button
          type="button"
          onClick={resetAndClose}
          className="px-4 py-2 text-sm font-medium text-foreground bg-card border border-input rounded-xl"
        >
          Fechar
        </button>
      }
    >
      <div className="space-y-5">
        {inicio !== 'aditivo' && (
        <>
        <p className="text-sm text-muted-foreground">
          Selecione uma das duas alternativas de continuidade para este contrato. O vencimento da data não encerra o contrato automaticamente.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <button
            type="button"
            onClick={abrirTermoAditivo}
            className={`text-left p-4 border rounded-xl transition-colors flex flex-col justify-between gap-3 ${
              selectedPath === 'aditivo'
                ? 'border-primary bg-primary/5'
                : 'bg-card border-border hover:border-primary hover:bg-primary/5'
            }`}
          >
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                <FileDiff className="w-4 h-4 text-primary" />
                <span>1. Termo aditivo</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                Registra um aditivo vinculado a este contrato.{' '}
                {!deSuprimentos && 'Você decide se ele é encaminhado agora para análise jurídica. '}O contrato só é atualizado na assinatura.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
              <span>Selecionar Termo Aditivo</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (contract.processoEncerramento) {
                resetAndClose();
                onChooseOpenClosure(contract.id);
              } else if (planejamentoAtivo(contract)) {
                resetAndClose();
                abrirPlanejamento(contract.id);
              } else {
                setSelectedPath('encerramento');
              }
            }}
            className={`text-left p-4 border rounded-xl transition-colors flex flex-col justify-between gap-3 ${
              selectedPath === 'encerramento'
                ? 'border-atencao bg-atencao-suave/60'
                : 'bg-card border-border hover:border-atencao hover:bg-atencao-suave/30'
            }`}
          >
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-atencao-forte">
                <PowerOff className="w-4 h-4 text-atencao-forte" />
                <span>2. Encerrar contrato</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                Inicia o Planejamento de Encerramento, com as obrigações de cada departamento. O checklist vem depois. O contrato não é encerrado imediatamente.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-atencao-forte">
              <span>
                {contract.processoEncerramento
                  ? 'Abrir checklist ativo'
                  : planejamentoAtivo(contract)
                  ? 'Abrir planejamento de encerramento'
                  : 'Iniciar encerramento'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>

        </>
        )}

        {/* Sub-form: Termo Aditivo */}
        {selectedPath === 'aditivo' && (
          <form
            onSubmit={handleCreateAddendum}
            className="p-4 bg-muted/50 border border-border rounded-xl space-y-3.5"
          >
            <h3 className="text-sm font-semibold text-foreground">
              Registrar Termo Aditivo (Contrato de origem: {codigo})
            </h3>
            <p className="text-xs text-muted-foreground">
              O registro não atribui responsável nem inicia a análise: para isso, alguém precisa assumir a
              responsabilidade pelo termo. Prazo e valor só são alterados no contrato quando a assinatura for confirmada.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-foreground">Identificação do aditivo *</span>
                <input
                  type="text"
                  value={identificacao}
                  onChange={(e) => setIdentificacao(e.target.value)}
                  placeholder="Ex.: 1º Termo Aditivo"
                  className="mt-1 w-full px-3 py-1.5 text-sm bg-card border border-input rounded-lg"
                  required
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-foreground">Finalidade do aditivo *</span>
                <select
                  value={finalidade}
                  onChange={(e) => setFinalidade(e.target.value as ContractAddendum['finalidade'])}
                  className="mt-1 w-full px-3 py-1.5 text-sm bg-card border border-input rounded-lg"
                >
                  <option value="Renovação de prazo">Renovação de prazo</option>
                  <option value="Reajuste / Reequilíbrio">Reajuste / Reequilíbrio</option>
                  <option value="Alteração de escopo">Alteração de escopo</option>
                  <option value="Alteração societária">Alteração societária</option>
                  <option value="Outros">Outros</option>
                </select>
              </label>
              {contract.tipoParte === 'Cliente' ? (
                <div className="block">
                  <span className="text-xs font-medium text-foreground">Documento da negociação</span>
                  <div className="mt-1 px-3 py-1.5 text-sm bg-card border border-input rounded-lg">
                    {tipoDocumento}{' '}
                    <span className="text-muted-foreground">
                      (cliente {natureza === 'Pública' ? 'público' : 'privado'})
                    </span>
                  </div>
                </div>
              ) : (
                <label className="block">
                  <span className="text-xs font-medium text-foreground">Documento da negociação *</span>
                  <select
                    value={tipoFornecedor}
                    onChange={(e) => setTipoFornecedor(e.target.value as AddendumDocumentType)}
                    className="mt-1 w-full px-3 py-1.5 text-sm bg-card border border-input rounded-lg"
                  >
                    <option value="Aditivo">Aditivo</option>
                    <option value="Ofício">Ofício</option>
                  </select>
                </label>
              )}

              <label className="block md:col-span-3">
                <span className="text-xs font-medium text-foreground">Objeto ou finalidade detalhada *</span>
                <textarea
                  rows={2}
                  value={objeto}
                  onChange={(e) => setObjeto(e.target.value)}
                  className="mt-1 w-full px-3 py-1.5 text-sm bg-card border border-input rounded-lg"
                  required
                />
              </label>

              {finalidade === 'Renovação de prazo' && (
                <label className="block">
                  <span className="text-xs font-medium text-foreground">Nova data de término</span>
                  <input
                    type="date"
                    value={novaDataTermino}
                    onChange={(e) => setNovaDataTermino(e.target.value)}
                    className="mt-1 w-full px-3 py-1.5 text-sm bg-card border border-input rounded-lg"
                  />
                </label>
              )}

              <label className="block">
                <span className="text-xs font-medium text-foreground">Novo valor (opcional)</span>
                <CampoNumerico
                  formato="moeda"
                  value={novoValor}
                  onValueChange={setNovoValor}
                  placeholder="Manter valor atual"
                  className="mt-1 w-full px-3 py-1.5 text-sm font-mono bg-card border border-input rounded-lg"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-foreground">Termo aditivo (simulado)</span>
                <input
                  type="text"
                  value={documentoVinculado}
                  onChange={(e) => setDocumentoVinculado(e.target.value)}
                  className="mt-1 w-full px-3 py-1.5 text-sm bg-card border border-input rounded-lg"
                />
              </label>
            </div>
            <AnexosDoRegistro anexos={anexos} onChange={setAnexos} subtitulo={`${codigo} · ${identificacao}`} />
            <fieldset hidden={deSuprimentos}>
              <legend className="text-xs font-medium text-foreground">Encaminhar para análise jurídica? *</legend>
              <div className="mt-1 grid grid-cols-1 md:grid-cols-2 gap-3">
                {(
                  [
                    [
                      'Encaminhado',
                      'Encaminhar para análise jurídica',
                      'O termo vai para Contratos Pendentes e aguarda alguém assumir a responsabilidade.',
                    ],
                    [
                      'Não encaminhado',
                      'Não encaminhar neste momento',
                      'O termo fica em Controle › Aditivos e no registro do contrato. Pode ser assumido ou encaminhado depois.',
                    ],
                  ] as const
                ).map(([valor, titulo, texto]) => (
                  <label
                    key={valor}
                    className={`flex items-start gap-2 p-3 border rounded-xl cursor-pointer ${
                      encaminhamento === valor ? 'border-primary bg-primary/5' : 'bg-card border-border hover:border-primary'
                    }`}
                  >
                    <input
                      type="radio"
                      name="encaminhamento-do-aditivo"
                      value={valor}
                      checked={encaminhamento === valor}
                      onChange={() => setEncaminhamento(valor)}
                      required
                      className="mt-0.5"
                    />
                    <span>
                      <span className="block text-xs font-medium text-foreground">{titulo}</span>
                      <span className="block text-xs text-muted-foreground">{texto}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="flex justify-end gap-2">
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-primary-foreground bg-primary rounded-xl hover:bg-primary/90"
              >
                Registrar termo aditivo
              </button>
            </div>
          </form>
        )}

        {/* Sub-form: Encerramento */}
        {selectedPath === 'encerramento' && (
          <form
            onSubmit={handleStartClosure}
            className="p-4 bg-atencao-suave border border-atencao/30 rounded-xl space-y-3"
          >
            <h3 className="text-sm font-semibold text-atencao-forte">
              Iniciar Processo Formal de Encerramento
            </h3>
            <p className="text-xs text-atencao-forte">
              O contrato passará para a situação <strong>Planejamento de encerramento</strong>, em que você distribui as obrigações aos departamentos. O checklist é liberado quando as obrigatórias estiverem resolvidas, e o contrato só será encerrado depois dele.
            </p>
            <label className="block">
              <span className="text-xs font-medium text-atencao-forte">Motivo / justificativa do encerramento</span>
              <textarea
                rows={2}
                value={motivoEncerramento}
                onChange={(e) => setMotivoEncerramento(e.target.value)}
                className="mt-1 w-full px-3 py-1.5 text-sm bg-card border border-atencao/45 rounded-lg"
                required
              />
            </label>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!motivoEncerramento.trim()}
                className="px-4 py-2 text-xs font-medium text-primary-foreground bg-atencao-forte rounded-xl hover:bg-atencao-forte disabled:opacity-50"
              >
                Confirmar e iniciar planejamento
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
};
