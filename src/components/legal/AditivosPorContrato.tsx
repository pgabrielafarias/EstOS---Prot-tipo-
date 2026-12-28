import React, { useState } from 'react';
import { ChevronDown, FileDiff, Plus, UserCheck } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Contract, ContractAddendum } from '../../types/estos';
import { daysUntil, formatDateBR, formatDateTimeBR, getContractDisplayCode, hasValidDate } from '../../utils/formatters';
import { empresasVinculadasDoContrato } from '../../utils/propostasVinculadas';
import { aditivoAguardaAssuncao, contratoFinalizado, filaDaContinuidade } from '../../utils/situacoesDoContrato';
import { Botao } from '../ui/Botao';
import { Selo } from '../ui/Selo';
import { AcoesDeAssinaturaDoAditivo } from './AcoesDeAssinaturaDoAditivo';
import { SituacaoDoContrato } from './SituacaoDoContrato';
import { SituacaoDoAditivo, textoDoEncaminhamento, textoDoResponsavel } from './SituacaoDoAditivo';
import { TramitacaoDoAditivo } from './TramitacaoDoAditivo';

// Prazo do vencimento do contrato original (cartões da Continuidade).
export const PrazoDoContrato: React.FC<{ contrato: Pick<Contract, 'situacao' | 'dataTermino'> }> = ({ contrato }) => {
  const comData = hasValidDate(contrato.dataTermino);
  const dias = comData ? daysUntil(contrato.dataTermino) : 0;
  const finalizado = contratoFinalizado(contrato);
  return (
    <span
      className={`text-xs font-semibold tabular-nums ${
        finalizado || !comData
          ? 'text-muted-foreground'
          : dias < 0
          ? 'text-urgente-forte'
          : dias <= 30
          ? 'text-atencao-forte'
          : 'text-muted-foreground'
      }`}
    >
      {finalizado
        ? contrato.situacao
        : !comData
        ? 'Sem data de vencimento'
        : dias < 0
        ? `${Math.abs(dias)} dias em atraso`
        : `${dias} dias p/ vencer`}
    </span>
  );
};

const Dado: React.FC<{ rotulo: string; children: React.ReactNode }> = ({ rotulo, children }) => (
  <div className="min-w-0">
    <div className="text-xs uppercase tracking-wide text-muted-foreground/70">{rotulo}</div>
    <div className="text-xs font-medium text-foreground">{children}</div>
  </div>
);

export interface GrupoDeAditivos {
  contrato: Contract;
  aditivos: ContractAddendum[]; // os que atendem aos filtros, em ordem de criação
}

