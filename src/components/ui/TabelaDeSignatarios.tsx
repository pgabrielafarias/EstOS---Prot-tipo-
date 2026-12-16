import React from 'react';
import { SignatarioIndicado, SituacaoConferenciaSignatarios } from '../../types/estos';
import { Selo, TomDoSelo } from './Selo';

// Tabela dos signatários do cliente: usada na proposta (indicação), no cadastro do contrato
// (conferência) e na página do contrato.

interface TabelaDeSignatariosProps {
  signatarios: SignatarioIndicado[];
  acoes?: (s: SignatarioIndicado, indice: number) => React.ReactNode;
}

export const TabelaDeSignatarios: React.FC<TabelaDeSignatariosProps> = ({ signatarios, acoes }) => (
  <div className="overflow-x-auto border border-border rounded-lg">
    <table className="w-full text-left text-xs">
      <thead>
        <tr className="bg-muted/45 text-muted-foreground font-semibold [&>th]:py-2 [&>th]:px-2.5">
          <th>Nome</th>
          <th>CPF</th>
          <th>E-mail</th>
          <th>Telefone</th>
          <th>Cargo / função</th>
          {acoes && <th className="text-right">Ações</th>}
        </tr>
      </thead>
      <tbody>
        {signatarios.map((s, i) => (
          <tr key={`${s.contatoId}-${i}`} className="border-t border-border bg-card [&>td]:py-2 [&>td]:px-2.5">
            <td className="font-medium text-foreground">{s.nome}</td>
            <td className="font-mono text-muted-foreground whitespace-nowrap">{s.cpf || 'Não informado'}</td>
            <td className="text-muted-foreground">{s.email || '—'}</td>
            <td className="text-muted-foreground whitespace-nowrap">{s.telefone || '—'}</td>
            <td className="text-muted-foreground">{s.cargo || '—'}</td>
            {acoes && (
              <td>
                <div className="flex items-center justify-end gap-1.5">{acoes(s, i)}</div>
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const TOM_DA_SITUACAO: Record<SituacaoConferenciaSignatarios, TomDoSelo> = {
  'Aguardando confirmação': 'atencao',
  Confirmado: 'bom',
};

export const SeloDosSignatarios: React.FC<{ situacao: SituacaoConferenciaSignatarios }> = ({ situacao }) => (
  <Selo tom={TOM_DA_SITUACAO[situacao]}>{situacao}</Selo>
);
