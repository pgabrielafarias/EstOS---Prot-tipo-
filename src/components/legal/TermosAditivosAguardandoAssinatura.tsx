import React, { useState } from 'react';
import { Check, Eye, FilePlus2 } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Contract, ContractAddendum } from '../../types/estos';
import { formatDateBR, getContractDisplayCode } from '../../utils/formatters';
import { nomeDaVersao } from '../../utils/reajustes';
import { documentosDoAditivo } from '../../utils/situacoesDoContrato';
import { Botao } from '../ui/Botao';
import { StatusBadge } from '../ui/StatusBadge';
import { AnexoDoAditivoModal } from './AnexoDoAditivoModal';
import { AssinaturaDoAditivoDoReajuste } from './AssinaturaDoAditivoDoReajuste';

// D-106: na tela Gestão de Contratos, os termos aditivos em Pendente de assinatura (no mesmo formato da seção
// "Termos aditivos em tramitação" de Pendentes). A Gestão anexa o documento assinado e confirma a assinatura; a
// confirmação é explícita e exige o documento assinado anexado.
export const TermosAditivosAguardandoAssinatura: React.FC<{ contratos: Contract[] }> = ({ contratos }) => {
  const { adjustments, openContract } = useEstOS();
  const [anexando, setAnexando] = useState<{ contrato: Contract; aditivo: ContractAddendum } | null>(null);
  const [confirmando, setConfirmando] = useState<{ contrato: Contract; aditivo: ContractAddendum } | null>(null);

  const aguardando = contratos.flatMap((c) =>
    c.aditivos.filter((a) => a.situacaoFormalizacao === 'Pendente de assinatura').map((aditivo) => ({ contrato: c, aditivo }))
  );
  if (aguardando.length === 0) return null;

  // Sempre a versão atual do contrato (o estado muda depois de anexar)
  const atual = (sel: { contrato: Contract; aditivo: ContractAddendum } | null) => {
    if (!sel) return null;
    const contrato = contratos.find((c) => c.id === sel.contrato.id) || sel.contrato;
    const aditivo = contrato.aditivos.find((a) => a.id === sel.aditivo.id) || sel.aditivo;
    return { contrato, aditivo };
  };
  const emAnexo = atual(anexando);
  const emConfirmacao = atual(confirmando);

  return (
    <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
      <div className="px-5 py-3.5 border-b border-border">
        <h2 className="text-sm font-semibold text-foreground">Termos aditivos aguardando assinatura</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Termos aditivos em Pendente de assinatura, de volta à Gestão de Contratos. Anexe o documento assinado e confirme
          a assinatura: só então o termo passa a Assinado e o contrato original é atualizado e volta a Vigente.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="tabela w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
              <th className="py-3 px-4">Contrato de origem</th>
              <th className="py-3 px-4">{contratos[0]?.tipoParte === 'Fornecedor' ? 'Fornecedor' : 'Cliente'}</th>
              <th className="py-3 px-4">Termo aditivo</th>
              <th className="py-3 px-4">Documento elaborado</th>
              <th className="py-3 px-4">Documento assinado</th>
              <th className="py-3 px-4">Etapa</th>
              <th className="py-3 px-4 text-right">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {aguardando.map(({ contrato: ct, aditivo: ad }) => {
              const elaborado = documentosDoAditivo(ct, ad.id, 'Elaborado')[0];
              const assinado = documentosDoAditivo(ct, ad.id, 'Assinado')[0];
              const reajuste = ad.reajusteId ? adjustments.find((a) => a.id === ad.reajusteId) : undefined;
              return (
                <tr key={ad.id}>
                  <td className="py-3 px-4 text-xs">
                    <div className="font-mono font-medium text-foreground">{getContractDisplayCode(ct)}</div>
                    <StatusBadge status={ct.situacao} />
                  </td>
                  <td className="py-3 px-4 text-xs text-foreground">
                    {ct.tipoParte === 'Cliente' ? ct.contratanteNome : ct.contratadaNome}
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <div className="font-medium text-foreground">{ad.identificacao}</div>
                    <div className="text-muted-foreground">
                      {reajuste ? `Origem: ${nomeDaVersao(reajuste)}` : ad.finalidade}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    {elaborado ? (
                      <>
                        <div className="font-mono text-[11px] text-foreground">{elaborado.nome}</div>
                        <div className="text-muted-foreground">{elaborado.versao}</div>
                      </>
                    ) : (
                      <span className="text-muted-foreground/70 italic">Não anexado</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-xs">
                    {assinado ? (
                      <>
                        <div className="font-mono text-[11px] text-foreground">{assinado.nome}</div>
                        <div className="text-muted-foreground">
                          {assinado.usuario} · {formatDateBR(assinado.dataUpload)}
                        </div>
                      </>
                    ) : (
                      <span className="text-muted-foreground/70 italic">Aguardando anexo</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={ad.situacaoFormalizacao} />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex flex-wrap justify-end gap-2">
                      <Botao variante="contorno" tamanho="pequeno" onClick={() => openContract(ct.id, 'continuidade')}>
                        <Eye />
                        Abrir
                      </Botao>
                      <Botao
                        variante={assinado ? 'contorno' : 'principal'}
                        tamanho="pequeno"
                        onClick={() => setAnexando({ contrato: ct, aditivo: ad })}
                      >
                        <FilePlus2 />
                        {assinado ? 'Anexar nova versão' : 'Anexar assinado'}
                      </Botao>
                      <Botao
                        variante="principal"
                        tamanho="pequeno"
                        disabled={!assinado}
                        title={!assinado ? 'Anexe o documento assinado antes de confirmar a assinatura.' : undefined}
                        onClick={() => setConfirmando({ contrato: ct, aditivo: ad })}
                      >
                        <Check />
                        Confirmar assinatura
                      </Botao>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {emAnexo && (
        <AnexoDoAditivoModal
          contract={emAnexo.contrato}
          aditivo={emAnexo.aditivo}
          tipo="Assinado"
          onClose={() => setAnexando(null)}
        />
      )}
      {emConfirmacao && (
        <AssinaturaDoAditivoDoReajuste
          contract={emConfirmacao.contrato}
          aditivo={emConfirmacao.aditivo}
          onClose={() => setConfirmando(null)}
        />
      )}
    </div>
  );
};
