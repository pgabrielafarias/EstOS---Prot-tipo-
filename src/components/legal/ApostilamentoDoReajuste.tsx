import React, { useState } from 'react';
import { FileCheck2, FilePen, Send } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Apostilamento, Contract, ContractAdjustment } from '../../types/estos';
import {
  documentosDoApostilamento,
  ETAPAS_DO_APOSTILAMENTO,
  podeCadastrarAlteracoes,
  podeEncaminharApostilamento,
} from '../../utils/apostilamento';
import { formatDateBR, formatDateTimeBR } from '../../utils/formatters';
import { formatarTotais } from '../../utils/reajustes';
import { Botao } from '../ui/Botao';
import { CaminhoDeEtapas } from '../ui/CaminhoDeEtapas';
import { StatusBadge } from '../ui/StatusBadge';
import { AlteracoesDoApostilamentoModal } from './AlteracoesDoApostilamentoModal';
import { Dados } from './BlocosDaDemanda';
import { LinhaDoDocumento } from './DocumentoSimulado';
import { VerEncaminhamento } from './EncaminhamentosDoContrato';
import { RecebimentoDoApostilamentoModal } from './RecebimentoDoApostilamentoModal';

// D-130: apostilamento do reajuste aprovado, conduzido na aba Reajustes, junto da proposta ou do ofício de origem. Não há
// ação de concluir: a situação Concluído vem só do envio do encaminhamento aos departamentos.

const ORIENTACAO: Record<Apostilamento['situacao'], string> = {
  'Aguardando apostilamento':
    'Aguardando o cliente encaminhar o apostilamento. As informações do reajuste aprovado estão acima. Quando o documento chegar, confirme o recebimento.',
  'Atualização pendente': 'Documento recebido. Cadastre as alterações formalizadas no apostilamento.',
  Concluído: 'As alterações foram aplicadas ao contrato e comunicadas aos departamentos.',
};

