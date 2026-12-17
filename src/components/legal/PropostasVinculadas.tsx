import React from 'react';
import { ChevronDown, ExternalLink, X } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Proposal } from '../../types/estos';
import {
  formatarTotaisPorMoeda,
  formatCurrency,
  formatDateBR,
  moedaDoItem,
  temMoedaEstrangeira,
  totaisPorMoeda,
} from '../../utils/formatters';
import { coligadasDosItens, vendaDoItem } from '../../utils/custosDaProposta';
import { prazosInformados } from '../../utils/prazosDoItem';
import { totaisDasPropostas } from '../../utils/propostasVinculadas';

const NAO_INFORMADO = 'Não informado';

const Campo: React.FC<{ rotulo: string; children: React.ReactNode; largo?: boolean }> = ({ rotulo, children, largo }) => (
  <div className={largo ? 'sm:col-span-2 lg:col-span-3' : undefined}>
    <dt className="text-muted-foreground">{rotulo}</dt>
    <dd className="font-medium text-foreground mt-0.5">{children}</dd>
  </div>
);

const texto = (valor?: string) => (valor && valor.trim() ? valor : NAO_INFORMADO);
const meses = (valor?: number) => (valor != null ? `${valor} ${valor === 1 ? 'mês' : 'meses'}` : NAO_INFORMADO);

interface PropostasVinculadasProps {
  // Propostas já na versão vinculada ao contrato, na ordem do vínculo
  propostas: Proposal[];
  // Cadastro: remove só o vínculo (a proposta continua no CRM)
  onRemover?: (propostaId: string) => void;
  remocaoBloqueada?: string; // motivo, quando nenhuma proposta pode ser removida agora
  // Página do contrato: abre a proposta no CRM
  onAbrir?: (propostaId: string) => void;
  abertas?: boolean; // blocos começam abertos
}

