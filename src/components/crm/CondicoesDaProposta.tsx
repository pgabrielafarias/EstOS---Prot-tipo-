import React from 'react';
import { Proposal } from '../../types/estos';
import {
  descreverInicioDaRecorrencia,
  descreverParcela,
  descreverPrimeiroFaturamentoRecorrente,
  descreverTermino,
  descreverVencimento,
  excecoesDePrazo,
  nomeDaPeriodicidade,
  prazoProprioDoRecorrente,
  primeiroFaturamentoDasParcelas,
  textosAnteriores,
  usaParcelas,
  usaRecorrente,
  valorDaCobranca,
} from '../../utils/parcelasDePagamento';
import { formatarTotaisPorMoeda, totaisPorMoeda } from '../../utils/formatters';

// Condições comerciais estruturadas da proposta (D-91), só leitura. Usada no registro da proposta e no
// Jurídico (propostas vinculadas), para que os dois módulos mostrem as mesmas informações.
// D-93: modalidade, cronograma de parcelas, faturamento recorrente, prazos, exceções e as duas condições
// específicas aparecem separados (não são juntados num texto).

const NAO_INFORMADO = 'Não informado';

const Campo: React.FC<{ rotulo: string; largo?: boolean; children: React.ReactNode }> = ({ rotulo, largo, children }) => (
  <div className={largo ? 'sm:col-span-2 lg:col-span-3' : undefined}>
    <dt className="text-muted-foreground">{rotulo}</dt>
    <dd className="font-medium text-foreground mt-0.5">{children}</dd>
  </div>
);

const Bloco: React.FC<{ titulo: string; children: React.ReactNode }> = ({ titulo, children }) => (
  <div className="p-2.5 space-y-2 border border-border rounded-lg">
    <div className="text-xs font-semibold text-foreground">{titulo}</div>
    <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">{children}</dl>
  </div>
);

export const CondicoesDaProposta: React.FC<{ proposta: Proposal }> = ({ proposta: p }) => {
  const modalidade = p.modalidadeFaturamento;
  // Sem modalidade (proposta anterior à D-93 sem dados para inferir): parcelas, se houver, como antes
  const comParcelas = usaParcelas(modalidade) || (!modalidade && (p.parcelasPagamento || []).length > 0);
  const comRecorrente = usaRecorrente(modalidade);
  const parcelas = p.parcelasPagamento || [];
  const totais = totaisPorMoeda(p.itens, p.descontoGeralPercentual);
  const moedaPadrao = totais.length === 1 ? totais[0].moeda : 'BRL';
  const r = p.faturamentoRecorrente;
  const excecoes = excecoesDePrazo(p);
  // D-110: o prazo padrão saiu do cadastro; só aparece nas propostas que já o tinham gravado
  const prazoPadrao = descreverVencimento(p.vencimento);
  const anteriores = textosAnteriores(p);
  return (
    <div className="space-y-3">
      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
        <Campo rotulo="Modalidade de faturamento">{modalidade || 'Não informada'}</Campo>
        {comParcelas && (
          <Campo rotulo={comRecorrente ? 'Valor do fornecimento (parcelas)' : 'Valor total dos itens'}>
            <span className="font-mono tabular-nums">{formatarTotaisPorMoeda(totais)}</span>
          </Campo>
        )}
        {comRecorrente && (
          <Campo rotulo="Valor recorrente">
            <span className="font-mono tabular-nums">{valorDaCobranca(r) || NAO_INFORMADO}</span>
            {nomeDaPeriodicidade(r) ? ` · ${nomeDaPeriodicidade(r).toLowerCase()}` : ''}
          </Campo>
        )}
      </dl>

      {comParcelas && (
        <Bloco titulo={modalidade === 'Ambos' ? 'A — Cronograma de parcelas' : 'Cronograma de parcelas'}>
          <Campo rotulo="Parcelas" largo>
            {parcelas.length === 0 ? (
              NAO_INFORMADO
            ) : (
              <ul className="space-y-0.5">
                {parcelas.map((parcela, i) => (
                  <li key={parcela.id}>{descreverParcela(parcela, i, moedaPadrao)}</li>
                ))}
              </ul>
            )}
          </Campo>
          <Campo rotulo="Primeiro faturamento">{primeiroFaturamentoDasParcelas(parcelas) || NAO_INFORMADO}</Campo>
        </Bloco>
      )}

      {comRecorrente && (
        <Bloco
          titulo={modalidade === 'Ambos' ? 'B — Condições de faturamento recorrente' : 'Condições de faturamento recorrente'}
        >
          <Campo rotulo="Valor da cobrança">
            <span className="font-mono tabular-nums">{valorDaCobranca(r) || NAO_INFORMADO}</span>
          </Campo>
          <Campo rotulo="Moeda">{r?.moeda || NAO_INFORMADO}</Campo>
          <Campo rotulo="Periodicidade">{nomeDaPeriodicidade(r) || NAO_INFORMADO}</Campo>
          <Campo rotulo="Início da recorrência">{descreverInicioDaRecorrencia(r) || NAO_INFORMADO}</Campo>
          <Campo rotulo="Primeiro faturamento">{descreverPrimeiroFaturamentoRecorrente(r) || NAO_INFORMADO}</Campo>
          <Campo rotulo="Término">{descreverTermino(r) || NAO_INFORMADO}</Campo>
          <Campo rotulo="Prazo de pagamento">{prazoProprioDoRecorrente(r) || (prazoPadrao ? 'Prazo padrão' : NAO_INFORMADO)}</Campo>
        </Bloco>
      )}

      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
        {prazoPadrao && (
          <>
            <Campo rotulo="Prazo de pagamento (padrão)">{prazoPadrao}</Campo>
            <Campo rotulo="Exceções ao prazo padrão">
              {excecoes.length === 0 ? (
                'Nenhuma'
              ) : (
                <ul className="space-y-0.5">
                  {excecoes.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              )}
            </Campo>
          </>
        )}
        <Campo rotulo="Condição específica do pagamento">
          {(p.vencimento?.condicaoEspecifica || '').trim() || 'Nenhuma condição registrada.'}
        </Campo>
        <Campo rotulo="Condições específicas comerciais" largo>
          {(p.condicoesEspecificas || '').trim() || 'Nenhuma condição específica registrada.'}
        </Campo>
      </dl>
      {anteriores.length > 0 && (
        <div className="p-2.5 text-xs bg-muted/50 border border-border rounded-lg space-y-1">
          <div>
            <span className="font-medium text-foreground">Texto anterior</span>{' '}
            <span className="text-muted-foreground">(informado antes da estrutura nova, só leitura)</span>
          </div>
          <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-0.5">
            {anteriores.map((t) => (
              <div key={t.rotulo}>
                <dt className="inline text-muted-foreground">{t.rotulo}: </dt>
                <dd className="inline text-foreground">{t.valor}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
};
