import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ClipboardList, MessageSquareReply, Search } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { AnexoSelecionado, CommercialActivity } from '../../types/estos';
import { formatDateTimeBR, getContractDisplayCode } from '../../utils/formatters';
import { situacoesOperacionais, textoDasSituacoes } from '../../utils/situacaoOperacional';
import { chave } from '../../utils/minhasAtividades';
import { rotuloDoResponsavel } from '../../utils/responsavelIndividual';
import { ExecucaoDaAtividade, ResponsavelDaAtividade } from '../atividades/AtribuicaoDaAtividade';
import { Aba, Cabecalho } from '../layout/Cabecalho';
import { EstadoVazio } from '../ui/EstadoVazio';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';
import { AnexosDaResposta } from '../legal/AnexosDoRegistro';
import { Dados } from '../legal/BlocosDaDemanda';
import { LinksDosDocumentos } from '../legal/DocumentoSimulado';
import { LinkDoContrato } from '../legal/LinkDoContrato';

// CRM › Atividades: o que o Jurídico pediu ao Comercial (informações complementares).
// Cada atividade nasce de uma pendência registrada no contrato; ao ser respondida, a
// pendência fica verde e, sem outras abertas, o contrato retoma a etapa em que estava.
// D-128: também as pendências de Suprimentos nos contratos de fornecedor, que o Comercial não abre e que não mudam de situação.
// D-135: a não respondida é "Pendente" e fica na aba Abertas; a resposta aceita documentos, sempre opcionais.
type FiltroDeSituacao = CommercialActivity['situacao'] | 'Todas';

const solicitante = (a: CommercialActivity) => (a.contratoDeSuprimentos ? 'Suprimentos' : 'Jurídico');