// Blocos "Propostas comerciais vinculadas" (D-88): um bloco por proposta, que abre e fecha, sem misturar
// itens, valores, coligadas e condições de propostas diferentes. Os dados são lidos da própria proposta.
export const PropostasVinculadas: React.FC<PropostasVinculadasProps> = ({
  propostas,
  onRemover,
  remocaoBloqueada,
  onAbrir,
  abertas = false,
}) => {
  const { clients, opportunities } = useEstOS();
  if (propostas.length === 0) return null;
  const consolidado = totaisDasPropostas(propostas);

  return (
    <div className="space-y-2">
      {propostas.map((p) => {
        const cliente = clients.find((c) => c.id === p.clienteId);
        const oportunidade = opportunities.find((o) => o.id === p.oportunidadeId);
        const totais = totaisPorMoeda(p.itens, p.descontoGeralPercentual);
        const coligadas = coligadasDosItens(p.itens, p.empresaFornecedora).map((g) => g.coligada);
        return (
          <details key={p.id} open={abertas} className="group bg-card border border-border rounded-xl">
            <summary className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-xs cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden">
              <ChevronDown className="w-3.5 h-3.5 text-muted-foreground transition-transform -rotate-90 group-open:rotate-0" />
              <span className="font-semibold text-foreground">
                Proposta <span className="font-mono">{p.numero}</span> — {p.versao}
              </span>
              <span className="text-muted-foreground truncate max-w-[22rem]" title={p.titulo}>
                {p.titulo}
              </span>
              <span className="ml-auto font-mono font-semibold text-foreground tabular-nums">
                {formatarTotaisPorMoeda(totais)}
              </span>
              {onAbrir && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    onAbrir(p.id);
                  }}
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  <span>Abrir proposta</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              )}
              {onRemover && (
                <button
                  type="button"
                  disabled={Boolean(remocaoBloqueada)}
                  title={remocaoBloqueada || 'Remover só o vínculo; a proposta continua no CRM'}
                  onClick={(e) => {
                    e.preventDefault();
                    onRemover(p.id);
                  }}
                  className="inline-flex items-center gap-1 font-medium text-muted-foreground hover:text-urgente disabled:opacity-50 disabled:hover:text-muted-foreground"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Remover vínculo</span>
                </button>
              )}
            </summary>

            <div className="px-3 pb-3 space-y-3 border-t border-border pt-3">
              <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <Campo rotulo="Cliente">{cliente?.razaoSocial || cliente?.nomeFantasia || NAO_INFORMADO}</Campo>
                <Campo rotulo="Empresa representante">{p.empresaFornecedora}</Campo>
                <Campo rotulo="Coligadas dos itens">{coligadas.length > 0 ? coligadas.join(', ') : NAO_INFORMADO}</Campo>
                <Campo rotulo="Oportunidade">
                  <span className="font-mono">{oportunidade?.codigo || NAO_INFORMADO}</span>
                </Campo>
                <Campo rotulo="Responsável comercial">{texto(p.responsavelComercial)}</Campo>
                <Campo rotulo="Valor total da proposta">
                  <span className="font-mono tabular-nums">{formatarTotaisPorMoeda(totais)}</span>
                </Campo>
              </dl>

              <div className="overflow-x-auto border border-border rounded-lg">
                <table className="tabela w-full text-left border-collapse text-xs">
                  <thead>
                    <tr>
                      <th className="py-2 px-3">Tipo</th>
                      <th className="py-2 px-3">Item de escopo</th>
                      <th className="py-2 px-3">Coligada</th>
                      <th className="py-2 px-3 text-right">Qtd</th>
                      <th className="py-2 px-3">UN</th>
                      <th className="py-2 px-3">Moeda</th>
                      <th className="py-2 px-3 text-right">Valor unitário</th>
                      <th className="py-2 px-3 text-right">Desc.</th>
                      <th className="py-2 px-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {p.itens.map((it) => {
                      const moeda = moedaDoItem(it);
                      const prazos = prazosInformados(it.prazos);
                      return (
                        <tr key={it.id}>
                          <td className="py-2 px-3 text-foreground">{it.categoria}</td>
                          <td className="py-2 px-3">
                            <div className="font-medium text-foreground">{it.descricao}</div>
                            <div className="text-muted-foreground">
                              Prazos: {prazos.length > 0 ? prazos.map((pz) => `${pz.rotulo} ${pz.valor}`).join(' · ') : NAO_INFORMADO}
                            </div>
                          </td>
                          <td className="py-2 px-3 text-foreground">{it.coligada ?? p.empresaFornecedora}</td>
                          <td className="py-2 px-3 text-right tabular-nums">{it.quantidade}</td>
                          <td className="py-2 px-3 text-muted-foreground">{it.unidade}</td>
                          <td className="py-2 px-3 text-foreground">{moeda}</td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">{formatCurrency(it.valorUnitario, moeda)}</td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">{it.descontoPercentual}%</td>
                          <td className="py-2 px-3 text-right font-mono font-semibold text-foreground tabular-nums">
                            {formatCurrency(vendaDoItem(it), moeda)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <Campo rotulo="Modelo de precificação">{texto(p.modeloPrecificacao)}</Campo>
                <Campo rotulo="Desconto geral">{`${p.descontoGeralPercentual || 0}%`}</Campo>
                <Campo rotulo="Condições de pagamento">{texto(p.condicoesPagamento)}</Campo>
                <Campo rotulo="Parcelas">{texto(p.parcelas)}</Campo>
                <Campo rotulo="Vencimento do pagamento">{texto(p.vencimentoPagamento)}</Campo>
                <Campo rotulo="Data do primeiro faturamento">
                  {p.dataPrimeiroFaturamento ? formatDateBR(p.dataPrimeiroFaturamento) : NAO_INFORMADO}
                </Campo>
                <Campo rotulo="Periodicidade de faturamento">{texto(p.periodicidadeFaturamento)}</Campo>
                <Campo rotulo="Prazo de vigência">{meses(p.prazoVigenciaMeses)}</Campo>
                <Campo rotulo="Período mínimo de vigência">{meses(p.periodoMinimoVigenciaMeses)}</Campo>
                <Campo rotulo="Prazos de entrega">{texto(p.prazosEntrega)}</Campo>
                <Campo rotulo="Garantias">{texto(p.garantias)}</Campo>
                <Campo rotulo="Condições específicas">{texto(p.condicoesEspecificas)}</Campo>
                <Campo rotulo="Signatários indicados" largo>
                  {p.signatarios && p.signatarios.length > 0
                    ? p.signatarios.map((s) => `${s.nome} (${s.cargo || 'cargo não informado'})`).join(' · ')
                    : NAO_INFORMADO}
                </Campo>
              </dl>
            </div>
          </details>
        );
      })}

      {propostas.length > 1 && (
        <div className="text-xs text-muted-foreground">
          {temMoedaEstrangeira(consolidado) ? 'Totais por moeda, sem conversão (informativo):' : 'Total de referência (informativo):'}{' '}
          <span className="font-mono font-semibold text-foreground tabular-nums">{formatarTotaisPorMoeda(consolidado)}</span>
          <span> · os valores de cada proposta continuam valendo individualmente.</span>
        </div>
      )}
    </div>
  );
};
