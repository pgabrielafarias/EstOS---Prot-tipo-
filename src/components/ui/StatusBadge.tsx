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
  'Necessário reavaliação': 'atencao',
  Cancelada: 'neutro',
  Aprovada: 'bom',
  Recusada: 'urgente',
  Expirada: 'urgente', // D-90: validade encerrada sem aprovação

  // Contratos
  'Solicitação pendente': 'atencao',
  'Informações pendentes': 'atencao',
  Congelado: 'neutro',
  'Em análise do cliente': 'marca',
  'Pendente de assinatura': 'atencao',
  Assinado: 'bom',
  Vigente: 'bom',
  'Análise de continuidade': 'marca',
  'Negociação do aditivo': 'atencao',
  'Aditivo em negociação': 'atencao',
  'Ofício em negociação': 'atencao',
  'Solicitar encerramento': 'atencao',
  'Em encerramento': 'atencao',
  Encerrado: 'neutro',

  // Situação do contrato vista no CRM, ao lado da situação comercial da proposta
  'Contrato Pendente': 'atencao',
  'Contrato Vigente': 'bom',
  'Contrato Encerrado': 'neutro',
  'Contrato Cancelado': 'neutro',

  // Tramitação do termo aditivo (Pendente, Pendente de assinatura e Assinado já estão acima/abaixo)
  Elaboração: 'marca',
  Análise: 'marca',

  // Atividades do Comercial: aberta em amarelo, concluída em verde
  Aberta: 'atencao',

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
  Cancelado: 'neutro',
  Substituído: 'neutro',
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
