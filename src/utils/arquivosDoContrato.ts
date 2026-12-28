import type { ContractPartyType } from '../types/estos';

// D-91: categorias dos arquivos do contrato (cadastro e aba Arquivos do contrato)
const CATEGORIAS_DE_ARQUIVO = [
  'Proposta comercial aprovada',
  'Minuta enviada pelo cliente',
  'Minuta elaborada pelo Jurídico',
  'Contrato assinado',
  'Aditivos',
  'Anexos complementares',
];

// D-119: documentos anexados no pré-cadastro do contrato de cliente
export const CATEGORIAS_DO_PRE_CADASTRO = [
  'Minuta enviada pelo cliente',
  'Documentos do Comercial',
  'Documentos societários',
  'Procurações',
  'Anexos complementares',
];

// D-109: no contrato de fornecedor, a minuta recebida é a do fornecedor
export const categoriasDeArquivo = (tipoParte: ContractPartyType): string[] =>
  tipoParte === 'Fornecedor'
    ? CATEGORIAS_DE_ARQUIVO.map((c) => (c === 'Minuta enviada pelo cliente' ? 'Minuta enviada pelo fornecedor' : c))
    : Array.from(new Set([...CATEGORIAS_DE_ARQUIVO.slice(0, -1), ...CATEGORIAS_DO_PRE_CADASTRO]));
