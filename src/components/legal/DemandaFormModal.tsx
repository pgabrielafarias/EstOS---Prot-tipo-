import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import {
  AttachmentFile,
  CanalDaDemanda,
  DadosDaDemanda,
  DemandaJuridica,
  GroupCompany,
  ObligationDepartment,
  PrioridadeDaDemanda,
  TipoDeDemanda,
} from '../../types/estos';
import { opcoesDeEmpresa, rotuloDaEmpresa } from '../../utils/formatters';
import { DEPARTAMENTOS_DO_ESTOS } from '../../utils/pendenciasDoContrato';
import {
  agoraLocal,
  CANAIS_DA_DEMANDA,
  CATEGORIAS_DA_DEMANDA,
  dadosDaDemanda,
  errosDaDemanda,
  ErrosDaDemanda,
  PRIORIDADES_DA_DEMANDA,
  TIPOS_DE_DEMANDA,
  UNIDADES_OPERACIONAIS,
  versaoDoArquivo,
} from '../../utils/demandasJuridicas';
import { Modal } from '../ui/Modal';
import { Botao } from '../ui/Botao';
import { SeletorDeContrato } from './ContratoDaDemanda';
import { DocumentosDoPreCadastro } from './DocumentosDoPreCadastro';

const TITULO = 'text-xs font-semibold uppercase tracking-wider text-muted-foreground border-b border-border pb-1.5';
const campo = (erro?: string) =>
  `mt-1 w-full px-3 h-10 py-2 text-sm border rounded-xl bg-card ${erro ? 'border-urgente' : 'border-input'}`;

const EM_BRANCO = (): DadosDaDemanda => ({
  assunto: '',
  tipo: '',
  descricao: '',
  recebidaEm: agoraLocal(),
  canal: '',
  prioridade: '',
  prazo: '',
  empresa: '',
  unidade: '',
  departamento: '',
  solicitanteNome: '',
  solicitanteCargo: '',
  solicitanteContato: '',
  responsavel: '',
  contratoId: '',
});

const Campo: React.FC<{ rotulo: string; obrigatorio?: boolean; erro?: string; className?: string; children: React.ReactNode }> = ({
  rotulo,
  obrigatorio,
  erro,
  className = '',
  children,
}) => (
  <label className={`block ${className}`}>
    <span className="text-xs font-medium text-foreground">
      {rotulo}
      {obrigatorio && <span className="text-urgente"> *</span>}
    </span>
    {children}
    {erro && <span className="mt-1 block text-xs text-urgente-forte">{erro}</span>}
  </label>
);

const Opcoes: React.FC<{ vazio: string; itens: string[]; rotulo?: (item: string) => string }> = ({ vazio, itens, rotulo }) => (
  <>
    <option value="">{vazio}</option>
    {itens.map((i) => (
      <option key={i} value={i}>
        {rotulo ? rotulo(i) : i}
      </option>
    ))}
  </>
);

interface DemandaFormModalProps {
  demanda?: DemandaJuridica; // edição dos dados; sem ela, cadastro de uma nova demanda
  onClose: () => void;
  onCadastrada?: (demandaId: string) => void;
}

