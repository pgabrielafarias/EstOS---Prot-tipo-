import React from 'react';
import { ParcelaDoContrato } from '../../types/estos';
import { GrupoDeParcelas } from '../../utils/cadastroComplementar';
import { parcelaAjustada } from '../../utils/cronogramaDoContrato';
import { formatDateTimeBR } from '../../utils/formatters';
import { descreverParcela, novaParcela } from '../../utils/parcelasDePagamento';
import { TabelaDeParcelas } from '../ui/TabelaDeParcelas';

interface ParcelasPorOrigemProps {
  grupos: GrupoDeParcelas[];
  parcelas: ParcelaDoContrato[];
  onChange: (parcelas: ParcelaDoContrato[]) => void;
}

// D-91: parcelas do contrato por origem, uma tabela por proposta vinculada ou uma do contrato. A parcela negociada fica
// registrada e cada ajuste guarda autor e data. Usada no cadastro do contrato e no cadastro complementar (D-119).
export const ParcelasPorOrigem: React.FC<ParcelasPorOrigemProps> = ({ grupos, parcelas, onChange }) => (
  <>
    {grupos.map((g) => {
      const doGrupo = parcelas.filter((p) => p.propostaId === g.propostaId);
      return (
        <div key={g.chave} className="space-y-1.5">
          {grupos.length > 1 || g.propostaId ? (
            <div className="text-xs font-semibold text-foreground">{g.titulo}</div>
          ) : null}
          <TabelaDeParcelas<ParcelaDoContrato>
            parcelas={doGrupo}
            onChange={(novas) => onChange([...parcelas.filter((p) => p.propostaId !== g.propostaId), ...novas])}
            totais={g.totais}
            criar={() => ({ ...novaParcela(), ...(g.propostaId ? { propostaId: g.propostaId } : {}) })}
            textoVazio={g.propostaId ? 'A proposta não tem parcelas estruturadas.' : 'Nenhuma parcela informada.'}
            nota={(p) =>
              p.original && parcelaAjustada(p) ? (
                <p className="text-[11px] text-atencao-forte">
                  Negociada na proposta: {descreverParcela(p.original, doGrupo.indexOf(p))}
                  {p.alteradaPor
                    ? ` · Ajustada por ${p.alteradaPor} em ${formatDateTimeBR(p.alteradaEm)}`
                    : ' · Ajuste a registrar ao salvar'}
                </p>
              ) : g.propostaId && !p.original ? (
                <p className="text-[11px] text-muted-foreground">Incluída pelo Jurídico (não consta da proposta).</p>
              ) : null
            }
          />
        </div>
      );
    })}
  </>
);
