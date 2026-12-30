import React from 'react';
import type { CampoDoTemplate, FormularioDeSolicitacao, GroupCompany, PrioridadeDaDemanda } from '../../types/estos';
import { PRIORIDADES_DA_DEMANDA, UNIDADES_OPERACIONAIS } from '../../utils/demandasJuridicas';
import { opcoesDeEmpresa, rotuloDaEmpresa } from '../../utils/formatters';
import type { DadosDaSolicitacao } from '../../utils/solicitacoes';
import { AnexosDoRegistro } from '../legal/AnexosDoRegistro';
import { Campo, classeDaArea, classeDoCampo, GrupoDeOpcoes, Opcoes, TITULO_DA_SECAO } from '../ui/Campo';

const REGISTRO = {
  rotulo: 'Arquivos da solicitação',
  situacao: 'será anexado ao enviar',
  detalhe: 'Será anexado ao enviar a solicitação',
};
const OPCAO = 'inline-flex items-center gap-2 text-sm text-foreground';

interface FormularioProps {
  formulario: FormularioDeSolicitacao;
  dados: DadosDaSolicitacao;
  onChange: (patch: Partial<DadosDaSolicitacao>) => void;
  erros?: Record<string, string>;
}

const Pergunta: React.FC<Required<Omit<FormularioProps, 'formulario'>> & { campo: CampoDoTemplate }> = ({ campo: c, dados, onChange, erros }) => {
  const erro = erros[c.id];
  const valor = dados.respostas[c.id] ?? '';
  const responder = (v: string | string[]) => onChange({ respostas: { ...dados.respostas, [c.id]: v } });
  const comum = {
    rotulo: c.pergunta || 'Pergunta sem título',
    obrigatorio: c.obrigatorio,
    orientacao: c.orientacao || undefined,
    erro,
  };
  const daLinhaInteira = 'md:col-span-2';

  if (c.tipo === 'Anexos') {
    return (
      <div className={daLinhaInteira}>
        <AnexosDoRegistro
          anexos={dados.anexosDasPerguntas[c.id] ?? []}
          onChange={(anexos) => onChange({ anexosDasPerguntas: { ...dados.anexosDasPerguntas, [c.id]: anexos } })}
          subtitulo={comum.rotulo}
          titulo={comum.rotulo}
          obrigatorio={c.obrigatorio}
          descricao={erro ?? (c.orientacao || 'Um ou mais arquivos.')}
          erro={Boolean(erro)}
          registro={{ ...REGISTRO, rotulo: comum.rotulo }}
        />
      </div>
    );
  }

  if (c.tipo === 'Seleção única' || c.tipo === 'Seleção múltipla') {
    const multipla = c.tipo === 'Seleção múltipla';
    const marcadas = Array.isArray(valor) ? valor : valor ? [valor] : [];
    return (
      <GrupoDeOpcoes {...comum} className={daLinhaInteira}>
        {c.opcoes.map((o) => (
          <label key={o} className={OPCAO}>
            <input
              type={multipla ? 'checkbox' : 'radio'}
              name={`pergunta-${c.id}`}
              checked={marcadas.includes(o)}
              onChange={() =>
                // As marcadas seguem a ordem das opções do formulário
                responder(multipla ? c.opcoes.filter((x) => (x === o ? !marcadas.includes(o) : marcadas.includes(x))) : o)
              }
            />
            {o}
          </label>
        ))}
        {!multipla && !c.obrigatorio && valor && (
          <button type="button" onClick={() => responder('')} className="text-xs font-medium text-primary hover:underline">
            Limpar resposta
          </button>
        )}
      </GrupoDeOpcoes>
    );
  }

  const texto = valor as string;
  const areaDeTexto = c.tipo === 'Texto longo' || c.tipo === 'Informação complementar';
  return (
    <Campo {...comum} className={areaDeTexto ? daLinhaInteira : 'self-end'}>
      {areaDeTexto ? (
        <textarea rows={3} value={texto} onChange={(e) => responder(e.target.value)} aria-invalid={Boolean(erro)} className={classeDaArea(erro)} />
      ) : c.tipo === 'Lista suspensa' ? (
        <select value={texto} onChange={(e) => responder(e.target.value)} aria-invalid={Boolean(erro)} className={classeDoCampo(erro)}>
          <Opcoes vazio="Selecione" itens={c.opcoes} />
        </select>
      ) : (
        <input
          type={c.tipo === 'Número' ? 'number' : c.tipo === 'Data' ? 'date' : 'text'}
          step={c.tipo === 'Número' ? 'any' : undefined}
          value={texto}
          onChange={(e) => responder(e.target.value)}
          aria-invalid={Boolean(erro)}
          className={classeDoCampo(erro)}
        />
      )}
    </Campo>
  );
};

