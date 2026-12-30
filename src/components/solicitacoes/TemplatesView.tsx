import React, { useState } from 'react';
import { Copy, LayoutTemplate, Pencil, Plus, Power } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import type { TemplateDeSolicitacao } from '../../types/estos';
import { formatDateTimeBR } from '../../utils/formatters';
import { departamentosConfiguraveis, type DadosDoTemplate } from '../../utils/templatesDeSolicitacao';
import { Cabecalho } from '../layout/Cabecalho';
import { Botao } from '../ui/Botao';
import { EstadoVazio } from '../ui/EstadoVazio';
import { Selo } from '../ui/Selo';
import { TemplateFormModal } from './TemplateFormModal';

const CAMPO = 'h-10 w-full min-w-0 truncate rounded-xl border border-input bg-card px-3 py-2 text-sm';

const CartaoDoTemplate: React.FC<{ template: TemplateDeSolicitacao; aoEditar: () => void; aoDuplicar: () => void }> = ({
  template: t,
  aoEditar,
  aoDuplicar,
}) => {
  const { salvarTemplate } = useEstOS();
  const perguntas = t.campos.length;
  return (
    <li className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-5 shadow-cartao">
      <div className="space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 text-sm font-semibold break-words text-foreground">{t.nome}</h3>
          <Selo tom={t.ativo ? 'bom' : 'neutro'}>{t.ativo ? 'Ativo' : 'Inativo'}</Selo>
        </div>
        <p className="text-xs text-muted-foreground">
          {t.tipo} · {perguntas === 1 ? '1 pergunta' : `${perguntas} perguntas`} · versão {t.versao}
        </p>
        {t.descricao && <p className="text-xs leading-relaxed break-words text-foreground">{t.descricao}</p>}
      </div>
      <div className="mt-auto space-y-3">
        <p className="text-xs text-muted-foreground tabular-nums">
          Atualizado por {t.atualizadoPor} em {formatDateTimeBR(t.atualizadoEm)}
        </p>
        <div className="flex flex-wrap gap-2 border-t border-border/60 pt-3">
          <Botao variante="contorno" tamanho="pequeno" aria-label={`Editar ${t.nome}`} onClick={aoEditar}>
            <Pencil />
            Editar
          </Botao>
          <Botao variante="contorno" tamanho="pequeno" aria-label={`Duplicar ${t.nome}`} onClick={aoDuplicar}>
            <Copy />
            Duplicar
          </Botao>
          <Botao
            variante="contorno"
            tamanho="pequeno"
            aria-label={`${t.ativo ? 'Desativar' : 'Ativar'} ${t.nome}`}
            onClick={() => salvarTemplate({ ...t, ativo: !t.ativo }, t.id)}
          >
            <Power />
            {t.ativo ? 'Desativar' : 'Ativar'}
          </Botao>
        </div>
      </div>
    </li>
  );
};

// D-138: configuração dos formulários, por departamento. Desativar tira o template do cadastro; as solicitações enviadas
// guardam a versão que usaram.
export const TemplatesView: React.FC<{ abas: React.ReactNode }> = ({ abas }) => {
  const { templates, currentUser } = useEstOS();
  const configuraveis = departamentosConfiguraveis(currentUser);
  const [departamento, setDepartamento] = useState('');
  const [situacao, setSituacao] = useState('');
  const [aberto, setAberto] = useState<{ template?: TemplateDeSolicitacao; copia?: DadosDoTemplate } | null>(null);

  const visiveis = templates.filter(
    (t) =>
      configuraveis.includes(t.departamento) &&
      (!departamento || t.departamento === departamento) &&
      (!situacao || t.ativo === (situacao === 'Ativos'))
  );
  const grupos = configuraveis
    .map((d) => ({ departamento: d, templates: visiveis.filter((t) => t.departamento === d).sort((a, b) => a.nome.localeCompare(b.nome)) }))
    .filter((g) => g.templates.length > 0);

  return (
    <div className="entrada-em-cascata space-y-6">
      <Cabecalho
        titulo="Configuração de Templates de Solicitação"
        descricao={configuraveis.length === 1 ? `Formulários que os outros departamentos preenchem para ${configuraveis[0]}` : 'Formulários de todos os departamentos'}
        abas={abas}
        acoes={
          <Botao variante="laranja" tamanho="grande" onClick={() => setAberto({})}>
            <Plus />
            <span>Novo template</span>
          </Botao>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:max-w-xl">
        {configuraveis.length > 1 && (
          <select aria-label="Filtrar por departamento" value={departamento} onChange={(e) => setDepartamento(e.target.value)} className={CAMPO}>
            <option value="">Todos os departamentos</option>
            {configuraveis.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        )}
        <select aria-label="Filtrar por situação" value={situacao} onChange={(e) => setSituacao(e.target.value)} className={CAMPO}>
          <option value="">Ativos e inativos</option>
          <option value="Ativos">Ativos</option>
          <option value="Inativos">Inativos</option>
        </select>
      </div>

      {grupos.length === 0 ? (
        <EstadoVazio
          icone={LayoutTemplate}
          titulo="Nenhum template encontrado"
          descricao="Sem um template ativo, o departamento não recebe solicitações."
          acao={
            <Botao variante="contorno" onClick={() => setAberto({})}>
              <Plus />
              Novo template
            </Botao>
          }
        />
      ) : (
        grupos.map((g) => (
          <section key={g.departamento} aria-label={`Templates de ${g.departamento}`} className="space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              {g.departamento}
              <Selo>{g.templates.length}</Selo>
            </h2>
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {g.templates.map((t) => (
                <CartaoDoTemplate
                  key={t.id}
                  template={t}
                  aoEditar={() => setAberto({ template: t })}
                  aoDuplicar={() => setAberto({ copia: { ...t, nome: `Cópia de ${t.nome}` } })}
                />
              ))}
            </ul>
          </section>
        ))
      )}

      {aberto && (
        <TemplateFormModal
          template={aberto.template}
          copia={aberto.copia}
          departamentoInicial={configuraveis.find((d) => d === departamento) ?? configuraveis[0]}
          onClose={() => setAberto(null)}
        />
      )}
    </div>
  );
};
