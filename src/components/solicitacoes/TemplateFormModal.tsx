import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Check, Plus, Trash2 } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import type { CampoDoTemplate, ExigenciaDoCampo, ObligationDepartment, TemplateDeSolicitacao, TipoDeCampo } from '../../types/estos';
import { SOLICITACAO_EM_BRANCO } from '../../utils/solicitacoes';
import {
  CAMPOS_PADRAO,
  departamentosConfiguraveis,
  errosDoTemplate,
  EXIGENCIAS,
  formularioDoTemplate,
  limparTemplate,
  novoCampo,
  temOpcoes,
  TIPOS_DE_CAMPO,
  type DadosDoTemplate,
} from '../../utils/templatesDeSolicitacao';
import { Botao } from '../ui/Botao';
import { AvisoDeErros, Campo, classeDaArea, classeDoCampo, TITULO_DA_SECAO } from '../ui/Campo';
import { Modal } from '../ui/Modal';
import { FormularioDaSolicitacao } from './FormularioDaSolicitacao';

const BOTAO_DO_ICONE =
  'grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-4 focus-visible:ring-ring/25 disabled:pointer-events-none disabled:opacity-40';

const novoId = () => `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

const itens = (valores: string[]) =>
  valores.map((v) => (
    <option key={v} value={v}>
      {v}
    </option>
  ));

const PerguntaNoConstrutor: React.FC<{
  campo: CampoDoTemplate;
  numero: number;
  total: number;
  erros: Record<string, string>;
  onChange: (patch: Partial<CampoDoTemplate>) => void;
  aoMover: (passo: -1 | 1) => void;
  aoRemover: () => void;
}> = ({ campo: c, numero, total, erros, onChange, aoMover, aoRemover }) => (
  <li className="space-y-3 rounded-2xl border border-border bg-muted/30 p-4" aria-label={`Pergunta ${numero}`}>
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-semibold text-foreground">Pergunta {numero}</span>
      <span className="flex items-center gap-0.5">
        <button type="button" className={BOTAO_DO_ICONE} disabled={numero === 1} onClick={() => aoMover(-1)} aria-label={`Subir a pergunta ${numero}`} title="Subir">
          <ArrowUp className="size-4" aria-hidden="true" />
        </button>
        <button type="button" className={BOTAO_DO_ICONE} disabled={numero === total} onClick={() => aoMover(1)} aria-label={`Descer a pergunta ${numero}`} title="Descer">
          <ArrowDown className="size-4" aria-hidden="true" />
        </button>
        <button type="button" className={`${BOTAO_DO_ICONE} hover:text-urgente`} onClick={aoRemover} aria-label={`Remover a pergunta ${numero}`} title="Remover">
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
      </span>
    </div>
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      <Campo rotulo="Nome da pergunta" obrigatorio erro={erros[`pergunta:${c.id}`]} className="md:col-span-2">
        <input value={c.pergunta} onChange={(e) => onChange({ pergunta: e.target.value })} className={classeDoCampo(erros[`pergunta:${c.id}`])} />
      </Campo>
      <Campo rotulo="Tipo de resposta" obrigatorio>
        <select value={c.tipo} onChange={(e) => onChange({ tipo: e.target.value as TipoDeCampo })} className={classeDoCampo()}>
          {itens(TIPOS_DE_CAMPO)}
        </select>
      </Campo>
      <Campo rotulo="Descrição ou orientação" className="md:col-span-2">
        <input value={c.orientacao} onChange={(e) => onChange({ orientacao: e.target.value })} className={classeDoCampo()} />
      </Campo>
      <label className="flex items-center gap-2 text-sm text-foreground md:mt-7">
        <input type="checkbox" checked={c.obrigatorio} onChange={(e) => onChange({ obrigatorio: e.target.checked })} />
        Resposta obrigatória
      </label>
      {temOpcoes(c.tipo) && (
        <Campo rotulo="Opções, uma por linha" obrigatorio erro={erros[`opcoes:${c.id}`]} className="md:col-span-3">
          <textarea
            rows={Math.max(3, c.opcoes.length)}
            value={c.opcoes.join('\n')}
            onChange={(e) => onChange({ opcoes: e.target.value.split('\n') })}
            className={classeDaArea(erros[`opcoes:${c.id}`])}
          />
        </Campo>
      )}
    </div>
  </li>
);

const emBranco = (departamento: ObligationDepartment): DadosDoTemplate => ({
  nome: '',
  descricao: '',
  departamento,
  tipo: '',
  ativo: true,
  campos: [],
  padrao: { prioridade: 'Obrigatório', prazo: 'Opcional', empresa: 'Não pedir', unidade: 'Não pedir' },
});

// D-138: cadastro e construtor do template. A prévia é o próprio formulário do solicitante, com o que está na tela.
export const TemplateFormModal: React.FC<{
  template?: TemplateDeSolicitacao; // edição
  copia?: DadosDoTemplate; // duplicação: só vira template ao salvar
  departamentoInicial: ObligationDepartment;
  onClose: () => void;
}> = ({ template, copia, departamentoInicial, onClose }) => {
  const { currentUser, templates, salvarTemplate } = useEstOS();
  const [dados, setDados] = useState<DadosDoTemplate>(() => {
    const origem = template ?? copia;
    return origem ? { ...formularioDoTemplate(origem), ativo: origem.ativo } : emBranco(departamentoInicial);
  });
  const [erros, setErros] = useState<Record<string, string>>({});
  const [previa, setPrevia] = useState(false);
  const [respostas, setRespostas] = useState(SOLICITACAO_EM_BRANCO);
  const { campos } = dados;

  const mudar = (patch: Partial<DadosDoTemplate>) => {
    const novos = { ...dados, ...patch };
    setDados(novos);
    if (Object.keys(erros).length > 0) {
      const restantes = errosDoTemplate(novos);
      setErros((e) => Object.fromEntries(Object.keys(e).flatMap((k) => (restantes[k] ? [[k, restantes[k]]] : []))));
    }
  };
  const mudarCampo = (id: string, patch: Partial<CampoDoTemplate>) =>
    mudar({ campos: campos.map((c) => (c.id === id ? { ...c, ...patch } : c)) });
  const mover = (i: number, passo: -1 | 1) => {
    const ordem = [...campos];
    [ordem[i], ordem[i + passo]] = [ordem[i + passo], ordem[i]];
    mudar({ campos: ordem });
  };

  const salvar = (e: React.FormEvent) => {
    e.preventDefault();
    const faltas = errosDoTemplate(dados);
    setErros(faltas);
    if (Object.keys(faltas).length > 0) {
      setPrevia(false);
      return;
    }
    if (salvarTemplate(dados, template?.id)) onClose();
  };

  const tipos = [...new Set(templates.filter((t) => t.departamento === dados.departamento).map((t) => t.tipo))];

  return (
    <Modal
      open
      onClose={onClose}
      size="xl"
      title={template ? `Editar template · ${template.nome}` : copia ? 'Duplicar template' : 'Novo template'}
      subtitle={
        template
          ? `Versão ${template.versao}. Mudanças no formulário criam uma versão nova; as solicitações enviadas mantêm a versão usada.`
          : 'Formulário que os outros departamentos preenchem ao fazer este pedido.'
      }
      footer={
        <>
          <AvisoDeErros total={Object.keys(erros).length} />
          <Botao variante="contorno" onClick={onClose}>
            Cancelar
          </Botao>
          <Botao type="submit" form="template-form">
            <Check />
            {template ? 'Salvar alterações' : 'Criar template'}
          </Botao>
        </>
      }
    >
      <div className="space-y-5">
        <div role="group" aria-label="Montagem ou prévia" className="inline-flex rounded-xl border border-border bg-muted/50 p-1">
          {[false, true].map((v) => (
            <button
              key={String(v)}
              type="button"
              aria-pressed={previa === v}
              onClick={() => setPrevia(v)}
              className={`h-8 rounded-lg px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/25 ${
                previa === v ? 'bg-card text-foreground shadow-cartao' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {v ? 'Prévia' : 'Montagem'}
            </button>
          ))}
        </div>

        {previa && (
          <div role="region" aria-label="Prévia do formulário" className="space-y-6">
            <p className="text-xs text-muted-foreground">
              É assim que o solicitante vê o formulário. Você pode preencher para testar; nada é enviado nem guardado.
            </p>
            <FormularioDaSolicitacao formulario={limparTemplate(dados)} dados={respostas} onChange={(p) => setRespostas((r) => ({ ...r, ...p }))} />
          </div>
        )}

        <form id="template-form" onSubmit={salvar} noValidate hidden={previa} className="space-y-6">
          <section className="space-y-3">
            <h3 className={TITULO_DA_SECAO}>Identificação do template</h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <Campo rotulo="Nome do template" obrigatorio erro={erros.nome}>
                <input value={dados.nome} onChange={(e) => mudar({ nome: e.target.value })} className={classeDoCampo(erros.nome)} />
              </Campo>
              <Campo rotulo="Departamento destinatário" obrigatorio>
                <select
                  value={dados.departamento}
                  onChange={(e) => mudar({ departamento: e.target.value as ObligationDepartment })}
                  className={classeDoCampo()}
                >
                  {itens(departamentosConfiguraveis(currentUser))}
                </select>
              </Campo>
              <Campo rotulo="Tipo de solicitação" obrigatorio erro={erros.tipo}>
                <input
                  value={dados.tipo}
                  list="tipos-de-solicitacao"
                  onChange={(e) => mudar({ tipo: e.target.value })}
                  placeholder="Escolha um existente ou escreva um novo"
                  className={classeDoCampo(erros.tipo)}
                />
              </Campo>
              <datalist id="tipos-de-solicitacao">
                {tipos.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
              <Campo rotulo="Situação" obrigatorio>
                <select value={dados.ativo ? 'Ativo' : 'Inativo'} onChange={(e) => mudar({ ativo: e.target.value === 'Ativo' })} className={classeDoCampo()}>
                  {itens(['Ativo', 'Inativo'])}
                </select>
              </Campo>
              <Campo rotulo="Descrição e finalidade" className="md:col-span-2">
                <textarea rows={2} value={dados.descricao} onChange={(e) => mudar({ descricao: e.target.value })} className={classeDaArea()} />
              </Campo>
            </div>
          </section>

          <section className="space-y-3">
            <h3 className={TITULO_DA_SECAO}>Dados pedidos em qualquer solicitação</h3>
            <p className="text-xs text-muted-foreground">
              Assunto, informações complementares e outros documentos estão sempre no formulário.
            </p>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {CAMPOS_PADRAO.map((p) => (
                <Campo key={p.id} rotulo={p.rotulo}>
                  <select
                    value={dados.padrao[p.id]}
                    onChange={(e) => mudar({ padrao: { ...dados.padrao, [p.id]: e.target.value as ExigenciaDoCampo } })}
                    className={classeDoCampo()}
                  >
                    {itens(EXIGENCIAS)}
                  </select>
                </Campo>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h3 className={TITULO_DA_SECAO}>Perguntas ({campos.length})</h3>
            {campos.length === 0 && <p className="text-xs text-muted-foreground">Nenhuma pergunta ainda. Adicione as que o departamento precisa.</p>}
            <ol className="space-y-3">
              {campos.map((c, i) => (
                <PerguntaNoConstrutor
                  key={c.id}
                  campo={c}
                  numero={i + 1}
                  total={campos.length}
                  erros={erros}
                  onChange={(patch) => mudarCampo(c.id, patch)}
                  aoMover={(passo) => mover(i, passo)}
                  aoRemover={() => mudar({ campos: campos.filter((x) => x.id !== c.id) })}
                />
              ))}
            </ol>
            <Botao variante="contorno" onClick={() => mudar({ campos: [...campos, novoCampo(novoId())] })}>
              <Plus />
              Adicionar pergunta
            </Botao>
          </section>
        </form>
      </div>
    </Modal>
  );
};
