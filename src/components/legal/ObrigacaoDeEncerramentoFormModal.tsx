import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { AnexoSelecionado, Contract, DadosDaObrigacaoDeEncerramento, ObligationDepartment, ObrigacaoDeEncerramento } from '../../types/estos';
import { getContractDisplayCode } from '../../utils/formatters';
import { DEPARTAMENTOS_DO_ESTOS } from '../../utils/pendenciasDoContrato';
import { dadosDaObrigacao, ErrosDaObrigacao, OBRIGACAO_VAZIA } from '../../utils/planejamentoDeEncerramento';
import { Botao } from '../ui/Botao';
import { Modal } from '../ui/Modal';
import { OpcoesDeResponsavel } from '../atividades/AtribuicaoDaAtividade';
import { AnexosDoRegistro } from './AnexosDoRegistro';

const campo = (erro?: string) =>
  `mt-1 w-full rounded-xl border bg-card px-3 py-2 text-sm disabled:opacity-70 ${erro ? 'border-urgente' : 'border-input'}`;

const Campo: React.FC<{ rotulo: string; erro?: string; className?: string; children: React.ReactNode }> = ({
  rotulo,
  erro,
  className = '',
  children,
}) => (
  <label className={`block ${className}`}>
    <span className="text-xs font-medium text-foreground">{rotulo}</span>
    {children}
    {erro && <span className="mt-1 block text-xs text-urgente-forte">{erro}</span>}
  </label>
);

// D-132: cadastro e alteração de uma obrigação do Planejamento de Encerramento. Ela só chega ao departamento quando o
// gestor encaminha; depois disso, as alterações ficam no histórico.
export const ObrigacaoDeEncerramentoFormModal: React.FC<{
  contrato: Contract;
  obrigacao?: ObrigacaoDeEncerramento;
  onClose: () => void;
}> = ({ contrato, obrigacao, onClose }) => {
  const { salvarObrigacaoDeEncerramento } = useEstOS();
  const [dados, setDados] = useState<DadosDaObrigacaoDeEncerramento>(obrigacao ? dadosDaObrigacao(obrigacao) : OBRIGACAO_VAZIA);
  const [anexos, setAnexos] = useState<AnexoSelecionado[]>([]);
  const [erros, setErros] = useState<ErrosDaObrigacao>({});
  // D-134: encaminhada, a obrigação já é uma atividade do departamento, e o responsável muda pela gestão central
  const encaminhada = Boolean(obrigacao?.encaminhadaEm);

  const mudar = (patch: Partial<DadosDaObrigacaoDeEncerramento>) => {
    setDados({ ...dados, ...patch });
    setErros({});
  };
  // O responsável é opcional e sempre do departamento escolhido
  const escolherDepartamento = (departamento: ObligationDepartment | '') => mudar({ departamento, responsavel: '' });

  const salvar = (e: React.FormEvent) => {
    e.preventDefault();
    const falhas = salvarObrigacaoDeEncerramento(contrato.id, dados, anexos, obrigacao?.id);
    if (falhas) setErros(falhas);
    else onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={obrigacao ? 'Editar obrigação de encerramento' : 'Adicionar obrigação de encerramento'}
      subtitle={`${getContractDisplayCode(contrato)} · ${contrato.titulo}`}
      size="lg"
      footer={
        <>
          <Botao variante="contorno" onClick={onClose}>
            Cancelar
          </Botao>
          <Botao type="submit" form="obrigacao-de-encerramento">
            <Check />
            {obrigacao ? 'Salvar alterações' : 'Salvar obrigação'}
          </Botao>
        </>
      }
    >
      <form id="obrigacao-de-encerramento" onSubmit={salvar} noValidate className="space-y-4">
        <Campo rotulo="Título da obrigação *" erro={erros.titulo}>
          <input
            type="text"
            value={dados.titulo}
            onChange={(e) => mudar({ titulo: e.target.value })}
            aria-invalid={Boolean(erros.titulo)}
            placeholder="Ex.: Emitir a última fatura do contrato"
            className={campo(erros.titulo)}
          />
        </Campo>
        <Campo rotulo="Descrição *" erro={erros.descricao}>
          <textarea
            rows={3}
            value={dados.descricao}
            onChange={(e) => mudar({ descricao: e.target.value })}
            aria-invalid={Boolean(erros.descricao)}
            placeholder="O que o departamento precisa executar"
            className={campo(erros.descricao)}
          />
        </Campo>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo rotulo="Departamento responsável *" erro={erros.departamento}>
            <select
              value={dados.departamento}
              onChange={(e) => escolherDepartamento(e.target.value as ObligationDepartment | '')}
              disabled={encaminhada}
              aria-invalid={Boolean(erros.departamento)}
              className={campo(erros.departamento)}
            >
              <option value="">Selecione</option>
              {DEPARTAMENTOS_DO_ESTOS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </Campo>
          <Campo rotulo="Responsável pela execução (opcional)" erro={erros.responsavel}>
            <select
              value={dados.responsavel}
              onChange={(e) => mudar({ responsavel: e.target.value })}
              disabled={!dados.departamento || encaminhada}
              aria-invalid={Boolean(erros.responsavel)}
              className={campo(erros.responsavel)}
            >
              <OpcoesDeResponsavel departamento={dados.departamento} />
            </select>
            {encaminhada && (
              <span className="mt-1 block text-xs text-muted-foreground">
                Já encaminhada: o responsável é alterado no registro da obrigação, pelo gestor do departamento ou pelo Administrador.
              </span>
            )}
          </Campo>
          <Campo rotulo="Prazo de conclusão *" erro={erros.prazo}>
            <input
              type="date"
              value={dados.prazo}
              onChange={(e) => mudar({ prazo: e.target.value })}
              aria-invalid={Boolean(erros.prazo)}
              className={campo(erros.prazo)}
            />
          </Campo>
          <Campo rotulo="Obrigatoriedade *">
            <select
              value={dados.obrigatoria ? 'sim' : 'nao'}
              onChange={(e) => mudar({ obrigatoria: e.target.value === 'sim' })}
              className={campo()}
            >
              <option value="sim">Obrigatória</option>
              <option value="nao">Não obrigatória</option>
            </select>
            <span className="mt-1 block text-xs text-muted-foreground">
              {dados.obrigatoria ? 'Precisa ser resolvida para liberar o checklist.' : 'Não impede o início do checklist.'}
            </span>
          </Campo>
        </div>
        <Campo rotulo="Orientações complementares">
          <textarea
            rows={2}
            value={dados.orientacoes}
            onChange={(e) => mudar({ orientacoes: e.target.value })}
            placeholder="Como executar, com quem falar, o que comprovar"
            className={campo()}
          />
        </Campo>
        <AnexosDoRegistro
          anexos={anexos}
          onChange={setAnexos}
          subtitulo={`${getContractDisplayCode(contrato)} · obrigação de encerramento`}
          titulo="Anexos (opcional)"
          descricao={
            obrigacao && obrigacao.referencias.length > 0
              ? `Já anexados: ${obrigacao.referencias.map((r) => r.nome).join(', ')}. Os novos se somam a eles.`
              : 'Documentos de referência para o departamento.'
          }
          registro={{ rotulo: 'Arquivos de referência', situacao: 'será anexado ao salvar', detalhe: 'Será anexado ao salvar a obrigação' }}
        />
        {erros.geral && (
          <p className="text-xs text-urgente-forte" role="alert">
            {erros.geral}
          </p>
        )}
      </form>
    </Modal>
  );
};
