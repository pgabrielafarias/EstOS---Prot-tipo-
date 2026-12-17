import { HistoryLog, Proposal, ProposalStatus } from '../types/estos';
import { hojeLocal } from './formatters';

// Validade da proposta comercial (D-90).
// A proposta já enviada ao cliente (situação Enviada ou Em negociação na versão atual) que passa da data de
// Validade sem ser aprovada vira "Expirada" automaticamente, sem ação do Comercial. A data de Validade do cadastro
// é o último dia válido: a proposta expira no dia seguinte. Se a validade for prorrogada para hoje ou depois,
// a proposta volta à situação que tinha antes de expirar.

export const SITUACOES_QUE_EXPIRAM: ProposalStatus[] = ['Enviada', 'Em negociação'];

export const USUARIO_DA_VERIFICACAO = 'EstOS (verificação automática)';

export const validadeEncerrada = (p: Pick<Proposal, 'validade'>, hoje: string = hojeLocal()): boolean =>
  Boolean(p.validade) && hoje > p.validade;

// Último registro de envio da versão atual no histórico: o botão "Registrar envio" ou o "Envio registrado"
// (este, sem versão no texto, só conta enquanto a proposta tem uma única versão).
export const registroDeEnvio = (p: Pick<Proposal, 'versao' | 'versoes' | 'historico'>): HistoryLog | undefined =>
  p.historico.find(
    (h) => h.acao === `Situação alterada para Enviada (${p.versao})` || (h.acao.startsWith('Envio registrado') && (h.acao.includes(p.versao) || p.versoes.length <= 1))
  );

const agora = (): string => {
  const d = new Date();
  return `${hojeLocal()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const comSituacao = (p: Proposal, situacao: ProposalStatus): Proposal['versoes'] =>
  p.versoes.map((v) => (v.versao === p.versao ? { ...v, situacao } : v));

// Aplica a regra a todas as propostas. Devolve a mesma lista quando nada muda.
export const aplicarValidadeDasPropostas = (proposals: Proposal[], hoje: string = hojeLocal()): Proposal[] => {
  let mudou = false;
  const resultado = proposals.map((p) => {
    if (SITUACOES_QUE_EXPIRAM.includes(p.situacao) && validadeEncerrada(p, hoje)) {
      mudou = true;
      const em = agora();
      return {
        ...p,
        situacao: 'Expirada' as ProposalStatus,
        versoes: comSituacao(p, 'Expirada'),
        expiracao: { em, validadeEncerrada: p.validade, situacaoAnterior: p.situacao, versao: p.versao },
        historico: [
          {
            id: `hp-exp-${p.id}-${Date.now()}`,
            data: em,
            usuario: USUARIO_DA_VERIFICACAO,
            acao: `Situação alterada para Expirada (${p.versao})`,
            detalhe: `Validade encerrada em ${p.validade.split('-').reverse().join('/')} sem aprovação do cliente. Situação anterior: ${p.situacao}.`,
          },
          ...p.historico,
        ],
      };
    }
    if (p.situacao === 'Expirada' && !validadeEncerrada(p, hoje)) {
      mudou = true;
      const volta = p.expiracao?.situacaoAnterior || 'Enviada';
      return {
        ...p,
        situacao: volta,
        versoes: comSituacao(p, volta),
        expiracao: undefined,
        historico: [
          {
            id: `hp-exp-${p.id}-${Date.now()}`,
            data: agora(),
            usuario: USUARIO_DA_VERIFICACAO,
            acao: `Situação alterada para ${volta} (${p.versao})`,
            detalhe: `Validade prorrogada até ${p.validade.split('-').reverse().join('/')}: a proposta deixa de estar expirada.`,
          },
          ...p.historico,
        ],
      };
    }
    return p;
  });
  return mudou ? resultado : proposals;
};
