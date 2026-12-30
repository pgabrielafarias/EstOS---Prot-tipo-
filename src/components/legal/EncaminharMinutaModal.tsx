import React, { useState } from 'react';
import { ArrowRight, Send } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { AttachmentFile, Contract, PrioridadeDaDemanda } from '../../types/estos';
import { getContractDisplayCode, hojeLocal } from '../../utils/formatters';
import { PRIORIDADES_DO_ENCAMINHAMENTO, UNIDADES_OPERACIONAIS } from '../../utils/demandasJuridicas';
import {
  CATEGORIAS_COMPLEMENTARES,
  ehMinuta,
  erroDoPrazo,
  minutasParaEncaminhar,
  validacoesDoContrato,
  versaoNoCadastro,
} from '../../utils/validacaoDeMinuta';
import { Botao } from '../ui/Botao';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';
import { Dados } from './BlocosDaDemanda';
import { DocumentosDoPreCadastro } from './DocumentosDoPreCadastro';

const CAMPO = 'mt-1 w-full px-3 py-2 text-sm border rounded-xl bg-card';
const TITULO = 'text-xs font-semibold uppercase tracking-wider text-muted-foreground border-b border-border pb-1.5';

const Rotulo: React.FC<{ children: React.ReactNode; obrigatorio?: boolean }> = ({ children, obrigatorio }) => (
  <span className="text-xs font-medium text-foreground">
    {children}
    {obrigatorio && <span className="text-urgente-forte"> *</span>}
  </span>
);

const Erro: React.FC<{ texto?: string }> = ({ texto }) =>
  texto ? (
    <span className="mt-1 block text-xs text-urgente-forte" role="alert">
      {texto}
    </span>
  ) : null;

