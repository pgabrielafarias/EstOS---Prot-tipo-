import { CommercialItem, Contract, GroupCompany, Proposal, PropostaVinculada, TotalPorMoeda } from '../types/estos';
import { coligadasDosItens, copiarItens } from './custosDaProposta';
import { MOEDAS, totaisPorMoeda } from './formatters';

// Propostas comerciais vinculadas ao contrato de cliente (D-88). Contratos gravados antes da lista
// são lidos como uma única proposta vinculada (a de origem), sem alterar os dados guardados.
export const propostasDoContrato = (
  c: Pick<
    Contract,
    'propostasVinculadas' | 'propostaOrigemId' | 'propostaVersaoAprovada' | 'dataEncaminhamento' | 'responsavelEncaminhamento'
  >
): PropostaVinculada[] => {
  if (c.propostasVinculadas) return c.propostasVinculadas;
  if (!c.propostaOrigemId) return [];
  return [
    {
      propostaId: c.propostaOrigemId,
      versao: c.propostaVersaoAprovada || '',
      vinculadaEm: c.dataEncaminhamento || '',
      vinculadaPor: c.responsavelEncaminhamento || '',
    },
  ];
};

export const contratoTemProposta = (c: Contract, propostaId: string): boolean =>
  propostasDoContrato(c).some((v) => v.propostaId === propostaId);

// Campos de compatibilidade: propostaOrigemId e propostaVersaoAprovada seguem a primeira proposta da lista.
export const camposDeOrigem = (lista: PropostaVinculada[]) => ({
  propostasVinculadas: lista,
  propostaOrigemId: lista[0]?.propostaId,
  propostaVersaoAprovada: lista[0]?.versao,
});

// Dados da proposta na versão vinculada. A versão atual vem da própria proposta; versões anteriores,
// dos dados guardados no histórico de versões. Sem dados guardados, usa a proposta como está.
export const propostaNaVersao = (p: Proposal, versao?: string): Proposal => {
  if (!versao || versao === p.versao) return p;
  const dados = p.versoes.find((v) => v.versao === versao)?.dados;
  // D-93: versões guardadas antes da modalidade não herdam a modalidade nem a cobrança recorrente atuais
  return dados ? { ...p, modalidadeFaturamento: undefined, faturamentoRecorrente: undefined, ...dados, versao } : p;
};

// Itens da proposta para o contrato: cópia com coligada e moeda definidas, marcados com a proposta.
export const itensParaOContrato = (p: Proposal): CommercialItem[] =>
  copiarItens(p.itens, p.empresaFornecedora).map((it) => ({ ...it, propostaOrigemId: p.id }));

// Totais por moeda de várias propostas: cada uma com o próprio desconto geral, somadas só dentro da mesma moeda.
export const totaisDasPropostas = (propostas: Proposal[]): TotalPorMoeda[] => {
  const totais = propostas.flatMap((p) => totaisPorMoeda(p.itens, p.descontoGeralPercentual));
  return MOEDAS.map((m) => m.codigo)
    .filter((moeda) => totais.some((t) => t.moeda === moeda))
    .map((moeda) => ({
      moeda,
      total: totais.filter((t) => t.moeda === moeda).reduce((acc, t) => acc + t.total, 0),
    }));
};

// Empresas representantes das propostas vinculadas, sem repetir, na ordem das propostas.
export const empresasDasPropostas = (propostas: Proposal[]): GroupCompany[] =>
  Array.from(new Set(propostas.map((p) => p.empresaFornecedora)));

// Propostas vinculadas resolvidas na versão vinculada (as que não existem mais no CRM ficam de fora).
export const propostasResolvidas = (c: Contract, proposals: Proposal[]): Proposal[] =>
  propostasDoContrato(c)
    .map((v) => {
      const p = proposals.find((x) => x.id === v.propostaId);
      return p ? propostaNaVersao(p, v.versao) : undefined;
    })
    .filter((p): p is Proposal => Boolean(p));

// Empresas do contrato (registro e Gestão de Contratos, D-97). Representantes: as empresas das propostas
// vinculadas, sem repetir; sem proposta, a empresa do contrato. Coligadas: as dos itens, sem repetir e sem
// as representantes; itens antigos sem coligada contam como da empresa do contrato.
export const empresasVinculadasDoContrato = (
  c: Contract,
  proposals: Proposal[]
): { representantes: GroupCompany[]; coligadas: GroupCompany[] } => {
  const propostas = propostasResolvidas(c, proposals);
  const representantes = propostas.length > 0 ? empresasDasPropostas(propostas) : [c.empresaGrupo];
  const coligadas = coligadasDosItens(c.itens, c.empresaGrupo)
    .map((g) => g.coligada)
    .filter((coligada) => !representantes.includes(coligada));
  return { representantes, coligadas };
};

// Proposta em renegociação no congelamento aberto. Congelamentos anteriores à D-88 usam a de origem.
export const propostaEmRenegociacao = (c: Pick<Contract, 'congelamentos' | 'propostaOrigemId'>): string | undefined => {
  const aberto = (c.congelamentos || []).find((p) => !p.fim);
  return aberto?.propostaId ?? c.propostaOrigemId;
};
