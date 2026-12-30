import React, { useState } from 'react';
import { Info, Send } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import type { ObligationDepartment } from '../../types/estos';
import { telaDeControle } from '../../utils/controleDasSolicitacoes';
import { DEPARTAMENTOS_DO_ESTOS } from '../../utils/pendenciasDoContrato';
import { errosDaSolicitacao, SOLICITACAO_EM_BRANCO, type DadosDaSolicitacao } from '../../utils/solicitacoes';
import { templatesDisponiveis } from '../../utils/templatesDeSolicitacao';
import { Botao } from '../ui/Botao';
import { AvisoDeErros, Campo, classeDoCampo, Opcoes, TITULO_DA_SECAO } from '../ui/Campo';
import { Modal } from '../ui/Modal';
import { FormularioDaSolicitacao } from './FormularioDaSolicitacao';

const Aviso: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="flex items-start gap-2 rounded-xl border border-border bg-muted/50 p-3 text-xs text-muted-foreground">
    <Info className="size-4 shrink-0" aria-hidden="true" />
    <span>{children}</span>
  </p>
);

// D-138: cadastro da solicitação. O departamento define os tipos, e o tipo define o formulário.
export const NovaSolicitacaoModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { currentUser, templates, cadastrarSolicitacao, navigateTo } = useEstOS();
  const [departamento, setDepartamento] = useState<ObligationDepartment | ''>('');
  const [templateId, setTemplateId] = useState('');
  const [dados, setDados] = useState<DadosDaSolicitacao>(SOLICITACAO_EM_BRANCO);
  const [erros, setErros] = useState<Record<string, string>>({});

  const disponiveis = departamento ? templatesDisponiveis(templates, departamento) : [];
  const tipos = [...new Set(disponiveis.map((t) => t.tipo))];
  const template = disponiveis.find((t) => t.id === templateId);
  const doMesmoTipo = template ? disponiveis.filter((t) => t.tipo === template.tipo) : [];

  const mudar = (patch: Partial<DadosDaSolicitacao>) => {
    const novos = { ...dados, ...patch };
    setDados(novos);
    // Depois da primeira tentativa, o erro some assim que o campo é corrigido
    if (template && Object.keys(erros).length > 0) {
      const restantes = errosDaSolicitacao(template, novos);
      setErros((e) => Object.fromEntries(Object.keys(e).flatMap((k) => (restantes[k] ? [[k, restantes[k]]] : []))));
    }
  };

  // As respostas são de cada formulário; o assunto e o restante continuam ao trocar
  const escolher = (id: string) => {
    setTemplateId(id);
    setDados((d) => ({ ...d, respostas: {}, anexosDasPerguntas: {} }));
    setErros({});
  };

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!template) return;
    const faltas = errosDaSolicitacao(template, dados);
    setErros(faltas);
    if (Object.keys(faltas).length > 0) return;
    const id = cadastrarSolicitacao(template.id, dados);
    if (!id) return;
    onClose();
    navigateTo('solicitacoes', { selectedSolicitacaoId: id });
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="xl"
      title="Nova solicitação"
      subtitle="Escolha o departamento e o tipo; o formulário vem em seguida."
      footer={
        <>
          <AvisoDeErros total={Object.keys(erros).length} />
          <Botao variante="contorno" onClick={onClose}>
            Cancelar
          </Botao>
          <Botao type="submit" form="nova-solicitacao" disabled={!template}>
            <Send />
            Enviar solicitação
          </Botao>
        </>
      }
    >
      <form id="nova-solicitacao" onSubmit={enviar} noValidate className="space-y-6">
        <section className="space-y-3">
          <h3 className={TITULO_DA_SECAO}>Destino</h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Campo rotulo="Departamento" obrigatorio>
              <select
                value={departamento}
                onChange={(e) => {
                  setDepartamento(e.target.value as ObligationDepartment);
                  escolher('');
                }}
                className={classeDoCampo()}
              >
                <Opcoes vazio="Selecione" itens={DEPARTAMENTOS_DO_ESTOS.filter((d) => d !== currentUser.area)} />
              </select>
            </Campo>
            <Campo rotulo="Tipo de solicitação" obrigatorio>
              <select
                value={template?.tipo ?? ''}
                disabled={tipos.length === 0}
                onChange={(e) => escolher(disponiveis.find((t) => t.tipo === e.target.value)?.id ?? '')}
                className={`${classeDoCampo()} disabled:opacity-60`}
              >
                <Opcoes vazio={departamento ? 'Selecione' : 'Escolha antes o departamento'} itens={tipos} />
              </select>
            </Campo>
            {doMesmoTipo.length > 1 && (
              <Campo rotulo="Formulário" obrigatorio className="md:col-span-2">
                <select value={templateId} onChange={(e) => escolher(e.target.value)} className={classeDoCampo()}>
                  {doMesmoTipo.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nome}
                    </option>
                  ))}
                </select>
              </Campo>
            )}
          </div>
          {template?.descricao && <p className="text-xs text-muted-foreground">{template.descricao}</p>}
          {departamento && tipos.length === 0 && (
            <Aviso>
              {departamento} ainda não tem tipos de solicitação ativos. O gestor do departamento ou o Administrador pode criá-los em
              Solicitações › Configuração de Templates.
            </Aviso>
          )}
          {template && !telaDeControle(template.departamento) && (
            <Aviso>
              {template.departamento} ainda não tem tela de controle de solicitações no EstOS. A solicitação ficará registrada como pendente até o
              departamento ter onde atendê-la.
            </Aviso>
          )}
        </section>
        {template && <FormularioDaSolicitacao formulario={template} dados={dados} onChange={mudar} erros={erros} />}
      </form>
    </Modal>
  );
};
