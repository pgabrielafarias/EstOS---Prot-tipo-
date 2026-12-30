import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Apostilamento, Contract, ContractAdjustment, DadosDoApostilamento } from '../../types/estos';
import { contratoSemAsAlteracoes, linhasDoFormulario } from '../../utils/apostilamento';
import { formatCurrency, formatDateBR, getContractDisplayCode, totaisDoContrato } from '../../utils/formatters';
import { aplicarPercentual, aplicarReajusteNoContrato, comValorFormalizado, formatarTotais } from '../../utils/reajustes';
import { Botao } from '../ui/Botao';
import { CampoNumerico } from '../ui/CampoNumerico';
import { Modal } from '../ui/Modal';

// D-130: cadastro das alterações formalizadas no apostilamento. Abre com o reajuste aprovado (índice, percentual e valores),
// para conferir com o documento recebido. O valor do contrato vem dos itens, como em todo o EstOS: o novo unitário é
// calculado pelo percentual e pode ser ajustado ao que está no documento.
const CAMPO = 'mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl bg-card';
const INDICES = ['IPCA', 'IGP-M', 'INPC'];

export const AlteracoesDoApostilamentoModal: React.FC<{
  contract: Contract;
  processo: ContractAdjustment;
  apostilamento: Apostilamento;
  onClose: () => void;
}> = ({ contract, processo, apostilamento, onClose }) => {
  const { registrarAlteracoesDoApostilamento } = useEstOS();
  const cadastradas = apostilamento.alteracoes;
  const [{ base, reajustadas, iniciais }] = useState(() => {
    const semAlteracoes = contratoSemAsAlteracoes(contract, cadastradas);
    const doFormulario = linhasDoFormulario(semAlteracoes, apostilamento, processo);
    return { base: semAlteracoes, reajustadas: doFormulario.reajustadas, iniciais: doFormulario.linhas };
  });
  const [dados, setDados] = useState<DadosDoApostilamento>({
    numero: cadastradas?.numero ?? '',
    dataDocumento: cadastradas?.dataDocumento ?? '',
    indice: cadastradas?.indice ?? (processo.indice || ''),
    percentual: cadastradas?.percentual ?? processo.percentualAplicado ?? null,
    linhas: iniciais,
    dataInicioEfeitos: cadastradas?.dataInicioEfeitos ?? (processo.dataPrevistaAplicacao || ''),
    demaisCondicoes: cadastradas?.demaisCondicoes ?? '',
  });
  const [erro, setErro] = useState('');

  const alterar = (mudanca: Partial<DadosDoApostilamento>) => {
    setDados((atual) => ({ ...atual, ...mudanca }));
    setErro('');
  };
  // O percentual recalcula as linhas reajustadas pela proposta ou pelo ofício; as demais só mudam se forem editadas
  const alterarPercentual = (percentual: number | null) =>
    alterar({
      percentual,
      ...(percentual === null
        ? {}
        : {
            linhas: dados.linhas.map((l, i) => (reajustadas[i] ? aplicarPercentual([l], percentual, base.itens)[0] : l)),
          }),
    });
  const salvar = () => {
    const falha = registrarAlteracoesDoApostilamento(contract.id, apostilamento.id, dados);
    if (falha) setErro(falha);
    else onClose();
  };

  const depois = aplicarReajusteNoContrato(base, dados.linhas);
  const indices = Array.from(new Set([...INDICES, dados.indice].filter(Boolean)));

  return (
    <Modal
      open
      onClose={onClose}
      title={cadastradas ? 'Corrigir alterações do apostilamento' : 'Cadastrar alterações do apostilamento'}
      subtitle={`${getContractDisplayCode(contract)} · ${apostilamento.identificacao}`}
      size="xl"
      footer={
        <>
          <Botao variante="contorno" onClick={onClose}>
            Cancelar
          </Botao>
          <Botao variante="principal" onClick={salvar}>
            <Check />
            Salvar alterações
          </Botao>
        </>
      }
    >
      <div className="space-y-5 text-xs">
        <p className="text-muted-foreground">
          Os campos vêm do reajuste aprovado: confira com o documento recebido em{' '}
          {formatDateBR(apostilamento.dataRecebimento)} por {apostilamento.responsavelRecebimento}. Ao salvar, o contrato é
          atualizado e abre o encaminhamento aos departamentos; o apostilamento continua em Atualização pendente até o envio.
        </p>
        <section aria-label="Documento" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="block">
            <span className="font-medium text-foreground">Número do apostilamento *</span>
            <input value={dados.numero} onChange={(e) => alterar({ numero: e.target.value })} className={CAMPO} />
          </label>
          <label className="block">
            <span className="font-medium text-foreground">Data do documento *</span>
            <input
              type="date"
              value={dados.dataDocumento}
              onChange={(e) => alterar({ dataDocumento: e.target.value })}
              className={CAMPO}
            />
          </label>
          <label className="block">
            <span className="font-medium text-foreground">Data de recebimento</span>
            <input value={formatDateBR(apostilamento.dataRecebimento)} disabled className={`${CAMPO} opacity-70`} />
          </label>
          <label className="block">
            <span className="font-medium text-foreground">Índice *</span>
            <select value={dados.indice} onChange={(e) => alterar({ indice: e.target.value })} className={CAMPO}>
              <option value="">Selecione</option>
              {indices.map((i) => (
                <option key={i} value={i}>
                  {i}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="font-medium text-foreground">Percentual (%) *</span>
            <CampoNumerico
              value={dados.percentual}
              onValueChange={alterarPercentual}
              formato="decimal"
              casasDecimais={4}
              className={CAMPO}
            />
          </label>
          <label className="block">
            <span className="font-medium text-foreground">Início dos efeitos financeiros *</span>
            <input
              type="date"
              value={dados.dataInicioEfeitos}
              onChange={(e) => alterar({ dataInicioEfeitos: e.target.value })}
              className={CAMPO}
            />
          </label>
        </section>

        <section aria-label="Valores formalizados" className="space-y-2">
          <h3 className="font-medium text-foreground">Valores formalizados</h3>
          <div className="overflow-x-auto rounded-2xl border border-border">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-muted/45 font-semibold whitespace-nowrap text-muted-foreground [&>th]:h-9 [&>th]:px-3">
                  <th>Item</th>
                  <th className="text-right">Valor anterior</th>
                  <th className="text-right">Novo valor</th>
                  <th className="text-right">Novo total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {dados.linhas.map((l, i) => (
                  <tr key={l.itemId || `${l.moeda}-${i}`} className="[&>td]:px-3 [&>td]:py-2">
                    <td className="min-w-40">{l.descricao}</td>
                    <td className="text-right font-mono whitespace-nowrap tabular-nums">
                      {formatCurrency(l.itemId ? l.valorUnitarioAtual ?? 0 : l.valorAtual, l.moeda)}
                    </td>
                    <td className="text-right">
                      <CampoNumerico
                        aria-label={`Novo valor de ${l.descricao}`}
                        value={l.itemId ? l.valorUnitarioProposto : l.valorProposto}
                        onValueChange={(valor) =>
                          alterar({
                            linhas: dados.linhas.map((x, j) => (j === i ? comValorFormalizado(x, valor ?? 0, base.itens) : x)),
                          })
                        }
                        formato="moeda"
                        moeda={l.moeda}
                        min={0}
                        className="w-32 rounded-xl border border-input bg-card px-2.5 py-1.5 text-right font-mono text-xs tabular-nums"
                      />
                    </td>
                    <td className="text-right font-mono font-semibold whitespace-nowrap tabular-nums">
                      {formatCurrency(l.valorProposto, l.moeda)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <dl className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-muted/40 p-4 sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Valor anterior do contrato</dt>
              <dd className="font-mono font-medium text-foreground">{formatarTotais(totaisDoContrato(base))}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Novo valor contratual</dt>
              <dd className="font-mono font-semibold text-foreground">
                {formatarTotais(totaisDoContrato({ ...base, ...depois }))}
              </dd>
            </div>
          </dl>
        </section>

        <label className="block">
          <span className="font-medium text-foreground">Demais informações e condições contratuais alteradas</span>
          <textarea
            value={dados.demaisCondicoes}
            onChange={(e) => alterar({ demaisCondicoes: e.target.value })}
            rows={3}
            className={CAMPO}
          />
        </label>
        {erro && (
          <div className="rounded-xl border border-urgente/30 bg-urgente-suave p-3 text-urgente-forte" role="alert">
            {erro}
          </div>
        )}
      </div>
    </Modal>
  );
};
