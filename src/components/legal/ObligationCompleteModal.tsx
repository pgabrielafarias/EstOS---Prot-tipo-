import React, { useEffect, useState } from 'react';
import { FileCheck2, ShieldAlert } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Contract, ContractObligation } from '../../types/estos';
import { REFERENCE_TODAY } from '../../utils/formatters';
import { chave } from '../../utils/minhasAtividades';
import { ResponsavelDaAtividade } from '../atividades/AtribuicaoDaAtividade';
import { Modal } from '../ui/Modal';
import { CampoNumerico } from '../ui/CampoNumerico';
import { Dados } from './BlocosDaDemanda';

interface ObligationCompleteModalProps {
  open: boolean;
  onClose: () => void;
  obligation: ContractObligation | null;
  /** D-133: em Minhas Atividades, o contrato da obrigação, que a pessoa pode não ter entre os dela. */
  contrato?: Contract;
}

export const ObligationCompleteModal: React.FC<ObligationCompleteModalProps> = ({
  open,
  onClose,
  obligation,
  contrato,
}) => {
  const { completeObligation, contracts } = useEstOS();
  const [observacao, setObservacao] = useState('');
  const [documento, setDocumento] = useState('');
  const [tipo, setTipo] = useState('Apólice de Seguro');
  const [numero, setNumero] = useState('');
  const [emissao, setEmissao] = useState(REFERENCE_TODAY);
  const [validadeMeses, setValidadeMeses] = useState<number | null>(12);
  const [vencimento, setVencimento] = useState('2027-12-09');
  const [arquivoNome, setArquivoNome] = useState('');
  const [necessitaBaixa, setNecessitaBaixa] = useState(true);
  const [error, setError] = useState('');

  const contract = contrato ?? (obligation ? contracts.find((c) => c.id === obligation.contratoId) : null);

  useEffect(() => {
    if (!open || !obligation) return;
    setError('');
    setObservacao('');
    const docType = obligation.tipoDocumentoExigido || 'Apólice de Seguro';
    setTipo(docType);
    setDocumento(
      docType === 'ART'
        ? `ART Técnica — ${contract?.numero || ''}`
        : docType === 'Apólice de Seguro'
        ? `Apólice de Seguro Garantia — ${contract?.numero || ''}`
        : `${docType} — ${contract?.numero || ''}`
    );
    setNumero(
      docType === 'ART' ? 'ART-2026-99412' : docType === 'Apólice de Seguro' ? 'AP-2026-77410' : 'DOC-2026-501'
    );
    setEmissao(REFERENCE_TODAY);
    setValidadeMeses(12);
    setVencimento('2027-12-09');
    setArquivoNome(
      docType === 'ART'
        ? `ART_${contract?.numero || 'contrato'}.pdf`
        : `${docType.replace(/\s+/g, '_')}_${contract?.numero || 'contrato'}.pdf`
    );
    setNecessitaBaixa(docType === 'Apólice de Seguro' || docType === 'ART');
  }, [open, obligation, contract]);

  if (!obligation) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (obligation.exigeDocumento) {
      if (!documento.trim() || !numero.trim() || !arquivoNome.trim()) {
        setError('Preencha o nome do documento, número de registro e o arquivo anexo simulado.');
        return;
      }
      if (!validadeMeses) {
        setError('Informe a validade do documento, em meses.');
        return;
      }
    }

    completeObligation(obligation.id, {
      observacao: observacao.trim() || undefined,
      docData: obligation.exigeDocumento
        ? {
            documento: documento.trim(),
            tipo,
            numero: numero.trim(),
            emissao,
            validadeMeses: validadeMeses as number,
            vencimento,
            arquivoNome: arquivoNome.trim(),
            necessitaBaixaNoEncerramento: necessitaBaixa,
          }
        : undefined,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Executar e Concluir Obrigação"
      subtitle={`${contract?.numero || ''} · ${obligation.descricao}`}
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-foreground bg-card border border-input rounded-xl"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="complete-obligation-form"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded-xl hover:bg-primary/90"
          >
            <FileCheck2 className="w-4 h-4" />
            <span>
              {obligation.exigeDocumento
                ? 'Concluir obrigação e gerar Documento Controlado'
                : 'Concluir obrigação'}
            </span>
          </button>
        </>
      }
    >
      {/* D-134: fora do formulário, a responsabilidade e o histórico de atribuições */}
      <div className="mb-4 text-xs">
        <Dados
          itens={[
            ['Departamento responsável', obligation.departamento],
            ['Responsável', <ResponsavelDaAtividade chave={chave('obrigacoes', obligation.id)} nome={obligation.responsavel} detalhe />],
          ]}
        />
      </div>
      <form id="complete-obligation-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 text-sm text-urgente-forte bg-urgente-suave border border-urgente/25 rounded-lg">
            {error}
          </div>
        )}

        {obligation.exigeDocumento && (
          <div className="p-4 bg-primary/8 border border-primary/20 rounded-lg space-y-3">
            <div className="flex items-start gap-2 text-xs text-primary">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Esta obrigação exige emissão/obtenção de documento ({obligation.tipoDocumentoExigido}).
                </p>
                <p className="mt-0.5 text-muted-foreground">
                  Ao concluir a tarefa, o EstOS criará automaticamente um registro em{' '}
                  <strong>Documentos Controlados</strong> vinculado ao contrato e a esta obrigação, mantendo ciclo de vida próprio (alertas, renovação e eventual baixa no encerramento).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <label className="block md:col-span-2">
                <span className="text-xs font-medium text-foreground">Título do documento controlado *</span>
                <input
                  type="text"
                  value={documento}
                  onChange={(e) => setDocumento(e.target.value)}
                  className="mt-1 w-full px-3 py-1.5 text-sm bg-card border border-input rounded-lg"
                  required
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-foreground">Tipo documental</span>
                <select
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value)}
                  className="mt-1 w-full px-3 py-1.5 text-sm bg-card border border-input rounded-lg"
                >
                  <option value="Apólice de Seguro">Apólice de Seguro</option>
                  <option value="ART">ART</option>
                  <option value="Licença Técnica">Licença Técnica</option>
                  <option value="Garantia Contratual">Garantia Contratual</option>
                  <option value="Certidão / Alvará">Certidão / Alvará</option>
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-medium text-foreground">Número do documento *</span>
                <input
                  type="text"
                  value={numero}
                  onChange={(e) => setNumero(e.target.value)}
                  className="mt-1 w-full px-3 py-1.5 text-sm font-mono bg-card border border-input rounded-lg"
                  required
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-foreground">Data de emissão</span>
                <input
                  type="date"
                  value={emissao}
                  onChange={(e) => setEmissao(e.target.value)}
                  className="mt-1 w-full px-3 py-1.5 text-sm bg-card border border-input rounded-lg"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-xs font-medium text-foreground">Validade (meses)</span>
                  <CampoNumerico
                    value={validadeMeses}
                    onValueChange={setValidadeMeses}
                    className="mt-1 w-full px-2.5 py-1.5 text-sm font-mono bg-card border border-input rounded-lg"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-foreground">Vencimento</span>
                  <input
                    type="date"
                    value={vencimento}
                    onChange={(e) => setVencimento(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 text-sm bg-card border border-input rounded-lg"
                  />
                </label>
              </div>
              <label className="block md:col-span-2">
                <span className="text-xs font-medium text-foreground">
                  Arquivo anexo (simulação local) *
                </span>
                <input
                  type="text"
                  value={arquivoNome}
                  onChange={(e) => setArquivoNome(e.target.value)}
                  className="mt-1 w-full px-3 py-1.5 text-sm bg-card border border-input rounded-lg"
                  required
                />
              </label>
              <label className="md:col-span-2 inline-flex items-center gap-2 text-xs text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={necessitaBaixa}
                  onChange={(e) => setNecessitaBaixa(e.target.checked)}
                />
                <span>Sinalizar que este documento pode exigir baixa/cancelamento no encerramento do contrato</span>
              </label>
            </div>
          </div>
        )}

        <label className="block">
          <span className="text-xs font-medium text-foreground">Observação da execução</span>
          <textarea
            rows={2}
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            placeholder="Registre detalhes da conclusão da obrigação..."
            className="mt-1 w-full px-3 py-2 text-sm border border-input rounded-xl"
          />
        </label>
      </form>
    </Modal>
  );
};
