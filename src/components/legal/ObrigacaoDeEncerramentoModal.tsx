import React, { useState } from 'react';
import { Ban, Check, Info, Play, Plus, ShieldCheck, X } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Contract, ObrigacaoDeEncerramento } from '../../types/estos';
import {
  formatarTotaisPorMoeda,
  formatDateBR,
  formatDateTimeBR,
  getContractDisplayCode,
  totaisDoContrato,
} from '../../utils/formatters';
import { ehMovimentacao, parteDoContrato } from '../../utils/demandasJuridicas';
import {
  AcaoNaObrigacao,
  gestorDoEncerramento,
  obrigacaoResolvida,
  rotuloDaObrigatoriedade,
} from '../../utils/planejamentoDeEncerramento';
import { Botao } from '../ui/Botao';
import { Modal } from '../ui/Modal';
import { chave } from '../../utils/minhasAtividades';
import { BotaoAssumir, ResponsavelDaAtividade } from '../atividades/AtribuicaoDaAtividade';
import { AnexosDoRegistro } from './AnexosDoRegistro';
import { Dados, LinhaDoTempo } from './BlocosDaDemanda';
import { LinhaDoDocumento } from './DocumentoSimulado';
import { SinaisDaObrigacao } from './SinaisDaObrigacaoDeEncerramento';

type Decisao = 'concluir' | 'pedir-nao-aplicavel' | 'autorizar-nao-aplicavel' | 'recusar-nao-aplicavel';

const DECISOES: Record<Decisao, { titulo: string; rotulo: string; confirmar: string }> = {
  concluir: { titulo: 'Informar conclusão', rotulo: 'Observação da conclusão (opcional)', confirmar: 'Concluir obrigação' },
  'pedir-nao-aplicavel': {
    titulo: 'Pedir "Não aplicável"',
    rotulo: 'Justificativa *',
    confirmar: 'Enviar ao gestor',
  },
  'autorizar-nao-aplicavel': {
    titulo: 'Marcar como "Não aplicável"',
    rotulo: 'Justificativa *',
    confirmar: 'Autorizar "Não aplicável"',
  },
  'recusar-nao-aplicavel': { titulo: 'Recusar o pedido', rotulo: 'Motivo da recusa *', confirmar: 'Recusar pedido' },
};

const CAMPO = 'mt-1 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm';

const Secao: React.FC<{ titulo: string; children: React.ReactNode }> = ({ titulo, children }) => (
  <section aria-label={titulo} className="space-y-3 border-t border-border/60 pt-4">
    <h3 className="text-xs font-semibold text-foreground">{titulo}</h3>
    {children}
  </section>
);

