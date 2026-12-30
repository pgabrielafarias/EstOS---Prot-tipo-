import React, { useState } from 'react';
import { Check, Info } from 'lucide-react';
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
  errosDaEdicao,
  ErrosDaDemanda,
  PRIORIDADES_DA_DEMANDA,
  TIPOS_DO_CADASTRO,
  UNIDADES_OPERACIONAIS,
  versaoDoArquivo,
} from '../../utils/demandasJuridicas';
import { Modal } from '../ui/Modal';
import { Botao } from '../ui/Botao';
import { AvisoDeErros, Campo, classeDaArea, classeDoCampo as campo, Opcoes, TITULO_DA_SECAO as TITULO } from '../ui/Campo';
import { OpcoesDeResponsavel } from '../atividades/AtribuicaoDaAtividade';
import { SeletorDeContrato } from './ContratoDaDemanda';
import { DocumentosDoPreCadastro } from './DocumentosDoPreCadastro';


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

interface DemandaFormModalProps {
  demanda?: DemandaJuridica; // edição dos dados; sem ela, cadastro de uma nova demanda
  onClose: () => void;
  onCadastrada?: (demandaId: string) => void;
}

// D-120: cadastro da demanda jurídica. O solicitante é informação de referência, sem usuário no EstOS. Na edição, o
// responsável e a situação ficam de fora (têm ações próprias) e cada valor trocado vai para o histórico.
export const DemandaFormModal: React.FC<DemandaFormModalProps> = ({ demanda, onClose, onCadastrada }) => {
  const { currentUser, cadastrarDemanda, editarDemanda } = useEstOS();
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

  // D-123: os dados da demanda gerada vêm do contrato de Suprimentos; aqui mudam só a prioridade e a unidade
  const deSuprimentos = Boolean(demanda?.validacao);
  const deSolicitacao = Boolean(demanda?.solicitacaoId); // D-138: o pedido não muda; aqui, só o controle do Jurídico

  const salvar = (e: React.FormEvent) => {
    e.preventDefault();
    const faltas = demanda ? errosDaEdicao(demanda, dados, agoraLocal()) : errosDaDemanda(dados, agoraLocal());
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

  const campoPrioridade = (
    <Campo rotulo="Prioridade" obrigatorio={!deSolicitacao} erro={erros.prioridade} className="md:col-span-4">
      <select
        value={dados.prioridade}
        onChange={(e) => mudar({ prioridade: e.target.value as PrioridadeDaDemanda })}
        className={campo(erros.prioridade)}
      >
        <Opcoes vazio="Selecione" itens={PRIORIDADES_DA_DEMANDA} />
      </select>
    </Campo>
  );
  const campoPrazo = (
    <Campo rotulo="Prazo para atendimento" obrigatorio={!deSolicitacao} erro={erros.prazo} className="md:col-span-4">
      <input type="date" value={dados.prazo} onChange={(e) => mudar({ prazo: e.target.value })} className={campo(erros.prazo)} />
    </Campo>
  );
  const contratoRelacionado = (
    <section className="space-y-3">
      <h3 className={TITULO}>Contrato relacionado (opcional)</h3>
      <SeletorDeContrato contratoId={dados.contratoId} onChange={(contratoId) => mudar({ contratoId })} />
    </section>
  );
  const campoUnidade = (
    <Campo rotulo="Unidade operacional (quando aplicável)" className="md:col-span-1">
      <select value={dados.unidade} onChange={(e) => mudar({ unidade: e.target.value })} className={campo()}>
        <Opcoes vazio="Não se aplica" itens={UNIDADES_OPERACIONAIS} />
      </select>
    </Campo>
  );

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
          <AvisoDeErros total={Object.keys(erros).length} />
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
        {deSuprimentos ? (
          <section className="space-y-3">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:[&>*]:col-span-1">
              {campoPrioridade}
              {campoUnidade}
            </div>
            <p className="text-xs text-muted-foreground">
              Os demais dados vêm do encaminhamento de Suprimentos e não são alterados pelo Jurídico.
            </p>
          </section>
        ) : deSolicitacao ? (
          <>
            <section className="space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:[&>*]:col-span-1">
                {campoPrioridade}
                {campoPrazo}
              </div>
              <p className="text-xs text-muted-foreground">
                O pedido enviado não é alterado. O solicitante vê em Solicitações o prazo e a prioridade definidos aqui.
              </p>
            </section>
            {contratoRelacionado}
          </>
        ) : (
          <>
        {!demanda && (
          <p className="flex items-start gap-2 rounded-xl border border-border bg-muted/50 p-3 text-xs text-muted-foreground">
            <Info className="size-4 shrink-0" aria-hidden="true" />
            Pedidos internos devem vir por Solicitações: a demanda é criada sozinha, com os dados e os documentos de quem pediu. Use
            este cadastro só para o que não chega por lá.
          </p>
        )}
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
                <Opcoes vazio="Selecione" itens={TIPOS_DO_CADASTRO} />
              </select>
            </Campo>
            <Campo rotulo="Canal de recebimento" obrigatorio erro={erros.canal} className="md:col-span-4">
              <select value={dados.canal} onChange={(e) => mudar({ canal: e.target.value as CanalDaDemanda })} className={campo(erros.canal)}>
                <Opcoes vazio="Selecione" itens={CANAIS_DA_DEMANDA} />
              </select>
            </Campo>
            {campoPrioridade}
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
            {campoPrazo}
            <Campo rotulo="Descrição detalhada da solicitação" obrigatorio erro={erros.descricao} className="md:col-span-12">
              <textarea
                rows={4}
                value={dados.descricao}
                onChange={(e) => mudar({ descricao: e.target.value })}
                className={classeDaArea(erros.descricao)}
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
            {campoUnidade}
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

        {contratoRelacionado}

        {!demanda && (
          <>
            <section className="space-y-3">
              <h3 className={TITULO}>Responsabilidade</h3>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <Campo rotulo="Responsável no Jurídico (opcional)">
                  <select value={dados.responsavel} onChange={(e) => mudar({ responsavel: e.target.value })} className={campo()}>
                    <OpcoesDeResponsavel departamento="Jurídico" />
                  </select>
                </Campo>
                <p className="self-end text-xs text-muted-foreground md:col-span-2 md:pb-2.5">
                  A demanda começa em "Pendente", com cadastro em nome de {currentUser.nome}. Sem responsável, fica disponível para o
                  Jurídico assumir.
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
          </>
        )}
      </form>
    </Modal>
  );
};
