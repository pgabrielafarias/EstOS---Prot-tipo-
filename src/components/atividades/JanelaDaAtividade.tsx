import React from 'react';
import { RegistroDaAtividade } from '../../context/EstOSContext';
import { formatDateBR, formatDateTimeBR } from '../../utils/formatters';
import { atividadeEmAberto } from '../../utils/minhasAtividades';
import { Dados } from '../legal/BlocosDaDemanda';
import { ConcluirPendenciaModal, DetalhesDaPendenciaModal } from '../legal/JanelasDaPendencia';
import { ObligationCompleteModal } from '../legal/ObligationCompleteModal';
import { ObrigacaoDeEncerramentoModal } from '../legal/ObrigacaoDeEncerramentoModal';
import { Botao } from '../ui/Botao';
import { ResponsavelDaAtividade } from './AtribuicaoDaAtividade';
import { Modal } from '../ui/Modal';

// D-133: a execução é sempre a do módulo de origem. Aqui só se escolhe a janela dele; não há conclusão genérica. A
// consulta simples aparece quando o registro já foi encerrado ou quando a pessoa não tem acesso à tela de origem.
export const JanelaDaAtividade: React.FC<{ registro: RegistroDaAtividade; onClose: () => void }> = ({ registro, onClose }) => {
  const { atividade: a, contrato, obrigacao, pendencia, encerramento } = registro;
  const aberta = atividadeEmAberto(a);

  if (encerramento && contrato) return <ObrigacaoDeEncerramentoModal contrato={contrato} obrigacao={encerramento} onClose={onClose} />;
  if (obrigacao && aberta) return <ObligationCompleteModal open onClose={onClose} obligation={obrigacao} contrato={contrato} />;
  if (pendencia && contrato) {
    return aberta ? (
      <ConcluirPendenciaModal
        contratoId={contrato.id}
        pendencia={pendencia}
        dados={[
          ['Contrato', <span className="font-mono">{a.referencia}</span>],
          [contrato.tipoParte === 'Cliente' ? 'Cliente' : 'Fornecedor', a.detalheDaReferencia],
          ['Registrada por', `${pendencia.usuario} · ${formatDateTimeBR(pendencia.data)}`],
          ['Prazo de resposta', formatDateBR(pendencia.prazoResposta || '')],
          ['Responsável', <ResponsavelDaAtividade chave={a.chave} detalhe />],
        ]}
        onClose={onClose}
      />
    ) : (
      <DetalhesDaPendenciaModal pendencia={pendencia} onClose={onClose} />
    );
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={a.descricao}
      subtitle={`${a.origem} · ${a.referencia}`}
      size="md"
      footer={
        <Botao variante="contorno" onClick={onClose}>
          Fechar
        </Botao>
      }
    >
      <div className="space-y-4">
        <Dados
          itens={[
            ['Referência', [a.referencia, a.detalheDaReferencia].filter(Boolean).join(' · ')],
            ['Responsável', <ResponsavelDaAtividade chave={a.chave} nome={a.responsavel} detalhe />],
            ['Prazo', formatDateBR(a.prazo || '')],
            ['Situação', a.situacao],
            ...(a.prioridade ? ([['Prioridade', a.prioridade]] as Array<[string, React.ReactNode]>) : []),
            ...(a.detalhe ? ([['Detalhes', a.detalhe]] as Array<[string, React.ReactNode]>) : []),
            ...(obrigacao?.dataConclusao ? ([['Conclusão', formatDateBR(obrigacao.dataConclusao)]] as Array<[string, React.ReactNode]>) : []),
            ...(obrigacao?.observacao ? ([['Observação', obrigacao.observacao]] as Array<[string, React.ReactNode]>) : []),
          ]}
        />
        {aberta && (
          <p className="text-xs text-muted-foreground">
            O tratamento é feito em {a.origem}, por quem tem acesso a essa tela. Procure quem registrou para informar o que falta.
          </p>
        )}
      </div>
    </Modal>
  );
};
