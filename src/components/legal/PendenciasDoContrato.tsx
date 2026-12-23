import React, { useState } from 'react';
import { Check, Eye, MessageSquarePlus, Pencil, RotateCcw } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Contract, ContractComplementaryPending, DadosDaPendenciaDoContrato, ObligationDepartment } from '../../types/estos';
import { formatDateBR, formatDateTimeBR, getContractDisplayCode } from '../../utils/formatters';
import {
  DEPARTAMENTOS_DO_ESTOS,
  departamentoDaPendencia,
  situacaoDaPendencia,
  TOM_DA_PENDENCIA,
} from '../../utils/pendenciasDoContrato';
import { Modal } from '../ui/Modal';
import { Botao } from '../ui/Botao';
import { Selo } from '../ui/Selo';

// D-107: pendências do contrato (clientes e fornecedores) direcionadas ao departamento que deve atendê-las, cada uma
// com responsável, prazo de resposta e histórico próprios. A titularidade e os responsáveis do contrato não mudam.

const CAMPO = 'mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl bg-card';
const VAZIA: DadosDaPendenciaDoContrato = { descricao: '', departamento: '', responsavel: '', prazoResposta: '' };

const Erro: React.FC<{ texto: string }> = ({ texto }) =>
  texto ? (
    <div className="p-3 bg-urgente-suave border border-urgente/30 rounded-xl text-urgente-forte" role="alert">
      {texto}
    </div>
  ) : null;

const CLASSE_DO_CARTAO = {
  Concluída: 'bg-bom-suave/50 border-bom/25',
  Vencida: 'bg-urgente-suave border-urgente/30',
  'Próxima do vencimento': 'bg-atencao-suave border-atencao/30',
  'Em andamento': 'bg-muted/50 border-border',
} as const;