// D-138: o formulário montado a partir do template. É o mesmo componente no cadastro da solicitação e na prévia da
// configuração, por isso a prévia é sempre igual ao que o solicitante encontra.
export const FormularioDaSolicitacao: React.FC<FormularioProps> = ({ formulario: f, dados, onChange, erros = {} }) => {
  const perguntas = f.campos.filter((c) => c.tipo !== 'Informação complementar');
  const complementares = f.campos.filter((c) => c.tipo === 'Informação complementar');
  const pede = (k: keyof typeof f.padrao) => f.padrao[k] !== 'Não pedir';
  const padrao = (k: keyof typeof f.padrao, rotulo: string) => ({ rotulo, obrigatorio: f.padrao[k] === 'Obrigatório', erro: erros[k] });
  const pergunta = (c: CampoDoTemplate) => <Pergunta key={c.id} campo={c} dados={dados} onChange={onChange} erros={erros} />;

  return (
    <>
      <section className="space-y-3">
        <h3 className={TITULO_DA_SECAO}>Dados da solicitação</h3>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Campo rotulo="Assunto" obrigatorio erro={erros.assunto} className="md:col-span-2">
            <input
              value={dados.assunto}
              onChange={(e) => onChange({ assunto: e.target.value })}
              aria-invalid={Boolean(erros.assunto)}
              className={classeDoCampo(erros.assunto)}
            />
          </Campo>
          {pede('prioridade') && (
            <Campo {...padrao('prioridade', 'Prioridade')}>
              <select
                value={dados.prioridade}
                onChange={(e) => onChange({ prioridade: e.target.value as PrioridadeDaDemanda })}
                className={classeDoCampo(erros.prioridade)}
              >
                <Opcoes vazio="Selecione" itens={PRIORIDADES_DA_DEMANDA} />
              </select>
            </Campo>
          )}
          {pede('prazo') && (
            <Campo {...padrao('prazo', 'Prazo desejado')}>
              <input type="date" value={dados.prazo} onChange={(e) => onChange({ prazo: e.target.value })} className={classeDoCampo(erros.prazo)} />
            </Campo>
          )}
          {pede('empresa') && (
            <Campo {...padrao('empresa', 'Empresa')}>
              <select
                value={dados.empresa}
                onChange={(e) => onChange({ empresa: e.target.value as GroupCompany })}
                className={classeDoCampo(erros.empresa)}
              >
                <Opcoes vazio="Selecione" itens={opcoesDeEmpresa()} rotulo={(e) => rotuloDaEmpresa(e as GroupCompany)} />
              </select>
            </Campo>
          )}
          {pede('unidade') && (
            <Campo {...padrao('unidade', 'Unidade operacional')}>
              <select value={dados.unidade} onChange={(e) => onChange({ unidade: e.target.value })} className={classeDoCampo(erros.unidade)}>
                <Opcoes vazio={f.padrao.unidade === 'Obrigatório' ? 'Selecione' : 'Não se aplica'} itens={UNIDADES_OPERACIONAIS} />
              </select>
            </Campo>
          )}
        </div>
      </section>

      {perguntas.length > 0 && (
        <section className="space-y-3">
          <h3 className={TITULO_DA_SECAO}>Perguntas do formulário</h3>
          <div className="grid grid-cols-1 gap-x-3 gap-y-4 md:grid-cols-2">{perguntas.map(pergunta)}</div>
        </section>
      )}

      <section className="space-y-3">
        <h3 className={TITULO_DA_SECAO}>Informações complementares e documentos</h3>
        <div className="grid grid-cols-1 gap-x-3 gap-y-4 md:grid-cols-2">
          {complementares.map(pergunta)}
          <Campo rotulo="Informações complementares" className="md:col-span-2">
            <textarea
              rows={3}
              value={dados.informacoes}
              onChange={(e) => onChange({ informacoes: e.target.value })}
              className={classeDaArea()}
            />
          </Campo>
          <div className="md:col-span-2">
            <AnexosDoRegistro
              anexos={dados.anexos}
              onChange={(anexos) => onChange({ anexos })}
              subtitulo="Outros documentos da solicitação"
              titulo="Outros documentos (opcional)"
              descricao="O que mais ajudar no atendimento."
              registro={REGISTRO}
            />
          </div>
        </div>
      </section>
    </>
  );
};
