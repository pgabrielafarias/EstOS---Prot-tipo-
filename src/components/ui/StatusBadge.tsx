import React from 'react';
import { Selo, TomDoSelo } from './Selo';

// Situação do protótipo -> tom do selo do Design estOS. O significado de cor de
// cada situação é o mesmo de antes (verde -> bom, âmbar -> atenção,
// vermelho -> urgente, azul -> marca, cinza -> neutro).
const TOM_DA_SITUACAO: Record<string, TomDoSelo> = {
  // Cadastros
  Ativo: 'bom',
  Inativo: 'neutro',
  'Em prospecção': 'marca',

  // Propostas
  Rascunho: 'neutro',
  'Em elaboração': 'marca',
  Enviada: 'marca',
  'Em negociação': 'atencao',
  Aprovada: 'bom',
  Recusada: 'urgente',

  // Contratos
  'Solicitação pendente': 'atencao',
  'Pendente de assinatura': 'atencao',
  Vigente: 'bom',
  'Em encerramento': 'atencao',
  Encerrado: 'neutro',

  // Reajustes, obrigações e documentos controlados
  Programado: 'neutro',
  'Pendente de análise': 'atencao',
  'Em análise': 'marca',
  'Em formalização': 'marca',
  Concluído: 'bom',
  Concluída: 'bom',
  Pendente: 'atencao',
  'Em andamento': 'marca',
  Atrasada: 'urgente',
  'Próximo do vencimento': 'atencao',
  Vencido: 'urgente',
  'Pendente de atualização': 'atencao',
  Baixado: 'neutro',
  Cancelado: 'urgente',
  'Não aplicável': 'neutro',

  // Decisões de continuidade
  Formalizado: 'bom',
  'Em assinatura': 'atencao',
  'Novo contrato': 'marca',
  'Termo aditivo': 'marca',
  Encerramento: 'atencao',
};

export const tomDaSituacao = (status: string): TomDoSelo => TOM_DA_SITUACAO[status] ?? 'neutro';

export const StatusBadge: React.FC<{ status: string; className?: string }> = ({ status, className = '' }) => (
  <Selo tom={tomDaSituacao(status)} className={className}>
    {status}
  </Selo>
);
