import React, { useState } from 'react';
import { Check, Eye, MessageSquarePlus, Pencil, RotateCcw } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Contract, ContractComplementaryPending, DadosDaPendenciaDoContrato, ObligationDepartment } from '../../types/estos';
import { formatDateBR, getContractDisplayCode } from '../../utils/formatters';
import {
  departamentoDaPendencia,
  departamentosDaPendencia,
  situacaoDaPendencia,
  TOM_DA_PENDENCIA,
} from '../../utils/pendenciasDoContrato';
import { contratoDeSuprimentos } from '../../utils/validacaoDeMinuta';
import { Modal } from '../ui/Modal';
import { Botao } from '../ui/Botao';
import { Selo } from '../ui/Selo';
import { LinksDosDocumentos } from './DocumentoSimulado';
import { CAMPO, ConcluirPendenciaModal, DetalhesDaPendenciaModal, Erro } from './JanelasDaPendencia';
import { ExecucaoDaAtividade, OpcoesDeResponsavel, ResponsavelDaAtividade } from '../atividades/AtribuicaoDaAtividade';
import { elegiveis } from '../../utils/atribuicaoDeAtividades';
import { chaveDaPendencia } from '../../utils/minhasAtividades';

// D-107: pendências do contrato (clientes e fornecedores) direcionadas ao departamento que deve atendê-las, cada uma
// com responsável, prazo de resposta e histórico próprios. A titularidade e os responsáveis do contrato não mudam.
// D-134: o responsável é opcional e, depois do registro, muda só pela gestão central de responsáveis.
// D-128: as mesmas pendências no contrato de Suprimentos, sem o Jurídico entre os destinos e sem mudar a situação.

const VAZIA: DadosDaPendenciaDoContrato = { descricao: '', departamento: '', responsavel: '', prazoResposta: '' };

const CLASSE_DO_CARTAO = {
  Concluída: 'bg-bom-suave/50 border-bom/25',
  Vencida: 'bg-urgente-suave border-urgente/30',
  'Próxima do vencimento': 'bg-atencao-suave border-atencao/30',
  Pendente: 'bg-muted/50 border-border',
} as const;

export const PendenciasDoContrato: React.FC<{ contract: Contract; podeRegistrar: boolean }> = ({
  contract,
  podeRegistrar,
}) => {
  const {
    pessoas,
    proposals,
    addContractComplementaryPending,
    atualizarPendenciaDoContrato,
    toggleContractComplementaryPending,
  } = useEstOS();
  const pendencias = contract.pendenciasComercial || [];
  const deSuprimentos = contratoDeSuprimentos(contract);
  const subtitulo = `${getContractDisplayCode(contract)} · ${contract.titulo}`;

  const [nova, setNova] = useState<DadosDaPendenciaDoContrato | null>(null);
  const [editando, setEditando] = useState<{ p: ContractComplementaryPending; prazo: string } | null>(null);
  const [concluindo, setConcluindo] = useState<ContractComplementaryPending | null>(null);
  const [detalhando, setDetalhando] = useState<ContractComplementaryPending | null>(null);
  const [erro, setErro] = useState('');

  const fechar = () => {
    setNova(null);
    setEditando(null);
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
    const falha = atualizarPendenciaDoContrato(contract.id, editando.p.id, { prazoResposta: editando.prazo });
    if (falha) setErro(falha);
    else fechar();
  };

  // Trocado o departamento, o responsável recomeça. No Comercial, já vem o responsável comercial da proposta, como antes
  const escolherDepartamento = (departamento: ObligationDepartment | '') => {
    const daProposta =
      proposals.find((p) => p.id === contract.propostaOrigemId)?.responsavelComercial || contract.responsavelComercialOrigem;
    const doComercial = departamento === 'Comercial' && elegiveis(pessoas, departamento).some((p) => p.nome === daProposta);
    setNova((n) => n && { ...n, departamento, responsavel: doComercial ? daProposta : '' });
  };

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
              <div key={p.id} data-registro={p.id} className={`p-2.5 border rounded-md space-y-1.5 ${CLASSE_DO_CARTAO[situacao]}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className={`font-medium text-foreground min-w-0 ${p.resolvida ? 'line-through opacity-80' : ''}`}>
                    {p.descricao}
                  </div>
                  <Selo tom={TOM_DA_PENDENCIA[situacao]}>{situacao}</Selo>
                </div>
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-muted-foreground">
                  <span className="font-semibold text-foreground">[{departamentoDaPendencia(p)}]</span>
                  <span>· Prazo {p.prazoResposta ? formatDateBR(p.prazoResposta) : 'não definido'}</span>
                </div>
                <ResponsavelDaAtividade chave={chaveDaPendencia(p)} nome={p.responsavel} />
                {p.resposta && (
                  <div className="text-muted-foreground">
                    Resposta: <span className="text-foreground">{p.resposta}</span>
                  </div>
                )}
                <LinksDosDocumentos arquivos={p.anexos} subtitulo={p.descricao} />
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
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
                          setEditando({ p, prazo: p.prazoResposta || '' });
                        }}
                        className="font-medium text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Editar prazo
                      </button>
                      <ExecucaoDaAtividade chave={chaveDaPendencia(p)}>
                        <button
                          type="button"
                          onClick={() => setConcluindo(p)}
                          className="font-medium text-primary hover:underline inline-flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Concluir
                        </button>
                      </ExecucaoDaAtividade>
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
              {deSuprimentos && ' A situação do contrato não muda, e a minuta pode ser encaminhada com a pendência aberta.'}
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
                  onChange={(e) => escolherDepartamento(e.target.value as ObligationDepartment | '')}
                  className={CAMPO}
                >
                  <option value="">Selecione</option>
                  {departamentosDaPendencia(contract).map((d) => (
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
              <span className="font-medium text-foreground">Responsável pela tratativa (opcional)</span>
              <select
                value={nova.responsavel || ''}
                onChange={(e) => setNova({ ...nova, responsavel: e.target.value })}
                disabled={!nova.departamento}
                className={CAMPO}
              >
                <OpcoesDeResponsavel departamento={nova.departamento} />
              </select>
            </label>
            {nova.departamento === 'Comercial' && (
              <p className="text-muted-foreground">
                Pendência do Comercial: também cria uma atividade no CRM, com o mesmo responsável.
              </p>
            )}
            <Erro texto={erro} />
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(editando)}
        onClose={fechar}
        title="Editar prazo da pendência"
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
              A alteração fica no histórico da pendência
              {editando.p.prazoOriginal ? `; o prazo original (${formatDateBR(editando.p.prazoOriginal)}) é preservado` : ''}.
            </p>
            <label className="block">
              <span className="font-medium text-foreground">Prazo de resposta (obrigatório)</span>
              <input
                type="date"
                value={editando.prazo}
                onChange={(e) => setEditando({ ...editando, prazo: e.target.value })}
                className={CAMPO}
              />
            </label>
            <Erro texto={erro} />
          </div>
        )}
      </Modal>

      {concluindo && (
        <ConcluirPendenciaModal contratoId={contract.id} pendencia={concluindo} onClose={() => setConcluindo(null)} />
      )}
      {detalhe && <DetalhesDaPendenciaModal pendencia={detalhe} onClose={() => setDetalhando(null)} />}
    </>
  );
};