export const ApostilamentoDoReajuste: React.FC<{
  contract: Contract;
  processo: ContractAdjustment;
  apostilamento: Apostilamento;
}> = ({ contract, processo, apostilamento: ap }) => {
  const { podeOperarContratos, abrirEncaminhamentoAosDepartamentos } = useEstOS();
  const [janela, setJanela] = useState<'recebimento' | 'alteracoes' | null>(null);
  const idx = ETAPAS_DO_APOSTILAMENTO.indexOf(ap.situacao);
  const concluido = ap.situacao === 'Concluído';
  const alteracoes = ap.alteracoes;
  const documentos = documentosDoApostilamento(contract, ap.id);
  const encaminhar = podeEncaminharApostilamento(ap);

  return (
    <section aria-label={ap.identificacao} className="space-y-4 rounded-2xl border border-border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-60 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-foreground">{ap.identificacao}</h3>
            <StatusBadge status={ap.situacao} />
          </div>
          <p className="text-xs text-muted-foreground">
            {encaminhar
              ? 'Alterações cadastradas e já refletidas no contrato. Falta enviar o encaminhamento aos departamentos, que conclui o apostilamento.'
              : ORIENTACAO[ap.situacao]}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {podeOperarContratos && ap.situacao === 'Aguardando apostilamento' && (
            <Botao variante="principal" tamanho="pequeno" onClick={() => setJanela('recebimento')}>
              <FileCheck2 />
              Confirmar recebimento
            </Botao>
          )}
          {podeOperarContratos && podeCadastrarAlteracoes(ap) && (
            <Botao variante={encaminhar ? 'contorno' : 'principal'} tamanho="pequeno" onClick={() => setJanela('alteracoes')}>
              <FilePen />
              {alteracoes ? 'Corrigir alterações' : 'Cadastrar alterações'}
            </Botao>
          )}
          {podeOperarContratos && encaminhar && (
            <Botao
              variante="principal"
              tamanho="pequeno"
              onClick={() => abrirEncaminhamentoAosDepartamentos({ contratoId: contract.id, forma: 'Apostilamento', id: ap.id })}
            >
              <Send />
              Encaminhar aos departamentos
            </Botao>
          )}
          <VerEncaminhamento instrumentoId={ap.id} />
        </div>
      </div>

      <CaminhoDeEtapas
        rotulo={`Etapas de ${ap.identificacao}`}
        etapas={ETAPAS_DO_APOSTILAMENTO.map((nome, i) => ({
          nome,
          estado: i < idx || concluido ? 'feita' : i === idx ? 'atual' : 'falta',
        }))}
      />

      <Dados
        colunas="sm:grid-cols-2 lg:grid-cols-4"
        itens={[
          ['Formalização escolhida', `${formatDateBR(ap.dataRegistro)} · ${ap.responsavel}`],
          ['Documento aprovado', `${processo.modelo || 'Proposta'} · versão ${ap.versaoDaProposta}`],
          ...(ap.dataRecebimento
            ? ([['Recebimento', `${formatDateBR(ap.dataRecebimento)} · ${ap.responsavelRecebimento}`]] as Array<[string, string]>)
            : []),
          ...(alteracoes
            ? ([
                ['Número do apostilamento', alteracoes.numero],
                ['Data do documento', formatDateBR(alteracoes.dataDocumento)],
                ['Índice e percentual', `${alteracoes.indice} · ${alteracoes.percentual.toLocaleString('pt-BR', { maximumFractionDigits: 4 })}%`],
                ['Valor anterior', <span className="font-mono">{formatarTotais(alteracoes.totaisAnteriores)}</span>],
                ['Novo valor contratual', <span className="font-mono font-semibold">{formatarTotais(alteracoes.totaisNovos)}</span>],
                ['Início dos efeitos financeiros', formatDateBR(alteracoes.dataInicioEfeitos)],
                ['Alterações cadastradas', `${formatDateTimeBR(alteracoes.data)} · ${alteracoes.usuario}`],
              ] as Array<[string, React.ReactNode]>)
            : []),
          ...(ap.dataConclusao
            ? ([['Conclusão', `${formatDateTimeBR(ap.dataConclusao)} · ${ap.concluidoPor}`]] as Array<[string, string]>)
            : []),
        ]}
      />
      {alteracoes?.demaisCondicoes && (
        <div className="text-xs">
          <div className="text-muted-foreground">Demais informações e condições contratuais alteradas</div>
          <p className="mt-0.5 break-words whitespace-pre-line text-foreground">{alteracoes.demaisCondicoes}</p>
        </div>
      )}

      {documentos.length > 0 && (
        <div className="divide-y divide-border/60 rounded-xl border border-border">
          {documentos.map((f) => (
            <LinhaDoDocumento key={f.id} arquivo={f} subtitulo={ap.identificacao} />
          ))}
        </div>
      )}

      <div className="text-xs">
        <div className="mb-1 font-medium text-foreground">Histórico do apostilamento</div>
        <div className="divide-y divide-border/60">
          {ap.historico.map((h) => (
            <div key={h.id} className="flex flex-wrap items-baseline justify-between gap-2 py-1.5">
              <div className="min-w-0 break-words">
                <span className="font-medium text-foreground">{h.acao}</span>
                {h.detalhe && <span className="text-muted-foreground"> — {h.detalhe}</span>}
              </div>
              <span className="text-muted-foreground/70 tabular-nums">
                {h.usuario} · {formatDateTimeBR(h.data)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {janela === 'recebimento' && (
        <RecebimentoDoApostilamentoModal contract={contract} apostilamento={ap} onClose={() => setJanela(null)} />
      )}
      {janela === 'alteracoes' && (
        <AlteracoesDoApostilamentoModal contract={contract} processo={processo} apostilamento={ap} onClose={() => setJanela(null)} />
      )}
    </section>
  );
};