export const AtividadesView: React.FC = () => {
  const { atividades, contracts, adjustments, proposals, openProposal, concludeCommercialActivity, nav } = useEstOS();
  const [filtro, setFiltro] = useState<FiltroDeSituacao>('Pendente');
  const [busca, setBusca] = useState('');
  const [respondendo, setRespondendo] = useState<CommercialActivity | null>(null);
  const [resposta, setResposta] = useState('');
  const [anexos, setAnexos] = useState<AnexoSelecionado[]>([]);
  const [erro, setErro] = useState('');

  const contagem = {
    Pendente: atividades.filter((a) => a.situacao === 'Pendente').length,
    Concluída: atividades.filter((a) => a.situacao === 'Concluída').length,
    Todas: atividades.length,
  };

  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return atividades.filter((a) => {
      if (filtro !== 'Todas' && a.situacao !== filtro) return false;
      if (!q) return true;
      const contrato = contracts.find((c) => c.id === a.contratoId);
      const proposta = a.propostaId ? proposals.find((p) => p.id === a.propostaId) : undefined;
      return (
        a.descricao.toLowerCase().includes(q) ||
        rotuloDoResponsavel(a.responsavel).toLowerCase().includes(q) ||
        (contrato ? getContractDisplayCode(contrato) : a.contratoDeSuprimentos || '').toLowerCase().includes(q) ||
        (proposta?.numero || '').toLowerCase().includes(q)
      );
    });
  }, [atividades, contracts, proposals, filtro, busca]);

  const abrirResposta = (a: CommercialActivity) => {
    setResposta('');
    setAnexos([]);
    setErro('');
    setRespondendo(a);
  };

  // D-133: aberta por Minhas Atividades ou pelo sino, já na resposta; a concluída fica sozinha na lista
  useEffect(() => {
    const a = atividades.find((x) => x.id === nav.selectedAtividadeId);
    if (!a) return;
    setFiltro(a.situacao);
    setBusca(a.situacao === 'Pendente' ? '' : a.descricao);
    if (a.situacao === 'Pendente') abrirResposta(a);
  }, [nav]);

  const concluir = () => {
    if (!respondendo) return;
    const falha = concludeCommercialActivity(respondendo.id, resposta, anexos);
    if (falha) setErro(falha);
    else setRespondendo(null);
  };
  const contratoDaResposta = respondendo && contracts.find((c) => c.id === respondendo.contratoId);

  return (
    <div className="entrada-em-cascata space-y-6">
      <Cabecalho
        titulo="Atividades"
        descricao="Informações complementares solicitadas pelo Jurídico e por Suprimentos"
        abas={
          <>
            <Aba ativa={filtro === 'Pendente'} onClick={() => setFiltro('Pendente')} contador={contagem.Pendente}>
              Abertas
            </Aba>
            <Aba ativa={filtro === 'Concluída'} onClick={() => setFiltro('Concluída')} contador={contagem.Concluída}>
              Concluídas
            </Aba>
            <Aba ativa={filtro === 'Todas'} onClick={() => setFiltro('Todas')} contador={contagem.Todas}>
              Todas
            </Aba>
          </>
        }
      />

      <div className="bg-card border border-border rounded-3xl shadow-cartao p-3.5">
        <div className="relative">
          <Search className="w-4 h-4 text-muted-foreground/70 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por descrição, responsável, contrato ou proposta..."
            className="w-full pl-9 pr-3 h-10 py-2 text-sm border border-input rounded-xl focus:outline-none focus:ring-4 focus:ring-ring/15 focus:border-ring"
          />
        </div>
      </div>

      <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
        {lista.length === 0 ? (
          <EstadoVazio
            semMoldura
            icone={ClipboardList}
            titulo={
              filtro === 'Pendente'
                ? 'Nenhuma atividade aberta'
                : filtro === 'Concluída'
                ? 'Nenhuma atividade concluída'
                : 'Nenhuma atividade registrada'
            }
            descricao="As atividades são criadas quando o Jurídico ou Suprimentos pede informações complementares em um contrato."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="tabela w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                  <th className="py-3 px-4">Informação solicitada</th>
                  <th className="py-3 px-4">Contrato</th>
                  <th className="py-3 px-4">Proposta</th>
                  <th className="py-3 px-4">Responsável</th>
                  <th className="py-3 px-4">Situação</th>
                  <th className="py-3 px-4">Resposta</th>
                  <th className="py-3 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {lista.map((a) => {
                  const contrato = contracts.find((c) => c.id === a.contratoId);
                  const proposta = a.propostaId ? proposals.find((p) => p.id === a.propostaId) : undefined;
                  return (
                    <tr key={a.id} className="hover:bg-muted/40 transition-colors">
                      <td className="py-3 px-4 max-w-[320px]">
                        <div className="font-medium text-foreground">{a.descricao}</div>
                        <div className="text-xs text-muted-foreground">
                          {solicitante(a)} · {a.criadaPor} · {formatDateTimeBR(a.criadaEm)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        {contrato ? (
                          <LinkDoContrato
                            contratoId={contrato.id}
                            className="font-mono font-semibold text-primary hover:underline"
                          >
                            {getContractDisplayCode(contrato)}
                          </LinkDoContrato>
                        ) : a.contratoDeSuprimentos ? (
                          <span className="font-mono font-semibold text-foreground">{a.contratoDeSuprimentos}</span>
                        ) : (
                          '—'
                        )}
                        {contrato && <div className="text-muted-foreground">{textoDasSituacoes(situacoesOperacionais(contrato, adjustments))}</div>}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        {proposta ? (
                          <button
                            type="button"
                            onClick={() => openProposal(proposta.id)}
                            className="font-mono text-primary hover:underline"
                          >
                            {proposta.numero} ({proposta.versao})
                          </button>
                        ) : (
                          <span className="text-muted-foreground/70">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-foreground whitespace-nowrap">
                        <ResponsavelDaAtividade chave={chave('comerciais', a.id)} nome={a.responsavel} />
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={a.situacao} />
                      </td>
                      <td className="py-3 px-4 text-xs text-muted-foreground max-w-[260px]">
                        {a.resposta ? (
                          <>
                            <div className="text-foreground">{a.resposta}</div>
                            <div>
                              {a.concluidaPor} · {a.concluidaEm ? formatDateTimeBR(a.concluidaEm) : ''}
                            </div>
                          </>
                        ) : a.situacao === 'Concluída' ? (
                          <span>Marcada como atendida {a.contratoDeSuprimentos ? 'por Suprimentos' : 'pelo Jurídico'}{a.concluidaPor ? ` (${a.concluidaPor})` : ''}</span>
                        ) : (
                          <span className="text-muted-foreground/70 italic">Aguardando resposta</span>
                        )}
                        <LinksDosDocumentos arquivos={a.anexos} subtitulo={a.descricao} />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {a.situacao === 'Pendente' ? (
                          <ExecucaoDaAtividade
                            chave={chave('comerciais', a.id)}
                            senao={<span className="text-xs text-muted-foreground/70">—</span>}
                          >
                            <button
                              type="button"
                              onClick={() => abrirResposta(a)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-primary-foreground bg-primary rounded-lg hover:bg-primary/90"
                            >
                              <MessageSquareReply className="w-3.5 h-3.5" />
                              <span>Responder</span>
                            </button>
                          </ExecucaoDaAtividade>
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-bom inline-block" aria-label="Concluída" />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(respondendo)}
        onClose={() => setRespondendo(null)}
        title="Responder atividade"
        footer={
          <>
            <button
              type="button"
              onClick={() => setRespondendo(null)}
              className="px-4 py-2 text-sm font-medium text-foreground bg-card border border-input rounded-xl"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={concluir}
              className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded-xl hover:bg-primary/90"
            >
              Registrar resposta e concluir
            </button>
          </>
        }
      >
        <div className="space-y-4 text-sm">
          {respondendo && (
            <Dados
              itens={[
                ['Informação solicitada', respondendo.descricao],
                [
                  'Contrato vinculado',
                  contratoDaResposta
                    ? `${getContractDisplayCode(contratoDaResposta)} · ${contratoDaResposta.titulo}`
                    : respondendo.contratoDeSuprimentos,
                ],
                ['Departamento solicitante', solicitante(respondendo)],
                ['Responsável pela solicitação', `${respondendo.criadaPor} · ${formatDateTimeBR(respondendo.criadaEm)}`],
              ]}
            />
          )}
          <p className="text-muted-foreground">
            A resposta é registrada no histórico do contrato.
            {!respondendo?.contratoDeSuprimentos &&
              ' Se não houver outras pendências abertas, o contrato retoma automaticamente a etapa em que estava.'}
          </p>
          <label className="block">
            <span className="text-xs font-medium text-foreground">Resposta *</span>
            <textarea
              rows={4}
              value={resposta}
              onChange={(e) => {
                setResposta(e.target.value);
                setErro('');
              }}
              aria-invalid={Boolean(erro)}
              className={`mt-1 w-full px-3 py-1.5 text-sm bg-card border rounded-lg ${erro ? 'border-urgente' : 'border-input'}`}
            />
            {erro && (
              <span className="mt-1 block text-xs text-urgente-forte" role="alert">
                {erro}
              </span>
            )}
          </label>
          <AnexosDaResposta anexos={anexos} onChange={setAnexos} subtitulo={respondendo?.descricao ?? ''} />
        </div>
      </Modal>
    </div>
  );
};