export const PendenciasDoContrato: React.FC<{ contract: Contract; podeRegistrar: boolean }> = ({
  contract,
  podeRegistrar,
}) => {
  const {
    users,
    addContractComplementaryPending,
    atualizarPendenciaDoContrato,
    concluirPendenciaDoContrato,
    toggleContractComplementaryPending,
  } = useEstOS();
  const pendencias = contract.pendenciasComercial || [];
  const subtitulo = `${getContractDisplayCode(contract)} · ${contract.titulo}`;

  const [nova, setNova] = useState<DadosDaPendenciaDoContrato | null>(null);
  const [editando, setEditando] = useState<{ p: ContractComplementaryPending; responsavel: string; prazo: string } | null>(
    null
  );
  const [concluindo, setConcluindo] = useState<{ p: ContractComplementaryPending; resposta: string } | null>(null);
  const [detalhando, setDetalhando] = useState<ContractComplementaryPending | null>(null);
  const [erro, setErro] = useState('');

  const fechar = () => {
    setNova(null);
    setEditando(null);
    setConcluindo(null);
    setErro('');
  };

  const salvarNova = () => {
    if (!nova) return;
    const falha = addContractComplementaryPending(contract.id, nova);
    if (falha) setErro(falha);
    else fechar();
  };
  const salvarEdicao = () => {
    if (!editando) return;
    const falha = atualizarPendenciaDoContrato(contract.id, editando.p.id, {
      responsavel: editando.responsavel,
      prazoResposta: editando.prazo,
    });
    if (falha) setErro(falha);
    else fechar();
  };
  const salvarConclusao = () => {
    if (!concluindo) return;
    const falha = concluirPendenciaDoContrato(contract.id, concluindo.p.id, concluindo.resposta);
    if (falha) setErro(falha);
    else fechar();
  };

  // Responsável pela tratativa: texto livre (pode ser alguém de fora dos usuários do EstOS), com sugestões
  const listaDeResponsaveis = 'responsaveis-da-pendencia';
  const sugestoes = (
    <datalist id={listaDeResponsaveis}>
      {users.map((u) => (
        <option key={u.id} value={u.nome} />
      ))}
    </datalist>
  );

  // O registro em aberto mais recente aparece primeiro; as concluídas vão para o fim
  const ordenadas = [...pendencias].sort((a, b) => Number(Boolean(a.resolvida)) - Number(Boolean(b.resolvida)));
  const detalhe = detalhando ? pendencias.find((p) => p.id === detalhando.id) || detalhando : null;

  return (
    <>
      {podeRegistrar && (
        <div className="mb-2.5">
          <Botao
            variante="contorno"
            tamanho="pequeno"
            onClick={() => {
              setErro('');
              setNova({ ...VAZIA });
            }}
          >
            <MessageSquarePlus />
            Registrar pendência
          </Botao>
        </div>
      )}

      {ordenadas.length > 0 && (
        <div className="space-y-2 mb-2.5 text-xs">
          {ordenadas.map((p) => {
            const situacao = situacaoDaPendencia(p);
            return (
              <div key={p.id} className={`p-2.5 border rounded-md space-y-1.5 ${CLASSE_DO_CARTAO[situacao]}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className={`font-medium text-foreground min-w-0 ${p.resolvida ? 'line-through opacity-80' : ''}`}>
                    {p.descricao}
                  </div>
                  <Selo tom={TOM_DA_PENDENCIA[situacao]}>{situacao}</Selo>
                </div>
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-muted-foreground">
                  <span className="font-semibold text-foreground">[{departamentoDaPendencia(p)}]</span>
                  {p.responsavel && <span>· {p.responsavel}</span>}
                  <span>· Prazo {p.prazoResposta ? formatDateBR(p.prazoResposta) : 'não definido'}</span>
                </div>
                {p.resposta && (
                  <div className="text-muted-foreground">
                    Resposta: <span className="text-foreground">{p.resposta}</span>
                  </div>
                )}
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  <button type="button" onClick={() => setDetalhando(p)} className="font-medium text-primary hover:underline inline-flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" />
                    Detalhes
                  </button>
                  {!p.resolvida ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setErro('');
                          setEditando({ p, responsavel: p.responsavel || '', prazo: p.prazoResposta || '' });
                        }}
                        className="font-medium text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setErro('');
                          setConcluindo({ p, resposta: '' });
                        }}
                        className="font-medium text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Concluir
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleContractComplementaryPending(contract.id, p.id)}
                      className="font-medium text-primary hover:underline inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reabrir
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {sugestoes}

      <Modal
        open={Boolean(nova)}
        onClose={fechar}
        title="Registrar pendência"
        subtitle={subtitulo}
        size="md"
        footer={
          <>
            <Botao variante="contorno" onClick={fechar}>
              Cancelar
            </Botao>
            <Botao variante="principal" onClick={salvarNova}>
              <Check />
              Registrar
            </Botao>
          </>
        }
      >
        {nova && (
          <div className="space-y-3 text-xs">
            <p className="text-muted-foreground">
              A pendência vai para o departamento que deve atendê-la. A gestão do contrato continua com os responsáveis
              atuais.
            </p>
            <label className="block">
              <span className="font-medium text-foreground">Descrição da pendência (obrigatória)</span>
              <textarea
                value={nova.descricao}
                onChange={(e) => setNova({ ...nova, descricao: e.target.value })}
                rows={3}
                placeholder="Informação, esclarecimento, documento ou providência necessária"
                className={CAMPO}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="font-medium text-foreground">Departamento responsável (obrigatório)</span>
                <select
                  value={nova.departamento}
                  onChange={(e) => setNova({ ...nova, departamento: e.target.value as ObligationDepartment })}
                  className={CAMPO}
                >
                  <option value="">Selecione</option>
                  {DEPARTAMENTOS_DO_ESTOS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="font-medium text-foreground">Prazo de resposta (obrigatório)</span>
                <input
                  type="date"
                  value={nova.prazoResposta}
                  onChange={(e) => setNova({ ...nova, prazoResposta: e.target.value })}
                  className={CAMPO}
                />
              </label>
            </div>
            <label className="block">
              <span className="font-medium text-foreground">Responsável pela tratativa (quando aplicável)</span>
              <input
                type="text"
                list={listaDeResponsaveis}
                value={nova.responsavel || ''}
                onChange={(e) => setNova({ ...nova, responsavel: e.target.value })}
                placeholder="Colaborador que vai atender a pendência"
                className={CAMPO}
              />
            </label>
            {nova.departamento === 'Comercial' && (
              <p className="text-muted-foreground">
                Pendência do Comercial: também cria uma atividade no CRM, como antes. Sem responsável informado, a
                atividade vai para o responsável comercial da proposta.
              </p>
            )}
            <Erro texto={erro} />
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(editando)}
        onClose={fechar}
        title="Editar pendência"
        subtitle={editando ? `${departamentoDaPendencia(editando.p)} · ${editando.p.descricao}` : ''}
        size="md"
        footer={
          <>
            <Botao variante="contorno" onClick={fechar}>
              Cancelar
            </Botao>
            <Botao variante="principal" onClick={salvarEdicao}>
              <Check />
              Salvar
            </Botao>
          </>
        }
      >
        {editando && (
          <div className="space-y-3 text-xs">
            <p className="text-muted-foreground">
              As alterações de prazo e de responsável ficam no histórico da pendência
              {editando.p.prazoOriginal ? `; o prazo original (${formatDateBR(editando.p.prazoOriginal)}) é preservado` : ''}.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="font-medium text-foreground">Prazo de resposta (obrigatório)</span>
                <input
                  type="date"
                  value={editando.prazo}
                  onChange={(e) => setEditando({ ...editando, prazo: e.target.value })}
                  className={CAMPO}
                />
              </label>
              <label className="block">
                <span className="font-medium text-foreground">Responsável pela tratativa</span>
                <input
                  type="text"
                  list={listaDeResponsaveis}
                  value={editando.responsavel}
                  onChange={(e) => setEditando({ ...editando, responsavel: e.target.value })}
                  className={CAMPO}
                />
              </label>
            </div>
            <Erro texto={erro} />
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(concluindo)}
        onClose={fechar}
        title="Concluir pendência"
        subtitle={concluindo ? `${departamentoDaPendencia(concluindo.p)} · ${concluindo.p.descricao}` : ''}
        size="md"
        footer={
          <>
            <Botao variante="contorno" onClick={fechar}>
              Cancelar
            </Botao>
            <Botao variante="principal" onClick={salvarConclusao}>
              <Check />
              Concluir pendência
            </Botao>
          </>
        }
      >
        {concluindo && (
          <div className="space-y-3 text-xs">
            <label className="block">
              <span className="font-medium text-foreground">Resposta ou tratativa realizada (obrigatória)</span>
              <textarea
                value={concluindo.resposta}
                onChange={(e) => setConcluindo({ ...concluindo, resposta: e.target.value })}
                rows={3}
                className={CAMPO}
              />
            </label>
            {concluindo.p.atividadeId && (
              <p className="text-muted-foreground">A atividade do Comercial no CRM também será concluída com esta resposta.</p>
            )}
            <Erro texto={erro} />
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(detalhe)}
        onClose={() => setDetalhando(null)}
        title="Detalhes da pendência"
        subtitle={detalhe?.descricao}
        size="md"
        footer={
          <Botao variante="contorno" onClick={() => setDetalhando(null)}>
            Fechar
          </Botao>
        }
      >
        {detalhe && (
          <div className="space-y-4 text-xs">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
              {[
                ['Departamento destinatário', departamentoDaPendencia(detalhe)],
                ['Responsável pela tratativa', detalhe.responsavel || 'Não informado'],
                ['Abertura', `${formatDateTimeBR(detalhe.data)} · ${detalhe.usuario}`],
                ['Status', situacaoDaPendencia(detalhe)],
                ['Prazo original', detalhe.prazoOriginal ? formatDateBR(detalhe.prazoOriginal) : 'Não definido'],
                ['Prazo atual', detalhe.prazoResposta ? formatDateBR(detalhe.prazoResposta) : 'Não definido'],
                ['Conclusão', detalhe.resolvida && detalhe.respondidaEm ? `${formatDateTimeBR(detalhe.respondidaEm)}${detalhe.respondidaPor ? ` · ${detalhe.respondidaPor}` : ''}` : '—'],
                ['Resposta ou solução', detalhe.resposta || '—'],
              ].map(([rotulo, valor]) => (
                <div key={rotulo}>
                  <dt className="text-muted-foreground">{rotulo}</dt>
                  <dd className="font-medium text-foreground mt-0.5">{valor}</dd>
                </div>
              ))}
            </dl>
            <div>
              <div className="font-medium text-foreground mb-1">Histórico da pendência</div>
              {(detalhe.historico || []).length === 0 ? (
                <p className="text-muted-foreground">Registro anterior ao histórico por pendência; as movimentações estão no histórico do contrato.</p>
              ) : (
                <div className="divide-y divide-border/60">
                  {(detalhe.historico || []).map((e) => (
                    <div key={e.id} className="py-1.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-medium text-foreground">{e.acao}</span>
                        <span className="text-muted-foreground/70 tabular-nums">
                          {e.usuario} · {formatDateTimeBR(e.data)}
                        </span>
                      </div>
                      {e.detalhe && <div className="text-muted-foreground">{e.detalhe}</div>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};