// Aba Aditivos do Controle (D-111; aba própria na D-112). Todos os termos aditivos gerados (continuidade e reajuste, em
// qualquer situação), lidos dos próprios contratos e agrupados pelo contrato original. O tratamento usa o mesmo
// componente e o mesmo registro da aba Continuidade e aditivos do contrato.
// D-114: duas situações independentes no cartão: a do contrato (D-116: pelos processos ativos) no topo e a de cada termo
// (`aditivo.situacaoFormalizacao`) na lista, que já vem aberta para as duas serem vistas ao mesmo tempo.
export const AditivosPorContrato: React.FC<{
  grupos: GrupoDeAditivos[];
  onRegistrar: (contratoId: string) => void;
}> = ({ grupos, onRegistrar }) => {
  const { openContract, proposals, assumirAditivo, podeOperarContratos } = useEstOS();
  const [recolhidos, setRecolhidos] = useState<string[]>([]); // contratos com a lista de termos recolhida
  const [abertos, setAbertos] = useState<string[]>([]); // termos com a tramitação aberta
  const alternarEm = (id: string) => (atual: string[]) =>
    atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id];
  const alternar = (id: string) => setAbertos(alternarEm(id));

  if (grupos.length === 0) {
    return (
      <div className="bg-card border border-border rounded-3xl shadow-cartao p-8 text-center text-sm text-muted-foreground">
        Nenhum contrato com termo aditivo para os filtros aplicados.
      </div>
    );
  }

  const ordenados = [...grupos].sort((a, b) =>
    (a.contrato.dataTermino || '9999').localeCompare(b.contrato.dataTermino || '9999')
  );

  return (
    <div className="space-y-3">
      {ordenados.map(({ contrato: c, aditivos }) => {
        const aberto = !recolhidos.includes(c.id);
        const total = c.aditivos.length;
        const listaId = `aditivos-de-${c.id}`;
        const { representantes, coligadas } = empresasVinculadasDoContrato(c, proposals);
        const original = c.dataTerminoOriginal || c.dataTermino;
        const prorrogado = original !== c.dataTermino;
        return (
          <div key={c.id} className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
            <div className="p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openContract(c.id, 'continuidade')}
                      className="font-mono text-xs font-semibold text-primary hover:underline"
                    >
                      {getContractDisplayCode(c)}
                    </button>
                    <Selo tom="marca">
                      {total} {total === 1 ? 'termo aditivo' : 'termos aditivos'}
                    </Selo>
                  </div>
                  <button
                    type="button"
                    onClick={() => openContract(c.id, 'continuidade')}
                    className="block text-sm font-semibold text-foreground hover:text-primary text-left leading-snug"
                  >
                    {c.titulo}
                  </button>
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-muted-foreground">
                    <span>Situação do contrato:</span>
                    <SituacaoDoContrato contrato={c} />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {podeOperarContratos && filaDaContinuidade(c) !== 'encerramentos' && (
                    <Botao variante="contorno" tamanho="pequeno" onClick={() => onRegistrar(c.id)}>
                      <Plus />
                      Registrar termo aditivo
                    </Botao>
                  )}
                  <Botao variante="contorno" tamanho="pequeno" onClick={() => openContract(c.id, 'continuidade')}>
                    Abrir contrato
                  </Botao>
                  {total > 0 && (
                    <Botao
                      variante="contorno"
                      tamanho="pequeno"
                      aria-expanded={aberto}
                      aria-controls={listaId}
                      onClick={() => setRecolhidos(alternarEm(c.id))}
                    >
                      <ChevronDown className={`transition-transform ${aberto ? '' : '-rotate-90'}`} />
                      <span>{aberto ? 'Recolher aditivos' : 'Ver aditivos'}</span>
                    </Botao>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-3 border-t border-border/60">
                <Dado rotulo={c.tipoParte === 'Cliente' ? 'Cliente' : 'Fornecedor'}>
                  {c.tipoParte === 'Cliente' ? c.contratanteNome : c.contratadaNome}
                </Dado>
                <Dado rotulo="Empresa vinculada">{[...representantes, ...coligadas].filter(Boolean).join(', ') || '—'}</Dado>
                <Dado rotulo="Vencimento original">
                  <span className="tabular-nums">{hasValidDate(original) ? formatDateBR(original) : 'Não definido'}</span>
                  {prorrogado && (
                    <span className="block font-normal text-muted-foreground tabular-nums">
                      Prorrogado para {formatDateBR(c.dataTermino)}
                    </span>
                  )}
                </Dado>
                <Dado rotulo="Prazo">
                  {contratoFinalizado(c) ? 'Não se aplica' : <PrazoDoContrato contrato={c} />}
                </Dado>
                <Dado rotulo="Responsável pelo contrato">{c.responsavelJuridico || 'Não definido'}</Dado>
              </div>
            </div>

            {aberto && (
              <div id={listaId} className="border-t border-border bg-muted/40">
                <div className="px-4 pt-3 text-xs font-semibold text-foreground">
                  Termos aditivos vinculados
                  {aditivos.length < total && (
                    <span className="font-normal text-muted-foreground">
                      {' '}
                      · {aditivos.length} de {total}, conforme os filtros aplicados
                    </span>
                  )}
                </div>
                <ul className="divide-y divide-border">
                {aditivos.map((a) => (
                  <li key={a.id} className="px-4 py-3 space-y-3">
                   <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 basis-72 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <FileDiff className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
                        <button
                          type="button"
                          onClick={() => openContract(c.id, 'continuidade', a.id)}
                          className="text-sm font-semibold text-foreground hover:text-primary text-left"
                        >
                          {a.identificacao} — {a.finalidade}
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 py-0.5 text-xs text-muted-foreground">
                        <span>Situação do aditivo:</span>
                        <SituacaoDoAditivo aditivo={a} />
                      </div>
                      {a.objeto && <p className="text-xs text-foreground">{a.objeto}</p>}
                      <p className="text-xs text-muted-foreground">
                        Encaminhamento para Contratos Pendentes: {textoDoEncaminhamento(a)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Responsável pelo aditivo:{' '}
                        <span className={a.assumidoPor ? 'font-medium text-foreground' : 'italic'}>{textoDoResponsavel(a)}</span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Registrado em {hasValidDate(a.dataRegistro) ? formatDateBR(a.dataRegistro) : 'data não registrada'}{' '}
                        por {a.responsavel || '—'}
                        {a.historico?.[0] && ` · Última atualização em ${formatDateTimeBR(a.historico[0].data)}`}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {podeOperarContratos && aditivoAguardaAssuncao(a) && !abertos.includes(a.id) && (
                        <Botao variante="principal" tamanho="pequeno" onClick={() => assumirAditivo(c.id, a.id)}>
                          <UserCheck />
                          Assumir responsabilidade
                        </Botao>
                      )}
                      {/* D-115: com a tramitação aberta, as mesmas ações ficam nela */}
                      {!abertos.includes(a.id) && <AcoesDeAssinaturaDoAditivo contract={c} aditivo={a} />}
                      <Botao
                        variante="contorno"
                        tamanho="pequeno"
                        aria-expanded={abertos.includes(a.id)}
                        aria-controls={`tramitacao-${a.id}`}
                        onClick={() => alternar(a.id)}
                      >
                        <ChevronDown className={`transition-transform ${abertos.includes(a.id) ? '' : '-rotate-90'}`} />
                        <span>{abertos.includes(a.id) ? 'Recolher tramitação' : 'Ver tramitação'}</span>
                      </Botao>
                      <Botao
                        variante="contorno"
                        tamanho="pequeno"
                        aria-label={`Abrir ${a.identificacao} do contrato ${getContractDisplayCode(c)}`}
                        onClick={() => openContract(c.id, 'continuidade', a.id)}
                      >
                        Abrir no contrato
                      </Botao>
                    </div>
                   </div>
                   {abertos.includes(a.id) && (
                     <div id={`tramitacao-${a.id}`} className="bg-card border border-border rounded-2xl p-4">
                       <TramitacaoDoAditivo
                         contract={c}
                         aditivo={a}
                         onIrParaReajustes={() => openContract(c.id, 'reajustes')}
                       />
                     </div>
                   )}
                  </li>
                ))}
                </ul>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
