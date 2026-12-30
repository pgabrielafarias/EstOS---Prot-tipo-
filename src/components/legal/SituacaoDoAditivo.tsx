import React from 'react';
import { ContractAddendum } from '../../types/estos';
import { aditivoSemEncaminhamento } from '../../utils/encaminhamentoAosDepartamentos';
import { formatDateBR, formatDateTimeBR } from '../../utils/formatters';
import {
  aditivoFinalizado,
  encaminhamentoDoAditivo,
  responsabilidadeDoAditivo,
  ResponsabilidadeDoAditivo,
} from '../../utils/situacoesDoContrato';
import { Selo, TomDoSelo } from '../ui/Selo';
import { StatusBadge } from '../ui/StatusBadge';

// D-112: identificação do termo aditivo em todas as telas. Situação e responsabilidade são separadas: enquanto ninguém
// assume, o termo registrado mostra só o selo de responsabilidade; assumido, mostra a situação do ciclo de vida.

const TOM: Record<ResponsabilidadeDoAditivo, TomDoSelo> = {
  'Aguardando decisão de encaminhamento': 'atencao',
  'Não encaminhado': 'neutro',
  'Aguardando assunção': 'atencao',
  'Com responsável': 'marca',
};

export const SituacaoDoAditivo: React.FC<{ aditivo: ContractAddendum }> = ({ aditivo }) => {
  const responsabilidade = responsabilidadeDoAditivo(aditivo);
  const naoIniciado = aditivo.situacaoFormalizacao === 'Termo aditivo pendente';
  const semResponsavel = responsabilidade !== 'Com responsável' && !aditivoFinalizado(aditivo);
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {!(semResponsavel && naoIniciado) && <StatusBadge status={aditivo.situacaoFormalizacao} />}
      {semResponsavel && aditivo.situacaoFormalizacao !== 'Pendente de assinatura' && (
        <Selo tom={TOM[responsabilidade]}>{responsabilidade}</Selo>
      )}
      {/* D-130: a situação final não muda; falta só comunicar os departamentos */}
      {aditivoSemEncaminhamento(aditivo) && <Selo tom="atencao">Encaminhamento aos departamentos pendente</Selo>}
    </span>
  );
};

export const textoDoResponsavel = (a: ContractAddendum): string =>
  a.assumidoPor
    ? `${a.assumidoPor}${a.dataAssuncao ? ` · assumido em ${formatDateTimeBR(a.dataAssuncao)}` : ''}`
    : 'sem responsável';

export const textoDoEncaminhamento = (a: ContractAddendum): string => {
  const decisao = encaminhamentoDoAditivo(a);
  return `${decisao}${a.dataEncaminhamento && decisao === 'Encaminhado' ? ` em ${formatDateBR(a.dataEncaminhamento)}` : ''}`;
};
