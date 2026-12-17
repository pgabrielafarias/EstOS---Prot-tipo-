import { PrazosDoItem } from '../types/estos';

// Prazos de cada item da proposta (D-88), na ordem em que aparecem no cadastro e nas consultas.
export const CAMPOS_DE_PRAZO: Array<{ campo: keyof PrazosDoItem; rotulo: string }> = [
  { campo: 'execucao', rotulo: 'Execução' },
  { campo: 'entrega', rotulo: 'Entrega' },
  { campo: 'mobilizacao', rotulo: 'Mobilização' },
  { campo: 'instalacao', rotulo: 'Instalação' },
  { campo: 'treinamento', rotulo: 'Treinamento' },
  { campo: 'outros', rotulo: 'Outros prazos' },
];

// Prazos informados (sem os vazios), para exibir só o que foi cadastrado.
export const prazosInformados = (prazos?: PrazosDoItem): Array<{ rotulo: string; valor: string }> =>
  CAMPOS_DE_PRAZO.map(({ campo, rotulo }) => ({ rotulo, valor: (prazos?.[campo] || '').trim() })).filter(
    (p) => p.valor !== ''
  );

// Guarda só os prazos preenchidos; sem nenhum, o item fica sem prazos.
export const limparPrazos = (prazos?: PrazosDoItem): PrazosDoItem | undefined => {
  const preenchidos = CAMPOS_DE_PRAZO.filter(({ campo }) => (prazos?.[campo] || '').trim() !== '');
  if (preenchidos.length === 0) return undefined;
  return Object.fromEntries(preenchidos.map(({ campo }) => [campo, prazos![campo]!.trim()])) as PrazosDoItem;
};
