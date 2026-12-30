import React, { useState } from 'react';
import { Check, Info, UserPlus } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { ObligationDepartment } from '../../types/estos';
import { elegiveis, LinhaDeAtribuicao } from '../../utils/atribuicaoDeAtividades';
import { formatDateBR, formatDateTimeBR } from '../../utils/formatters';
import { rotuloDoResponsavel, SEM_RESPONSAVEL } from '../../utils/responsavelIndividual';
import { Dados } from '../legal/BlocosDaDemanda';
import { Botao } from '../ui/Botao';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';

// D-134: a parte visível da gestão central de responsáveis, a mesma em todos os módulos. Cada tela informa só a chave da
// atividade; o que a pessoa pode fazer vem de `atribuicaoDe`, e as ações conferem tudo de novo ao gravar.

const CAMPO = 'mt-1 h-10 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm';

export const BotaoAssumir: React.FC<{ chave: string; tamanho?: 'padrao' | 'pequeno' }> = ({ chave, tamanho = 'pequeno' }) => {
  const { atribuicaoDe, assumirAtividade } = useEstOS();
  const [gravando, setGravando] = useState(false);
  const atribuicao = atribuicaoDe(chave);
  if (!atribuicao?.podeAssumir) return null;
  return (
    <Botao
      tamanho={tamanho}
      disabled={gravando}
      aria-label={`Assumir atividade: ${atribuicao.atividade.descricao}`}
      onClick={() => {
        setGravando(true);
        void assumirAtividade(chave).finally(() => setGravando(false));
      }}
    >
      <UserPlus />
      Assumir atividade
    </Botao>
  );
};

/** A execução do módulo, para quem pode executar. Sem responsável, quem é do departamento vê "Assumir atividade" no lugar. */
export const ExecucaoDaAtividade: React.FC<{ chave: string; senao?: React.ReactNode; children: React.ReactNode }> = ({
  chave,
  senao = null,
  children,
}) => {
  const atribuicao = useEstOS().atribuicaoDe(chave);
  if (atribuicao?.podeExecutar) return <>{children}</>;
  return atribuicao?.podeAssumir ? <BotaoAssumir chave={chave} /> : <>{senao}</>;
};

const oQueAconteceu = (r: LinhaDeAtribuicao): string => {
  if (r.tipo === 'Criação') return r.para ? `Criada com responsável: ${r.para}` : 'Criada sem responsável';
  if (r.tipo === 'Assunção') return `Assumida por ${r.para}`;
  if (r.tipo === 'Atribuição') return `Atribuída a ${r.para}`;
  if (!r.de && !r.para) return `Transferida para ${r.departamento}, sem responsável`;
  return `Transferida: ${r.de ?? SEM_RESPONSAVEL} → ${r.para ?? SEM_RESPONSAVEL}`;
};

const HistoricoDeAtribuicoes: React.FC<{ historico: LinhaDeAtribuicao[] }> = ({ historico }) => (
  <section aria-label="Histórico de atribuições" className="space-y-2 border-t border-border/60 pt-4">
    <h3 className="text-xs font-semibold text-foreground">Histórico de atribuições</h3>
    <ol className="divide-y divide-border/60 text-xs">
      {historico.map((r) => (
        <li key={r.id} className="space-y-0.5 py-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="font-medium text-foreground">
              {r.anterior ? (r.para ? `Responsável: ${r.para}` : SEM_RESPONSAVEL) : oQueAconteceu(r)}
            </span>
            <span className="text-muted-foreground tabular-nums">
              {[r.usuario, r.data && formatDateTimeBR(r.data)].filter(Boolean).join(' · ')}
            </span>
          </div>
          <div className="text-muted-foreground">
            Departamento: {r.departamentoAnterior ? `${r.departamentoAnterior} → ${r.departamento}` : r.departamento}
          </div>
          {r.motivo && <div className="break-words whitespace-pre-line text-foreground">Motivo: {r.motivo}</div>}
          {r.anterior && (
            <div className="text-muted-foreground">
              {r.data ? 'Data da criação. ' : 'Criada antes do histórico de atribuições, sem data registrada. '}
              Mudanças de responsável anteriores ao histórico estão no registro original.
            </div>
          )}
        </li>
      ))}
    </ol>
  </section>
);

