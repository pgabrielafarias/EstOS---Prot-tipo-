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
  Assinado: 'bom', // D-98: só no termo aditivo (o contrato não tem mais essa situação)
  Vigente: 'bom',
  'Análise de continuidade': 'marca',
  'Aditivo em negociação': 'atencao',
  'Ofício em negociação': 'atencao',
  'Termo aditivo pendente': 'atencao', // D-101: etapa inicial do termo aditivo do reajuste
  'Solicitar encerramento': 'atencao',
  'Planejamento de encerramento': 'atencao', // D-132
  'Em encerramento': 'atencao',
  Encerrado: 'neutro',

  // Situação da proposta encaminhada, conforme o contrato (D-96)
  'Pendente de contrato': 'atencao',
  'Contrato Vigente': 'bom',
  'Contrato Encerrado': 'neutro',
  'Contrato Cancelado': 'neutro',

  // Tramitação do termo aditivo: usa as etapas do contrato (Em análise, Em elaboração, Em análise do
  // cliente, Pendente de assinatura) e Assinado. Elaboração e Análise ficam para registros antigos.
  Elaboração: 'marca',
  Análise: 'marca',

  // Pendência do termo aditivo. A atividade do Comercial, antes também "Aberta", usa Pendente (D-135)
  Aberta: 'atencao',

  // Demandas Jurídicas (D-120, D-121): também usam Pendente, Em análise, Concluída e Cancelada
  'Em tratativa': 'marca',
  Congelada: 'neutro', // D-124: rodada encerrada pela reprovação da minuta

  // Contrato de Suprimentos (D-124): também usa Pendente de análise e Em negociação
  'Aguardando aprovação': 'marca',

  // Reajustes, obrigações e documentos controlados. D-102: reajuste Programado, Próximo do vencimento, Vencido,
  // Reajuste em negociação, Aprovado ou Recusado.
  Programado: 'neutro',
  'Pendente de análise': 'atencao',
  'Reajuste em negociação': 'marca',
  Aprovado: 'bom',
  Recusado: 'urgente',
  'Em análise': 'marca',
  // Formalização do reajuste (D-130): também usa Concluído
  'Aguardando formalização': 'atencao',
  'Aguardando informações': 'atencao', // D-138
  'Aguardando apostilamento': 'atencao',
  'Atualização pendente': 'marca',
  Concluído: 'bom',
  Concluída: 'bom',
  Pendente: 'atencao',
  'Em andamento': 'marca',
  Atrasada: 'urgente',
  Resolvida: 'bom', // pendência do termo aditivo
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