// D-132: registro individual da obrigação de encerramento, o mesmo para o gestor (no planejamento) e para o departamento
// (em Minhas Atividades). O departamento executa; o gestor acompanha e decide o "Não aplicável".
export const ObrigacaoDeEncerramentoModal: React.FC<{
  contrato: Contract;
  obrigacao: ObrigacaoDeEncerramento;
  onClose: () => void;
}> = ({ contrato, obrigacao: o, onClose }) => {
  const { atribuicaoDe, podeOperarContrato, movimentarObrigacaoDeEncerramento } = useEstOS();
  const [decisao, setDecisao] = useState<Decisao | null>(null);
  const [texto, setTexto] = useState('');
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [erro, setErro] = useState('');
  const [erroDaTratativa, setErroDaTratativa] = useState('');

  const codigo = getContractDisplayCode(contrato);
  const aberta = !obrigacaoResolvida(o);
  const gestor = aberta && podeOperarContrato(contrato.id);
  const daAtividade = chave('encerramento', o.id);
  const executor = Boolean(atribuicaoDe(daAtividade)?.podeExecutar); // D-134
  const planejamento = contrato.planejamentoEncerramento;
  const tratativas = o.historico.filter((e) => !ehMovimentacao(e));

  const mover = (acao: AcaoNaObrigacao): string => movimentarObrigacaoDeEncerramento(contrato.id, o.id, acao) ?? '';
  const abrirDecisao = (d: Decisao) => {
    setDecisao(d);
    setTexto('');
    setErro('');
  };
  const confirmar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!decisao) return;
    const falha = mover(decisao === 'concluir' ? { tipo: decisao, observacao: texto } : { tipo: decisao, justificativa: texto });
    setErro(falha);
    if (!falha) setDecisao(null);
  };
  const registrarTratativa = (e: React.FormEvent) => {
    e.preventDefault();
    const falha = mover({ tipo: 'tratativa', titulo, descricao });
    setErroDaTratativa(falha);
    if (!falha) {
      setTitulo('');
      setDescricao('');
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={o.titulo}
      subtitle={`Obrigação de encerramento · ${codigo} · ${o.departamento}`}
      size="xl"
      footer={
        <>
          <Botao variante="contorno" onClick={onClose}>
            Fechar
          </Botao>
          {!decisao && gestor && !o.pedidoDeNaoAplicavel && (
            <Botao variante="contorno" onClick={() => abrirDecisao('autorizar-nao-aplicavel')}>
              <Ban />
              Não aplicável
            </Botao>
          )}
          {!decisao && executor && !gestor && !o.pedidoDeNaoAplicavel && (
            <Botao variante="contorno" onClick={() => abrirDecisao('pedir-nao-aplicavel')}>
              <Ban />
              Pedir "Não aplicável"
            </Botao>
          )}
          <BotaoAssumir chave={daAtividade} tamanho="padrao" />
          {executor && o.status === 'Pendente' && (
            <Botao onClick={() => mover({ tipo: 'iniciar' })}>
              <Play />
              Iniciar execução
            </Botao>
          )}
          {!decisao && executor && o.status === 'Em andamento' && (
            <Botao onClick={() => abrirDecisao('concluir')}>
              <Check />
              Informar conclusão
            </Botao>
          )}
        </>
      }
    >
      <div className="space-y-5">
        <SinaisDaObrigacao obrigacao={o} />

        {o.pedidoDeNaoAplicavel && (
          <div className="space-y-2.5 rounded-xl border border-atencao/30 bg-atencao-suave p-3.5 text-xs text-atencao-forte">
            <p>
              <strong className="font-semibold">Pedido de "Não aplicável" aguardando o gestor.</strong>{' '}
              {o.pedidoDeNaoAplicavel.usuario} · {formatDateTimeBR(o.pedidoDeNaoAplicavel.data)}
            </p>
            <p className="break-words whitespace-pre-line text-foreground">{o.pedidoDeNaoAplicavel.justificativa}</p>
            {gestor && !decisao && (
              <div className="flex flex-wrap gap-2">
                <Botao tamanho="pequeno" onClick={() => setErro(mover({ tipo: 'autorizar-nao-aplicavel', justificativa: '' }))}>
                  <ShieldCheck />
                  Autorizar
                </Botao>
                <Botao variante="contorno" tamanho="pequeno" onClick={() => abrirDecisao('recusar-nao-aplicavel')}>
                  <X />
                  Recusar
                </Botao>
              </div>
            )}
          </div>
        )}

        {decisao && (
          <form
            onSubmit={confirmar}
            noValidate
            aria-label={DECISOES[decisao].titulo}
            className="space-y-3 rounded-2xl border border-border bg-muted/40 p-4"
          >
            <h3 className="text-sm font-semibold text-foreground">{DECISOES[decisao].titulo}</h3>
            <label className="block">
              <span className="text-xs font-medium text-foreground">{DECISOES[decisao].rotulo}</span>
              <textarea
                autoFocus
                rows={3}
                value={texto}
                onChange={(e) => {
                  setTexto(e.target.value);
                  setErro('');
                }}
                className={CAMPO}
              />
            </label>
            {erro && (
              <p className="text-xs text-urgente-forte" role="alert">
                {erro}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <Botao variante="contorno" tamanho="pequeno" onClick={() => setDecisao(null)}>
                Voltar
              </Botao>
              <Botao type="submit" tamanho="pequeno">
                <Check />
                {DECISOES[decisao].confirmar}
              </Botao>
            </div>
          </form>
        )}

        <Dados
          colunas="sm:grid-cols-2 lg:grid-cols-3"
          itens={[
            ['Departamento responsável', o.departamento],
            ['Responsável pela execução', <ResponsavelDaAtividade chave={daAtividade} nome={o.responsavel} detalhe />],
            ['Prazo de conclusão', formatDateBR(o.prazo)],
            ['Obrigatoriedade', rotuloDaObrigatoriedade(o)],
            ['Encaminhada', o.encaminhadaEm ? `${formatDateTimeBR(o.encaminhadaEm)} · ${o.encaminhadaPor}` : 'Ainda não encaminhada'],
            ['Conclusão', o.dataConclusao ? formatDateTimeBR(o.dataConclusao) : '—'],
          ]}
        />
        <Dados
          colunas=""
          itens={[
            ['Descrição', <span className="whitespace-pre-line">{o.descricao}</span>],
            ['Orientações complementares', o.orientacoes && <span className="whitespace-pre-line">{o.orientacoes}</span>],
            ...(o.naoAplicavel
              ? ([
                  [
                    '"Não aplicável"',
                    `${o.naoAplicavel.justificativa} · Pedido por ${o.naoAplicavel.solicitadoPor}, autorizado por ${o.naoAplicavel.autorizadoPor} em ${formatDateTimeBR(o.naoAplicavel.data)}`,
                  ],
                ] as Array<[string, React.ReactNode]>)
              : []),
          ]}
        />
        {o.referencias.length > 0 && (
          <Secao titulo="Documentos de referência">
            <div className="divide-y divide-border/60 rounded-xl border border-border">
              {o.referencias.map((f) => (
                <LinhaDoDocumento key={f.id} arquivo={f} subtitulo={`${codigo} · ${o.titulo}`} />
              ))}
            </div>
          </Secao>
        )}

        <Secao titulo="Dados do contrato">
          <Dados
            colunas="sm:grid-cols-2 lg:grid-cols-3"
            itens={[
              ['Número do contrato', <span className="font-mono">{codigo}</span>],
              [contrato.tipoParte === 'Cliente' ? 'Cliente' : 'Fornecedor', parteDoContrato(contrato)],
              ['Objeto', contrato.descricaoFormal || contrato.titulo],
              ['Vencimento', formatDateBR(contrato.dataTermino)],
              ['Valor', formatarTotaisPorMoeda(totaisDoContrato(contrato))],
              ['Responsável pela gestão', gestorDoEncerramento(contrato)],
              ['Motivo do encerramento', planejamento?.motivo],
            ]}
          />
        </Secao>

        <Secao titulo="Documentos comprobatórios">
          {o.comprovantes.length > 0 ? (
            <div className="divide-y divide-border/60 rounded-xl border border-border">
              {o.comprovantes.map((f) => (
                <LinhaDoDocumento key={f.id} arquivo={f} subtitulo={`${codigo} · ${o.titulo}`} />
              ))}
            </div>
          ) : (
            !executor && <p className="text-xs text-muted-foreground">Nenhum documento anexado pelo departamento.</p>
          )}
          {executor && (
            <AnexosDoRegistro
              anexos={[]}
              onChange={(arquivos) => arquivos.length > 0 && mover({ tipo: 'anexar', arquivos })}
              subtitulo={`${codigo} · ${o.titulo}`}
              titulo="Anexar comprovantes"
              descricao="Os arquivos escolhidos entram direto no registro da obrigação."
              registro={{ rotulo: 'Arquivos comprobatórios', situacao: '', detalhe: '' }}
            />
          )}
        </Secao>

        <Secao titulo="Tratativas e observações">
          {executor && (
            <form
              onSubmit={registrarTratativa}
              noValidate
              aria-label="Nova tratativa"
              className="space-y-2.5 rounded-2xl border border-border bg-muted/40 p-3.5"
            >
              <label className="block">
                <span className="text-xs font-medium text-foreground">Título da tratativa *</span>
                <input type="text" value={titulo} onChange={(e) => setTitulo(e.target.value)} className={CAMPO} />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-foreground">Descrição da tratativa *</span>
                <textarea rows={3} value={descricao} onChange={(e) => setDescricao(e.target.value)} className={CAMPO} />
              </label>
              {erroDaTratativa && (
                <p className="text-xs text-urgente-forte" role="alert">
                  {erroDaTratativa}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-muted-foreground">Não muda o status da obrigação.</span>
                <Botao type="submit" tamanho="pequeno">
                  <Plus />
                  Registrar tratativa
                </Botao>
              </div>
            </form>
          )}
          <LinhaDoTempo titulo="Registradas" eventos={tratativas} vazio="Nenhuma tratativa registrada." />
        </Secao>

        <Secao titulo="Histórico da obrigação">
          <LinhaDoTempo titulo="Movimentações" eventos={o.historico.filter(ehMovimentacao)} vazio="Nenhuma movimentação." />
        </Secao>

        {gestor && !executor && o.encaminhadaEm && (
          <p className="flex items-start gap-2 rounded-lg border border-border bg-muted/50 p-3 text-xs text-muted-foreground">
            <Info className="size-4 shrink-0" />
            Andamento, documentos e conclusão são registrados por {o.departamento}, em Minhas Atividades.
          </p>
        )}
      </div>
    </Modal>
  );
};