const JanelaDeAtribuicao: React.FC<{ chave: string; onClose: () => void }> = ({ chave, onClose }) => {
  const { atribuicaoDe, atribuirAtividade, pessoas } = useEstOS();
  const atribuicao = atribuicaoDe(chave);
  const [departamento, setDepartamento] = useState<ObligationDepartment | undefined>(atribuicao?.atividade.departamento);
  const [responsavel, setResponsavel] = useState('');
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState('');
  const [gravando, setGravando] = useState(false);
  if (!atribuicao || !departamento) return null;
  const { atividade: a, podeAtribuir, podeAssumir, departamentos, historico } = atribuicao;
  const outroDepartamento = departamento !== a.departamento;
  const transfere = Boolean(a.responsavel) || outroDepartamento;

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation(); // a janela pode estar sobre outro formulário
    setGravando(true);
    const falha = await atribuirAtividade(chave, { departamento, responsavel, motivo });
    setGravando(false);
    if (falha) setErro(falha);
    else onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Responsável pela atividade"
      subtitle={`${a.referencia} · ${a.descricao}`}
      size="md"
      footer={
        <>
          <Botao variante="contorno" onClick={onClose}>
            Fechar
          </Botao>
          {podeAssumir && <BotaoAssumir chave={chave} tamanho="padrao" />}
          {podeAtribuir && (
            <Botao type="submit" form="atribuicao-da-atividade" variante={podeAssumir ? 'contorno' : 'principal'} disabled={gravando}>
              <Check />
              {transfere ? 'Transferir' : 'Atribuir'}
            </Botao>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <Dados
          colunas="grid-cols-2"
          itens={[
            ['Departamento responsável', a.departamento],
            ['Responsável', a.responsavel ?? SEM_RESPONSAVEL],
            ['Origem', a.origem],
            ['Prazo', a.prazo ? formatDateBR(a.prazo) : 'Sem prazo'],
            ['Situação', <StatusBadge status={a.situacao} />],
          ]}
        />

        {podeAtribuir ? (
          <form id="atribuicao-da-atividade" onSubmit={salvar} noValidate className="space-y-3 rounded-2xl border border-border bg-muted/40 p-4">
            <h3 className="text-sm font-semibold text-foreground">{a.responsavel ? 'Alterar responsável' : 'Atribuir responsável'}</h3>
            {departamentos.length > 1 && (
              <label className="block">
                <span className="text-xs font-medium text-foreground">Departamento</span>
                <select
                  value={departamento}
                  onChange={(e) => {
                    setDepartamento(e.target.value as ObligationDepartment);
                    setResponsavel('');
                    setErro('');
                  }}
                  className={CAMPO}
                >
                  {departamentos.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="block">
              <span className="text-xs font-medium text-foreground">
                {a.responsavel ? 'Novo responsável' : 'Responsável'} {!outroDepartamento && <span className="text-urgente">*</span>}
              </span>
              <select
                value={responsavel}
                onChange={(e) => {
                  setResponsavel(e.target.value);
                  setErro('');
                }}
                className={CAMPO}
              >
                <option value="">{outroDepartamento ? SEM_RESPONSAVEL : 'Selecione'}</option>
                {elegiveis(pessoas, departamento)
                  .filter((p) => p.nome !== a.responsavel)
                  .map((p) => (
                    <option key={p.id} value={p.nome}>
                      {p.nome} ({p.cargo})
                    </option>
                  ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Motivo (opcional)</span>
              <textarea
                rows={2}
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                className="mt-1 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm"
              />
            </label>
            {erro && (
              <p className="text-xs text-urgente-forte" role="alert">
                {erro}
              </p>
            )}
            <p className="text-xs text-muted-foreground">A situação, os documentos e o histórico da atividade não mudam.</p>
          </form>
        ) : (
          a.responsavel && (
            <p className="flex items-start gap-2 rounded-lg border border-border bg-muted/50 p-3 text-xs text-muted-foreground">
              <Info className="size-4 shrink-0" />
              {a.grupo === 'Concluída' || a.grupo === 'Encerrada'
                ? 'A atividade já foi encerrada: o responsável não muda mais.'
                : `Só o gestor do departamento ${a.departamento} ou o Administrador altera o responsável.`}
            </p>
          )
        )}

        <HistoricoDeAtribuicoes historico={historico} />
      </div>
    </Modal>
  );
};

/**
 * Nome do responsável em listas e detalhes. Abre a janela com o histórico de atribuições e, para o gestor do departamento ou
 * o Administrador, com a definição do responsável. `nome` é o do registro, para o que ainda não é uma atividade.
 */
export const ResponsavelDaAtividade: React.FC<{ chave: string; nome?: string; detalhe?: boolean }> = ({ chave, nome, detalhe }) => {
  const [aberta, setAberta] = useState(false);
  const atribuicao = useEstOS().atribuicaoDe(chave);
  if (!atribuicao) return <span>{rotuloDoResponsavel(nome)}</span>;
  const { atividade: a, podeAtribuir } = atribuicao;
  const acao = podeAtribuir ? (a.responsavel ? 'Alterar responsável' : 'Atribuir responsável') : detalhe ? 'Histórico de atribuições' : '';
  return (
    <>
      <button
        type="button"
        onClick={() => setAberta(true)}
        title="Responsável e histórico de atribuições"
        aria-label={`Responsável: ${a.responsavel ?? SEM_RESPONSAVEL}. ${acao || 'Histórico de atribuições'}`}
        className="group rounded text-left outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
      >
        <span className={`block group-hover:text-primary ${a.responsavel ? '' : 'text-muted-foreground italic'}`}>
          {a.responsavel ?? SEM_RESPONSAVEL}
        </span>
        {acao && <span className="block text-xs font-medium whitespace-nowrap text-primary group-hover:underline">{acao}</span>}
      </button>
      {aberta && <JanelaDeAtribuicao chave={chave} onClose={() => setAberta(false)} />}
    </>
  );
};

/** Responsável no cadastro de uma atividade: opcional, só com as pessoas do departamento escolhido. */
export const OpcoesDeResponsavel: React.FC<{ departamento: string }> = ({ departamento }) => {
  const { pessoas } = useEstOS();
  return (
    <>
      <option value="">{SEM_RESPONSAVEL}</option>
      {elegiveis(pessoas, departamento).map((p) => (
        <option key={p.id} value={p.nome}>
          {p.nome} ({p.cargo})
        </option>
      ))}
    </>
  );
};