// D-120: cadastro da demanda jurídica. O solicitante é informação de referência, sem usuário no EstOS. Na edição, o
// responsável e a situação ficam de fora (têm ações próprias) e cada valor trocado vai para o histórico.
export const DemandaFormModal: React.FC<DemandaFormModalProps> = ({ demanda, onClose, onCadastrada }) => {
  const { users, currentUser, cadastrarDemanda, editarDemanda } = useEstOS();
  const [dados, setDados] = useState<DadosDaDemanda>(() => (demanda ? dadosDaDemanda(demanda) : EM_BRANCO()));
  const [novos, setNovos] = useState<AttachmentFile[]>([]);
  const [erros, setErros] = useState<ErrosDaDemanda>({});
  const [diaDoRecebimento, horaDoRecebimento = ''] = dados.recebidaEm.split(' ');

  const mudar = (patch: Partial<DadosDaDemanda>) => {
    setDados((d) => ({ ...d, ...patch }));
    setErros((e) => {
      const restantes = { ...e };
      (Object.keys(patch) as Array<keyof DadosDaDemanda>).forEach((k) => delete restantes[k]);
      return restantes;
    });
  };

  const salvar = (e: React.FormEvent) => {
    e.preventDefault();
    const faltas = errosDaDemanda(dados, agoraLocal());
    setErros(faltas);
    if (Object.keys(faltas).length > 0) return;
    if (demanda) {
      if (editarDemanda(demanda.id, dados)) onClose();
      return;
    }
    // A lista mostra o último anexo no topo; o histórico recebe na ordem em que foram incluídos
    const id = cadastrarDemanda(dados, [...novos].reverse());
    if (!id) return;
    onClose();
    onCadastrada?.(id);
  };

  const totalDeErros = Object.keys(erros).length;

  return (
    <Modal
      open
      onClose={onClose}
      size="xl"
      title={demanda ? `Editar dados · ${demanda.codigo}` : 'Nova demanda jurídica'}
      subtitle={
        demanda
          ? 'Os valores anteriores ficam no histórico da demanda.'
          : 'Registro, pelo Jurídico, de uma solicitação recebida por qualquer canal.'
      }
      footer={
        <>
          <span className="mr-auto text-xs text-muted-foreground" role={totalDeErros > 0 ? 'alert' : undefined}>
            {totalDeErros > 0 ? (
              <span className="text-urgente-forte">
                {totalDeErros === 1 ? 'Revise 1 campo destacado.' : `Revise ${totalDeErros} campos destacados.`}
              </span>
            ) : (
              '* Obrigatório'
            )}
          </span>
          <Botao variante="contorno" onClick={onClose}>
            Cancelar
          </Botao>
          <Botao type="submit" form="demanda-form">
            <Check />
            {demanda ? 'Salvar alterações' : 'Cadastrar demanda'}
          </Botao>
        </>
      }
    >
      <form id="demanda-form" onSubmit={salvar} noValidate className="space-y-6">
        <section className="space-y-3">
          <h3 className={TITULO}>Identificação da demanda</h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="md:col-span-4">
              <span className="text-xs font-medium text-foreground">Número de identificação</span>
              <div className="mt-1 flex h-10 items-center rounded-xl border border-border bg-muted/50 px-3 font-mono text-sm text-muted-foreground">
                {demanda ? demanda.codigo : 'Gerado ao salvar'}
              </div>
            </div>
            <Campo rotulo="Assunto da demanda" obrigatorio erro={erros.assunto} className="md:col-span-8">
              <input value={dados.assunto} onChange={(e) => mudar({ assunto: e.target.value })} className={campo(erros.assunto)} />
            </Campo>
            <Campo rotulo="Tipo de demanda" obrigatorio erro={erros.tipo} className="md:col-span-4">
              <select value={dados.tipo} onChange={(e) => mudar({ tipo: e.target.value as TipoDeDemanda })} className={campo(erros.tipo)}>
                <Opcoes vazio="Selecione" itens={TIPOS_DE_DEMANDA} />
              </select>
            </Campo>
            <Campo rotulo="Canal de recebimento" obrigatorio erro={erros.canal} className="md:col-span-4">
              <select value={dados.canal} onChange={(e) => mudar({ canal: e.target.value as CanalDaDemanda })} className={campo(erros.canal)}>
                <Opcoes vazio="Selecione" itens={CANAIS_DA_DEMANDA} />
              </select>
            </Campo>
            <Campo rotulo="Prioridade" obrigatorio erro={erros.prioridade} className="md:col-span-4">
              <select
                value={dados.prioridade}
                onChange={(e) => mudar({ prioridade: e.target.value as PrioridadeDaDemanda })}
                className={campo(erros.prioridade)}
              >
                <Opcoes vazio="Selecione" itens={PRIORIDADES_DA_DEMANDA} />
              </select>
            </Campo>
            <Campo rotulo="Data de recebimento" obrigatorio erro={erros.recebidaEm} className="md:col-span-4">
              <input
                type="date"
                value={diaDoRecebimento}
                onChange={(e) => mudar({ recebidaEm: `${e.target.value} ${horaDoRecebimento}` })}
                className={campo(erros.recebidaEm)}
              />
            </Campo>
            <Campo rotulo="Horário de recebimento" obrigatorio className="md:col-span-4">
              <input
                type="time"
                value={horaDoRecebimento}
                onChange={(e) => mudar({ recebidaEm: `${diaDoRecebimento} ${e.target.value}` })}
                className={campo(erros.recebidaEm)}
              />
            </Campo>
            <Campo rotulo="Prazo para atendimento" obrigatorio erro={erros.prazo} className="md:col-span-4">
              <input type="date" value={dados.prazo} onChange={(e) => mudar({ prazo: e.target.value })} className={campo(erros.prazo)} />
            </Campo>
            <Campo rotulo="Descrição detalhada da solicitação" obrigatorio erro={erros.descricao} className="md:col-span-12">
              <textarea
                rows={4}
                value={dados.descricao}
                onChange={(e) => mudar({ descricao: e.target.value })}
                className={campo(erros.descricao).replace('h-10 ', '')}
              />
            </Campo>
          </div>
        </section>

        <section className="space-y-3">
          <h3 className={TITULO}>Origem da solicitação</h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <Campo rotulo="Empresa" obrigatorio erro={erros.empresa}>
              <select value={dados.empresa} onChange={(e) => mudar({ empresa: e.target.value as GroupCompany })} className={campo(erros.empresa)}>
                <Opcoes vazio="Selecione" itens={opcoesDeEmpresa(dados.empresa)} rotulo={(e) => rotuloDaEmpresa(e as GroupCompany)} />
              </select>
            </Campo>
            <Campo rotulo="Unidade operacional (quando aplicável)">
              <select value={dados.unidade} onChange={(e) => mudar({ unidade: e.target.value })} className={campo()}>
                <Opcoes vazio="Não se aplica" itens={UNIDADES_OPERACIONAIS} />
              </select>
            </Campo>
            <Campo rotulo="Departamento solicitante" obrigatorio erro={erros.departamento}>
              <select
                value={dados.departamento}
                onChange={(e) => mudar({ departamento: e.target.value as ObligationDepartment })}
                className={campo(erros.departamento)}
              >
                <Opcoes vazio="Selecione" itens={DEPARTAMENTOS_DO_ESTOS} />
              </select>
            </Campo>
            <Campo rotulo="Nome do solicitante" obrigatorio erro={erros.solicitanteNome}>
              <input value={dados.solicitanteNome} onChange={(e) => mudar({ solicitanteNome: e.target.value })} className={campo(erros.solicitanteNome)} />
            </Campo>
            <Campo rotulo="Cargo ou função (quando informado)">
              <input value={dados.solicitanteCargo} onChange={(e) => mudar({ solicitanteCargo: e.target.value })} className={campo()} />
            </Campo>
            <Campo rotulo="Contato (e-mail ou telefone)" obrigatorio erro={erros.solicitanteContato}>
              <input
                value={dados.solicitanteContato}
                onChange={(e) => mudar({ solicitanteContato: e.target.value })}
                className={campo(erros.solicitanteContato)}
              />
            </Campo>
          </div>
          <p className="text-xs text-muted-foreground">O solicitante é só uma referência: não precisa ter acesso ao EstOS.</p>
        </section>

        <section className="space-y-3">
          <h3 className={TITULO}>Contrato relacionado (opcional)</h3>
          <SeletorDeContrato contratoId={dados.contratoId} onChange={(contratoId) => mudar({ contratoId })} />
        </section>

        {!demanda && (
          <>
            <section className="space-y-3">
              <h3 className={TITULO}>Responsabilidade</h3>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <Campo rotulo="Responsável no Jurídico" obrigatorio erro={erros.responsavel}>
                  <select value={dados.responsavel} onChange={(e) => mudar({ responsavel: e.target.value })} className={campo(erros.responsavel)}>
                    <Opcoes vazio="Selecione" itens={users.filter((u) => u.area === 'Jurídico').map((u) => u.nome)} />
                  </select>
                </Campo>
                <p className="self-end text-xs text-muted-foreground md:col-span-2 md:pb-2.5">
                  A demanda começa em "Pendente", com a data de atribuição de hoje e cadastro em nome de {currentUser.nome}.
                </p>
              </div>
            </section>
            <DocumentosDoPreCadastro
              vinculados={[]}
              novos={novos}
              onChange={setNovos}
              usuario={currentUser.nome}
              categorias={CATEGORIAS_DA_DEMANDA}
              titulo="Documentos (opcional)"
              ajuda="Notificações, e-mails, imagens e outros arquivos da solicitação. Anexo simulado, como no restante do protótipo."
              exemplo="Ex.: Notificacao_Recebida.pdf"
              versaoDe={versaoDoArquivo}
            />
          </>
        )}
      </form>
    </Modal>
  );
};
