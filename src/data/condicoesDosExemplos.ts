import { CommercialItem, Contract, ModalidadeDeFaturamento, Proposal } from '../types/estos';
import { comModalidadeInferida } from '../utils/parcelasDePagamento';
import { propostasResolvidas } from '../utils/propostasVinculadas';
import { sincronizarComPropostas } from '../utils/cronogramaDoContrato';

// D-91: condições estruturadas das propostas de exemplo, convertidas dos textos de cada uma (decisão de
// 17/12/2026: "Manter e converter exemplos"). Os textos continuam gravados na proposta. Só entra o que o
// texto informa: o que ele não diz (ex.: marco da garantia "12 meses") fica em branco para o Comercial.
// A PROP-2026-0139 (Recusada) não tem conversão: seus textos ("A combinar", "90 dias") não definem os campos.

interface CondicoesDoExemplo {
  proposta: Partial<
    Pick<Proposal, 'parcelasPagamento' | 'vencimento' | 'periodicidadeFaturamento' | 'eventoInicioFaturamento'>
  >;
  itens: Record<string, Pick<CommercialItem, 'etapas' | 'garantia'>>;
}

export const CONDICOES_DOS_EXEMPLOS: Record<string, CondicoesDoExemplo> = {
  // PROP-2026-0148: "30% na assinatura, 40% na entrega dos equipamentos, 30% após comissionamento";
  // "45 dias corridos após assinatura do contrato"; "12 meses de garantia integral contra defeitos de fabricação"
  'prop-1': {
    proposta: {
      parcelasPagamento: [
        { id: 'pp-ex1-1', tipoValor: 'Percentual', percentual: 30, evento: 'Assinatura do contrato' },
        { id: 'pp-ex1-2', tipoValor: 'Percentual', percentual: 40, evento: 'Entrega do equipamento' },
        { id: 'pp-ex1-3', tipoValor: 'Percentual', percentual: 30, evento: 'Comissionamento' },
      ],
    },
    itens: {
      'pi-1': {
        etapas: [
          { id: 'et-ex1-1', tipo: 'Entrega', definicao: 'Definida', duracao: 45, unidade: 'dias corridos', marco: 'Assinatura do contrato' },
        ],
        garantia: {
          definicao: 'Definida',
          duracao: 12,
          unidade: 'meses',
          condicaoComplementar: 'Garantia integral contra defeitos de fabricação.',
        },
      },
    },
  },
  // PROP-2026-0162: "Equipamentos em 30 dias após entrega; serviços faturados mensalmente";
  // "Parcela única equipamentos + 12 parcelas mensais serviços"; "20 dias corridos"; "12 meses on-site"
  'prop-2': {
    proposta: {
      parcelasPagamento: [
        {
          id: 'pp-ex2-1',
          tipoValor: 'Valor fixo',
          valor: 136800,
          moeda: 'BRL',
          evento: 'Entrega do equipamento',
          vencimentoDias: 30,
          vencimentoUnidade: 'dias corridos',
          vencimentoReferencia: 'Outro evento',
          vencimentoReferenciaOutra: 'a entrega dos equipamentos',
        },
        { id: 'pp-ex2-2', tipoValor: 'Valor fixo', valor: 175200, moeda: 'BRL' },
      ],
      periodicidadeFaturamento: 'Mensal',
    },
    itens: {
      'pi-4': {
        etapas: [{ id: 'et-ex2-1', tipo: 'Entrega', definicao: 'Definida', duracao: 20, unidade: 'dias corridos' }],
        garantia: { definicao: 'Definida', duracao: 12, unidade: 'meses', condicaoComplementar: 'On-site.' },
      },
      'pi-5': {
        etapas: [{ id: 'et-ex2-2', tipo: 'Operação', definicao: 'Definida', duracao: 12, unidade: 'meses' }],
      },
    },
  },
  // PROP-2026-0170: "Faturamento mensal com vencimento em 30 dias"
  'prop-3': {
    proposta: {
      vencimento: { dias: 30, unidade: 'dias corridos', referencia: 'Faturamento' },
      periodicidadeFaturamento: 'Mensal',
    },
    itens: {},
  },
  // PROP-2026-0155: "Boleto mensal com 15 dias após emissão da NF"; "15 dias úteis após assinatura";
  // "Locação por 12 meses de 2 módulos Seabox"
  'prop-4': {
    proposta: {
      vencimento: {
        dias: 15,
        unidade: 'dias corridos',
        referencia: 'Emissão da nota fiscal',
        condicaoEspecifica: 'Pagamento por boleto.',
      },
      periodicidadeFaturamento: 'Mensal',
    },
    itens: {
      'pi-8': {
        etapas: [
          { id: 'et-ex4-1', tipo: 'Entrega', definicao: 'Definida', duracao: 15, unidade: 'dias úteis', marco: 'Assinatura do contrato' },
          { id: 'et-ex4-2', tipo: 'Locação', definicao: 'Definida', duracao: 12, unidade: 'meses', unidadePeriodoMinimo: 'meses' },
        ],
      },
    },
  },
};

const temEstrutura = (p: Proposal): boolean =>
  Boolean(p.parcelasPagamento || p.vencimento) || p.itens.some((i) => i.etapas || i.garantia);

// Aplica a conversão só a propostas de exemplo ainda sem nenhum dado estruturado (não sobrescreve nada).
export const completarPropostasDeExemplo = (proposals: Proposal[]): Proposal[] =>
  proposals.map((p) => {
    const conversao = CONDICOES_DOS_EXEMPLOS[p.id];
    if (!conversao || temEstrutura(p)) return p;
    return {
      ...p,
      ...conversao.proposta,
      itens: p.itens.map((it) => (conversao.itens[it.id] ? { ...it, ...conversao.itens[it.id] } : it)),
    };
  });

// D-93: exceção à inferência da modalidade (decisão de 17/12/2026). A PROP-2026-0162 tem parcelas que fecham o
// total dos itens (equipamentos + serviços) e periodicidade "Mensal": fica Parcelado, como hoje, e a periodicidade
// antiga aparece como texto anterior (converter os serviços para recorrente contaria o serviço duas vezes).
const MODALIDADE_DOS_EXEMPLOS: Record<string, ModalidadeDeFaturamento> = { 'prop-2': 'Parcelado' };

// D-93: propostas (e versões guardadas) sem modalidade recebem a modalidade inferida dos dados que já têm.
// Propostas com modalidade não são alteradas.
export const completarModalidades = (proposals: Proposal[]): Proposal[] =>
  proposals.map((p) => {
    const forcada = MODALIDADE_DOS_EXEMPLOS[p.id];
    const atual = comModalidadeInferida(p, forcada);
    const versoes = p.versoes.map((v) =>
      v.dados && !v.dados.modalidadeFaturamento ? { ...v, dados: comModalidadeInferida(v.dados, forcada) } : v
    );
    const versoesMudaram = versoes.some((v, i) => v !== p.versoes[i]);
    return atual === p && !versoesMudaram ? p : { ...atual, versoes };
  });

// Contratos com propostas vinculadas e ainda sem cronograma/parcelas recebem os da proposta (D-91).
export const completarContratosComPropostas = (contracts: Contract[], proposals: Proposal[], agora: string): Contract[] =>
  contracts.map((c) => {
    if (c.cronograma !== undefined || c.parcelasPagamento !== undefined) return c;
    const propostas = propostasResolvidas(c, proposals);
    if (propostas.length === 0) return c;
    return { ...c, ...sincronizarComPropostas(c, propostas, 'EstOS (atualização do protótipo)', agora) };
  });