// D-124 e D-128: encaminhamento da minuta. Contrato, fornecedor, departamento e solicitante vêm do registro; a unidade
// operacional é obrigatória, e o que for informado aqui vai para a demanda. Quem abre a janela já conferiu que há minuta.
export const EncaminharMinutaModal: React.FC<{ contrato: Contract; onClose: () => void }> = ({ contrato, onClose }) => {
  const { demandas, currentUser, encaminharMinuta } = useEstOS();
  const minutas = minutasParaEncaminhar(contrato, demandas);
  const rodada = (validacoesDoContrato(demandas, contrato.id)[0]?.validacao.rodada ?? 0) + 1;
  const [unidade, setUnidade] = useState('');
  const [minutaId, setMinutaId] = useState(minutas[0]?.id ?? '');
  const [prioridade, setPrioridade] = useState<PrioridadeDaDemanda>('Média');
  const [prazo, setPrazo] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [observacoesComplementares, setObservacoesComplementares] = useState('');
  const [documentos, setDocumentos] = useState<AttachmentFile[]>([]);
  const [erros, setErros] = useState<{ unidade?: string; prazo?: string }>({});

  const confirmar = (e: React.FormEvent) => {
    e.preventDefault();
    const falhas = { unidade: unidade ? undefined : 'Selecione a unidade operacional.', prazo: erroDoPrazo(prazo) };
    setErros(falhas);
    if (falhas.unidade || falhas.prazo) return;
    const dados = { unidade, minutaId, prioridade, prazo, observacoes, observacoesComplementares, documentos };
    if (encaminharMinuta(contrato.id, dados)) onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="xl"
      title="Encaminhar ao Jurídico"
      subtitle={`${getContractDisplayCode(contrato)} · ${contrato.contratadaNome} · ${rodada}ª análise`}
      footer={
        <>
          <Botao variante="contorno" onClick={onClose}>
            Cancelar
          </Botao>
          <Botao type="submit" form="encaminhar-minuta">
            <Send />
            Encaminhar ao Jurídico
          </Botao>
        </>
      }
    >
      <form id="encaminhar-minuta" onSubmit={confirmar} noValidate className="space-y-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <StatusBadge status={contrato.situacao} />
          <ArrowRight className="size-3.5" aria-label="passa para" />
          <StatusBadge status="Aguardando aprovação" />
          <span>Uma nova demanda é criada em Demandas Jurídicas.</span>
        </div>

        <section className="space-y-3">
          <h3 className={TITULO}>Identificação e direcionamento</h3>
          <Dados
            itens={[
              ['Contrato relacionado', `${getContractDisplayCode(contrato)} · ${contrato.titulo}`],
              ['Fornecedor', contrato.contratadaNome],
              ['Departamento solicitante', 'Suprimentos'],
              ['Responsável pela solicitação', currentUser.nome],
            ]}
          />
          <label className="block sm:max-w-80">
            <Rotulo obrigatorio>Unidade operacional</Rotulo>
            <select
              value={unidade}
              onChange={(e) => {
                setUnidade(e.target.value);
                setErros((x) => ({ ...x, unidade: undefined }));
              }}
              aria-invalid={Boolean(erros.unidade)}
              className={`${CAMPO} h-10 ${erros.unidade ? 'border-urgente' : 'border-input'}`}
            >
              <option value="">Selecione</option>
              {UNIDADES_OPERACIONAIS.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
            <Erro texto={erros.unidade} />
          </label>
        </section>

        <section className="space-y-3">
          <h3 className={TITULO}>Informações da análise</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {minutas.length > 1 ? (
              <label className="block sm:col-span-2">
                <Rotulo>Minuta a encaminhar</Rotulo>
                <select value={minutaId} onChange={(e) => setMinutaId(e.target.value)} className={`${CAMPO} h-10 border-input`}>
                  {minutas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.versao} · {a.nome}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <div className="sm:col-span-2">
                <Rotulo>Minuta a encaminhar</Rotulo>
                <div className="mt-1 rounded-xl border border-border bg-muted/50 px-3 py-2 text-sm break-all text-foreground">
                  {minutas[0]?.versao} · {minutas[0]?.nome}
                </div>
              </div>
            )}
            <label className="block">
              <Rotulo>Prioridade</Rotulo>
              <select
                value={prioridade}
                onChange={(e) => setPrioridade(e.target.value as PrioridadeDaDemanda)}
                className={`${CAMPO} h-10 border-input`}
              >
                {PRIORIDADES_DO_ENCAMINHAMENTO.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <Rotulo>Prazo desejado (opcional)</Rotulo>
              <input
                type="date"
                min={hojeLocal()}
                value={prazo}
                onChange={(e) => {
                  setPrazo(e.target.value);
                  setErros((x) => ({ ...x, prazo: undefined }));
                }}
                aria-invalid={Boolean(erros.prazo)}
                className={`${CAMPO} h-10 ${erros.prazo ? 'border-urgente' : 'border-input'}`}
              />
              <Erro texto={erros.prazo} />
            </label>
          </div>
          <label className="block">
            <Rotulo>Orientações para o Jurídico (opcional)</Rotulo>
            <textarea rows={3} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} className={`${CAMPO} border-input`} />
          </label>
          <label className="block">
            <Rotulo>Observações complementares (opcional)</Rotulo>
            <textarea
              rows={2}
              value={observacoesComplementares}
              onChange={(e) => setObservacoesComplementares(e.target.value)}
              className={`${CAMPO} border-input`}
            />
          </label>
        </section>

        <DocumentosDoPreCadastro
          vinculados={contrato.arquivos.filter((a) => !ehMinuta(a))}
          novos={documentos}
          onChange={setDocumentos}
          usuario={currentUser.nome}
          categorias={CATEGORIAS_COMPLEMENTARES}
          titulo="Documentos complementares (opcional)"
          ajuda="Os outros arquivos do contrato seguem com a minuta. O que for anexado aqui fica também na aba Arquivos do contrato."
          exemplo="Ex.: Proposta_Comercial.pdf"
          versaoDe={versaoNoCadastro}
        />
      </form>
    </Modal>
  );
};
