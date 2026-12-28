import React, { useState } from 'react';
import { Search, X } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Contract } from '../../types/estos';
import { getContractDisplayCode, rotuloDaEmpresa } from '../../utils/formatters';
import { buscarContratos, parteDoContrato } from '../../utils/demandasJuridicas';
import { SituacaoDoContrato } from './SituacaoDoContrato';

const LIMITE = 6;

// D-120: informações básicas do contrato relacionado, sempre lidas do registro original (nada é copiado para a demanda).
export const ResumoDoContrato: React.FC<{ contrato: Contract }> = ({ contrato }) => (
  <dl className="grid grid-cols-1 gap-x-4 gap-y-2.5 text-xs sm:grid-cols-2">
    <div>
      <dt className="text-muted-foreground">Número do contrato</dt>
      <dd className="mt-0.5 font-mono font-semibold text-foreground">{getContractDisplayCode(contrato)}</dd>
    </div>
    <div>
      <dt className="text-muted-foreground">{contrato.tipoParte}</dt>
      <dd className="mt-0.5 font-medium text-foreground">{parteDoContrato(contrato)}</dd>
    </div>
    <div>
      <dt className="text-muted-foreground">Empresa responsável</dt>
      <dd className="mt-0.5 font-medium text-foreground">{rotuloDaEmpresa(contrato.empresaGrupo)}</dd>
    </div>
    <div>
      <dt className="text-muted-foreground">Situação contratual</dt>
      <dd className="mt-1">
        <SituacaoDoContrato contrato={contrato} />
      </dd>
    </div>
  </dl>
);

// Campo opcional "Contrato relacionado": pesquisa entre os contratos da Gestão de Contratos.
export const SeletorDeContrato: React.FC<{ contratoId: string; onChange: (contratoId: string) => void }> = ({
  contratoId,
  onChange,
}) => {
  const { contracts } = useEstOS();
  const [busca, setBusca] = useState('');
  const selecionado = contracts.find((c) => c.id === contratoId);

  if (selecionado) {
    return (
      <div className="relative rounded-2xl border border-primary/25 bg-primary/5 p-4 pr-28">
        <ResumoDoContrato contrato={selecionado} />
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute top-3 right-3 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          <X className="size-3.5" />
          Remover
        </button>
      </div>
    );
  }

  const encontrados = busca.trim() ? buscarContratos(contracts, busca) : [];
  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground/70" />
        <input
          type="text"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.preventDefault(); // não envia o cadastro ao pesquisar
          }}
          aria-label="Pesquisar contrato"
          placeholder="Pesquisar por número, objeto, cliente ou fornecedor"
          className="h-10 w-full rounded-xl border border-input bg-card py-2 pr-3 pl-9 text-sm"
        />
      </div>
      {busca.trim() &&
        (encontrados.length === 0 ? (
          <p className="text-xs text-muted-foreground">Nenhum contrato da Gestão de Contratos encontrado.</p>
        ) : (
          <ul aria-label="Contratos encontrados" className="divide-y divide-border overflow-hidden rounded-xl border border-border">
            {encontrados.slice(0, LIMITE).map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(c.id);
                    setBusca('');
                  }}
                  className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-left text-xs hover:bg-muted/60"
                >
                  <span className="font-mono font-semibold text-primary">{getContractDisplayCode(c)}</span>
                  <span className="min-w-0 flex-1 basis-48">
                    <span className="block font-medium text-foreground">{c.titulo}</span>
                    <span className="text-muted-foreground">{parteDoContrato(c)}</span>
                  </span>
                  <SituacaoDoContrato contrato={c} />
                </button>
              </li>
            ))}
            {encontrados.length > LIMITE && (
              <li className="px-3 py-2 text-xs text-muted-foreground">
                Mais {encontrados.length - LIMITE}. Refine a pesquisa para ver os demais.
              </li>
            )}
          </ul>
        ))}
    </div>
  );
};
