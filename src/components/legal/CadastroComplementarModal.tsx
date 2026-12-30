import React, { useEffect, useRef, useState } from 'react';
import { CalendarRange, Check, FileCheck2, Repeat, RotateCw, Settings2, Wallet } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Contract, DadosDoComplementar, ObligationDepartment } from '../../types/estos';
import {
  formatarTotaisPorMoeda,
  formatCurrency,
  formatDateBR,
  formatDateTimeBR,
  getContractDisplayCode,
  mesesDeVigencia,
  rotuloDaEmpresa,
  temMoedaEstrangeira,
  totaisDoContrato,
} from '../../utils/formatters';
import {
  CATEGORIA_DO_CONTRATO_ASSINADO,
  complementarPendente,
  contratosAssinados,
  dadosDoComplementar,
  exigeObrigatorios,
  gruposDoComplementar,
  manifestacaoCalculada,
  problemaNoNomeDoAssinado,
  progressoDoComplementar,
  proximoReajuste,
  requisitosDoComplementar,
  SecaoDoComplementar,
  terminoPeloPrazo,
} from '../../utils/cadastroComplementar';
import { DEPARTAMENTOS_DO_ESTOS } from '../../utils/pendenciasDoContrato';
import { propostasDoContrato, propostasResolvidas } from '../../utils/propostasVinculadas';
import { contratoDeSuprimentos } from '../../utils/validacaoDeMinuta';
import { Botao } from '../ui/Botao';
import { CampoNumerico } from '../ui/CampoNumerico';
import { Modal } from '../ui/Modal';
import { Selo } from '../ui/Selo';
import { ParcelasPorOrigem } from './ParcelasPorOrigem';

const BASE_DO_CAMPO = 'mt-1 w-full px-3 h-10 py-2 text-sm border rounded-xl bg-card';
const CAMPO = `${BASE_DO_CAMPO} border-input`;
const AREA = 'mt-1 w-full px-3 py-2 text-sm border border-input rounded-xl bg-card';
const INDICES = ['IPCA', 'IGP-M', 'INPC'];

const Rotulo: React.FC<{ texto: string; obrigatorio?: boolean }> = ({ texto, obrigatorio }) => (
  <span className="text-xs font-medium text-foreground">
    {texto}
    {obrigatorio && <span className="text-urgente-forte"> *</span>}
  </span>
);

const Recuperado: React.FC<{ rotulo: string; children: React.ReactNode; largo?: boolean }> = ({ rotulo, children, largo }) => (
  <div className={largo ? 'sm:col-span-2 lg:col-span-3' : undefined}>
    <dt className="text-muted-foreground">{rotulo}</dt>
    <dd className="mt-0.5 font-medium text-foreground break-words">{children || 'Não informado'}</dd>
  </div>
);

// Escolha Sim/Não que começa em branco: nada é presumido para o Jurídico
const SimOuNao: React.FC<{
  nome: string;
  valor: '' | 'Sim' | 'Não';
  opcoes: Array<{ valor: 'Sim' | 'Não'; rotulo: string }>;
  onChange: (valor: 'Sim' | 'Não') => void;
  invalido: boolean;
}> = ({ nome, valor, opcoes, onChange, invalido }) => (
  <div className="mt-1 flex flex-wrap gap-2" role="radiogroup" aria-label={nome} aria-invalid={invalido}>
    {opcoes.map((o) => (
      <label
        key={o.valor}
        className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border px-4 text-sm ${
          valor === o.valor
            ? 'border-primary bg-primary/8 font-medium text-primary'
            : `bg-card text-foreground ${invalido ? 'border-urgente' : 'border-input'}`
        }`}
      >
        <input type="radio" name={nome} checked={valor === o.valor} onChange={() => onChange(o.valor)} />
        {o.rotulo}
      </label>
    ))}
  </div>
);

interface CadastroComplementarModalProps {
  open: boolean;
  onClose: () => void;
  contract: Contract;
}

// D-119: segunda etapa do cadastro do contrato de cliente, no mesmo registro. Em "Pendente de assinatura" recebe os dados
// definitivos (com rascunho); depois da vigência, é por aqui que eles são atualizados.
// D-128: o contrato de Suprimentos usa a mesma janela só com vigência, renovação e reajuste; concluir passa a Vigente.
// D-143: no contrato de cliente, concluir também passa a Vigente, e o documento final assinado é opcional.
export const CadastroComplementarModal: React.FC<CadastroComplementarModalProps> = ({ open, onClose, contract }) => {
  const { proposals, opportunities, users, addContractAttachment, salvarRascunhoDoComplementar, concluirComplementar } =
    useEstOS();
  const [dados, setDados] = useState<DadosDoComplementar>(() => dadosDoComplementar(contract));
  const [editaRecuperados, setEditaRecuperados] = useState(false);
  const [nomeDoArquivo, setNomeDoArquivo] = useState('');
  const [erroDoArquivo, setErroDoArquivo] = useState('');
  const [erros, setErros] = useState<string[]>([]);
  const [tentouConcluir, setTentouConcluir] = useState(false);
  const topo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setDados(dadosDoComplementar(contract));
    setEditaRecuperados(false);
    setNomeDoArquivo(`${getContractDisplayCode(contract)}_Contrato_Assinado.pdf`);
    setErroDoArquivo('');
    setErros([]);
    setTentouConcluir(false);
  }, [open, contract.id]);

  if (!open) return null;

  const mudar = (patch: Partial<DadosDoComplementar>) => {
    setDados((d) => ({ ...d, ...patch }));
    setErros([]);
  };
  // O prazo para manifestação segue o término e a antecedência enquanto não for ajustado à mão
  const comManifestacao = (d: DadosDoComplementar, patch: Partial<DadosDoComplementar>): DadosDoComplementar => {
    const novo = { ...d, ...patch };
    const calculada = manifestacaoCalculada(d.dataTermino, d.prazoAntecedenciaDias);
    return !d.dataLimiteManifestacao || d.dataLimiteManifestacao === calculada
      ? { ...novo, dataLimiteManifestacao: manifestacaoCalculada(novo.dataTermino, novo.prazoAntecedenciaDias) }
      : novo;
  };
  const mudarVigencia = (patch: Pick<Partial<DadosDoComplementar>, 'dataInicio' | 'dataTermino'>) => {
    setDados((d) => {
      const novo = { ...d, ...patch };
      return comManifestacao(d, { ...patch, prazoMeses: mesesDeVigencia(novo.dataInicio, novo.dataTermino) ?? d.prazoMeses });
    });
    setErros([]);
  };
  const mudarPrazo = (prazoMeses: number | null) => {
    setDados((d) =>
      comManifestacao(d, {
        prazoMeses,
        // Sem término informado, o prazo define o término
        ...(d.dataTermino ? {} : { dataTermino: terminoPeloPrazo(d.dataInicio, prazoMeses) }),
      })
    );
    setErros([]);
  };

  const codigo = getContractDisplayCode(contract);
  const pendente = complementarPendente(contract);
  const deSuprimentos = contratoDeSuprimentos(contract);
  const passaAVigente = deSuprimentos && contract.situacao === 'Pendente de assinatura';
  const propostas = propostasResolvidas(contract, proposals);
  const vinculos = propostasDoContrato(contract);
  const oportunidade = opportunities.find((o) => o.id === contract.oportunidadeOrigemId);
  const requisitos = requisitosDoComplementar(contract, dados);
  const { total, feitos, faltando } = progressoDoComplementar(contract, dados);
  const assinados = contratosAssinados(contract);
  const documento = contract.arquivos.find((a) => a.id === dados.documentoAssinadoId);
  const grupos = gruposDoComplementar(contract, dados, propostas);
  const reajuste = proximoReajuste(dados);
  const nomes = (atual: string) => Array.from(new Set([...users.map((u) => u.nome), atual].filter(Boolean)));
  const referencia = contract.referenciaComercial ?? {
    valorTotal: contract.valorTotal,
    principaisCondicoesPagamento: contract.principaisCondicoesPagamento,
  };
  const rascunho = contract.cadastroComplementar?.situacao === 'Rascunho' ? contract.cadastroComplementar : undefined;
  const prazoDaVigencia = mesesDeVigencia(dados.dataInicio, dados.dataTermino);

  const anexar = () => {
    const problema = problemaNoNomeDoAssinado(nomeDoArquivo);
    if (problema) {
      setErroDoArquivo(problema);
      return;
    }
    const id = addContractAttachment(contract.id, {
      nome: nomeDoArquivo.trim(),
      categoria: CATEGORIA_DO_CONTRATO_ASSINADO,
      versao: `v${contract.arquivos.filter((a) => a.categoria === CATEGORIA_DO_CONTRATO_ASSINADO).length + 1}.0`,
      tamanho: '950 KB',
    });
    setErroDoArquivo('');
    mudar({ documentoAssinadoId: id });
  };

  const concluir = () => {
    const falhas = concluirComplementar(contract.id, dados);
    if (falhas.length === 0) {
      onClose();
      return;
    }
    setErros(falhas);
    setTentouConcluir(true);
    topo.current?.scrollIntoView({ block: 'start' });
  };

  // D-143: depois de tentar concluir, cada obrigatório vazio fica destacado até ser preenchido
  const falta = (campo: keyof DadosDoComplementar): boolean =>
    tentouConcluir && exigeObrigatorios(contract) && faltando.some((r) => r.campo === campo);
  const doCampo = (campo: keyof DadosDoComplementar, extra = '') => ({
    'aria-invalid': falta(campo),
    className: `${BASE_DO_CAMPO} ${falta(campo) ? 'border-urgente' : 'border-input'} ${extra}`,
  });
  const aviso = (campo: keyof DadosDoComplementar, texto: string) =>
    falta(campo) && <span className="mt-1 block text-xs text-urgente-forte">{texto}</span>;

  const secao = (numero: number, nome: SecaoDoComplementar, Icone: LucideIcon, conteudo: React.ReactNode) => {
    const faltam = requisitos.filter((r) => r.secao === nome && !r.ok);
    return (
      <section className="rounded-2xl border border-border overflow-hidden" aria-label={nome}>
        <header className="flex flex-wrap items-center gap-3 border-b border-border bg-muted/45 px-4 py-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <Icone className="size-4" />
          </span>
          <h3 className="min-w-0 flex-1 text-sm font-semibold text-foreground">
            {numero}. {nome}
          </h3>
          {faltam.length === 0 ? (
            <Selo tom="bom">Completo</Selo>
          ) : (
            <Selo tom="atencao" title={faltam.map((r) => r.rotulo).join(', ')}>
              {faltam.length === 1 ? 'Falta 1' : `Faltam ${faltam.length}`}
            </Selo>
          )}
        </header>
        <div className="space-y-3.5 p-4">{conteudo}</div>
      </section>
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${pendente ? 'Cadastro complementar' : 'Dados definitivos do contrato'} · ${codigo}`}
      subtitle={
        pendente
          ? deSuprimentos
            ? 'Preencha ou confira a vigência, a renovação e o reajuste do contrato assinado.'
            : 'Etapa 2 de 2 · Dados definitivos do contrato assinado, no mesmo registro do pré-cadastro.'
          : 'Atualize os dados definitivos. Os valores anteriores ficam no histórico do contrato.'
      }
      size="2xl"
      footer={
        <>
          <div className="mr-auto text-xs text-muted-foreground">* Obrigatório para avançar para Vigente</div>
          <Botao variante="contorno" onClick={onClose}>
            Cancelar
          </Botao>
          {pendente && (
            <Botao
              variante="secundario"
              onClick={() => {
                salvarRascunhoDoComplementar(contract.id, dados);
                onClose();
              }}
            >
              Salvar rascunho
            </Botao>
          )}
          <Botao variante="principal" onClick={concluir}>
            <Check />
            {passaAVigente ? 'Concluir e passar para Vigente' : pendente ? 'Concluir cadastro' : 'Salvar alterações'}
          </Botao>
        </>
      }
    >
      <div ref={topo} className="scroll-mt-5 space-y-4">
        {/* Progresso: deixa claro que esta é a segunda etapa e o que ainda falta */}
        <div className="rounded-2xl bg-primary/5 p-4 ring-1 ring-primary/20 ring-inset space-y-3">
          <ol className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
            <li className="inline-flex items-center gap-2 text-muted-foreground">
              <span className="grid size-6 place-items-center rounded-full bg-bom text-white">
                <Check className="size-3.5" />
              </span>
              {deSuprimentos ? 'Cadastro inicial' : 'Pré-cadastro'}
            </li>
            <li className="inline-flex items-center gap-2 font-semibold text-primary" aria-current="step">
              <span className="grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">
                {faltando.length === 0 ? <Check className="size-3.5" /> : 2}
              </span>
              Cadastro complementar
            </li>
            <li className="ml-auto font-medium text-foreground tabular-nums">
              {feitos} de {total} obrigatórios preenchidos
            </li>
          </ol>
          <div
            className="h-1.5 overflow-hidden rounded-full bg-primary/15"
            role="progressbar"
            aria-label="Progresso do cadastro complementar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={feitos}
          >
            <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${(feitos / total) * 100}%` }} />
          </div>
          {rascunho?.salvoEm && (
            <p className="text-xs text-muted-foreground">
              Rascunho salvo em {formatDateTimeBR(rascunho.salvoEm)} por {rascunho.salvoPor}.
            </p>
          )}
        </div>

        {erros.length > 0 && (
          <div className="p-3 text-sm text-urgente-forte bg-urgente-suave border border-urgente/25 rounded-xl" role="alert">
            <p className="font-medium">{pendente ? 'O cadastro ainda não pode ser concluído:' : 'Revise os dados:'}</p>
            <ul className="mt-1 list-disc pl-5">
              {erros.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Dados recuperados do pré-cadastro. No contrato de Suprimentos, só para conferência */}
        <section
          className="rounded-2xl border border-dashed border-border p-4 space-y-3"
          aria-label={deSuprimentos ? 'Dados do contrato' : 'Dados do pré-cadastro'}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-foreground">{deSuprimentos ? 'Dados do contrato' : 'Dados do pré-cadastro'}</h3>
            {!deSuprimentos && (
              <button
                type="button"
                onClick={() => setEditaRecuperados((v) => !v)}
                aria-expanded={editaRecuperados}
                className="text-xs font-medium text-primary hover:underline"
              >
                {editaRecuperados ? 'Ver resumo' : 'Atualizar o que mudou na negociação'}
              </button>
            )}
          </div>
          {deSuprimentos ? (
            <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
              <Recuperado rotulo="Contrato">
                <span className="font-mono">{codigo}</span>
              </Recuperado>
              <Recuperado rotulo="Fornecedor">
                {contract.contratadaNome}
                {contract.contratadaCnpj && (
                  <span className="block font-mono font-normal text-muted-foreground">{contract.contratadaCnpj}</span>
                )}
              </Recuperado>
              <Recuperado rotulo="Empresa contratante">{rotuloDaEmpresa(contract.empresaGrupo)}</Recuperado>
              <Recuperado rotulo="Valor do contrato">
                <span className="font-mono tabular-nums">{formatarTotaisPorMoeda(totaisDoContrato(contract))}</span>
              </Recuperado>
              <Recuperado rotulo="Gestor operacional">{contract.gestorOperacional}</Recuperado>
              <Recuperado rotulo="Departamento responsável">{contract.departamentoResponsavel}</Recuperado>
              <Recuperado rotulo="Objeto" largo>
                {contract.titulo}
              </Recuperado>
            </dl>
          ) : !editaRecuperados ? (
            <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
              <Recuperado rotulo="Contrato">
                <span className="font-mono">{codigo}</span>
                {contract.numero && contract.numeroSolicitacao ? (
                  <span className="font-normal text-muted-foreground"> · solicitação {contract.numeroSolicitacao}</span>
                ) : null}
              </Recuperado>
              <Recuperado rotulo="Cliente / contratante">
                {dados.contratanteNome}
                {dados.contratanteCnpj && (
                  <span className="block font-mono font-normal text-muted-foreground">{dados.contratanteCnpj}</span>
                )}
              </Recuperado>
              <Recuperado rotulo="Empresa contratada">
                {dados.contratadaNome || rotuloDaEmpresa(contract.empresaGrupo)}
                {dados.contratadaCnpj && (
                  <span className="block font-mono font-normal text-muted-foreground">{dados.contratadaCnpj}</span>
                )}
              </Recuperado>
              <Recuperado rotulo="Tipo de contrato">{dados.tipoContrato}</Recuperado>
              <Recuperado rotulo="Proposta vinculada">
                {vinculos
                  .map((v) => {
                    const p = proposals.find((x) => x.id === v.propostaId);
                    return p ? `${p.numero} (${v.versao || p.versao})` : v.propostaId;
                  })
                  .join(', ') || 'Nenhuma'}
              </Recuperado>
              <Recuperado rotulo="Oportunidade de origem">
                {oportunidade ? `${oportunidade.codigo} — ${oportunidade.titulo}` : 'Nenhuma'}
              </Recuperado>
              <Recuperado rotulo="Valor negociado">
                <span className="font-mono tabular-nums">{formatarTotaisPorMoeda(totaisDoContrato(contract))}</span>
              </Recuperado>
              <Recuperado rotulo="Responsável jurídico">{dados.responsavelJuridico}</Recuperado>
              <Recuperado rotulo="Responsável comercial">{dados.responsavelComercialOrigem}</Recuperado>
              <Recuperado rotulo="Signatários do contratante">
                {contract.representantesContratante.map((r) => `${r.nome} (${r.cargo || r.tipo})`).join(', ')}
              </Recuperado>
              <Recuperado rotulo="Representantes da contratada">
                {contract.representantesContratada.map((r) => `${r.nome} (${r.cargo || r.tipo})`).join(', ')}
              </Recuperado>
              <Recuperado rotulo="Local de execução">{dados.localExecucao}</Recuperado>
              <Recuperado rotulo="Condições de entrega">{dados.prazosEntregaComercial}</Recuperado>
              <Recuperado rotulo="Prazo estimado">{contract.prazoEstimadoExecucao}</Recuperado>
              <Recuperado rotulo="Garantias negociadas">{dados.garantiasComercial}</Recuperado>
              <Recuperado rotulo="Objeto" largo>
                {dados.titulo}
              </Recuperado>
              <Recuperado rotulo="Escopo" largo>
                {dados.escopoContratado}
              </Recuperado>
            </dl>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">Os valores anteriores ficam registrados no histórico do contrato.</p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <label className="block">
                  <Rotulo texto="Título / objeto resumido" />
                  <input value={dados.titulo} onChange={(e) => mudar({ titulo: e.target.value })} className={CAMPO} />
                </label>
                <label className="block">
                  <Rotulo texto="Tipo de contrato" />
                  <input value={dados.tipoContrato} onChange={(e) => mudar({ tipoContrato: e.target.value })} className={CAMPO} />
                </label>
                <label className="block">
                  <Rotulo texto="Contratante" />
                  <input value={dados.contratanteNome} onChange={(e) => mudar({ contratanteNome: e.target.value })} className={CAMPO} />
                </label>
                <label className="block">
                  <Rotulo texto="CNPJ da contratante" />
                  <input value={dados.contratanteCnpj} onChange={(e) => mudar({ contratanteCnpj: e.target.value })} className={CAMPO} />
                </label>
                <label className="block">
                  <Rotulo texto="Contratada" />
                  <input value={dados.contratadaNome} onChange={(e) => mudar({ contratadaNome: e.target.value })} className={CAMPO} />
                </label>
                <label className="block">
                  <Rotulo texto="CNPJ da contratada" />
                  <input value={dados.contratadaCnpj} onChange={(e) => mudar({ contratadaCnpj: e.target.value })} className={CAMPO} />
                </label>
                <label className="block">
                  <Rotulo texto="Responsável jurídico" />
                  <select value={dados.responsavelJuridico} onChange={(e) => mudar({ responsavelJuridico: e.target.value })} className={CAMPO}>
                    <option value="">A definir</option>
                    {nomes(dados.responsavelJuridico).map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <Rotulo texto="Responsável comercial" />
                  <select
                    value={dados.responsavelComercialOrigem}
                    onChange={(e) => mudar({ responsavelComercialOrigem: e.target.value })}
                    className={CAMPO}
                  >
                    <option value="">A definir</option>
                    {nomes(dados.responsavelComercialOrigem).map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <Rotulo texto="Descrição formal" />
                  <textarea rows={2} value={dados.descricaoFormal} onChange={(e) => mudar({ descricaoFormal: e.target.value })} className={AREA} />
                </label>
                <label className="block">
                  <Rotulo texto="Escopo contratado" />
                  <textarea rows={2} value={dados.escopoContratado} onChange={(e) => mudar({ escopoContratado: e.target.value })} className={AREA} />
                </label>
                <label className="block">
                  <Rotulo texto="Condições de entrega" />
                  <textarea
                    rows={2}
                    value={dados.prazosEntregaComercial}
                    onChange={(e) => mudar({ prazosEntregaComercial: e.target.value })}
                    className={AREA}
                  />
                </label>
                <label className="block">
                  <Rotulo texto="Garantias" />
                  <textarea rows={2} value={dados.garantiasComercial} onChange={(e) => mudar({ garantiasComercial: e.target.value })} className={AREA} />
                </label>
                <label className="block md:col-span-2">
                  <Rotulo texto="Local de execução ou prestação do serviço" />
                  <input value={dados.localExecucao} onChange={(e) => mudar({ localExecucao: e.target.value })} className={CAMPO} />
                </label>
              </div>
            </div>
          )}
        </section>

        {secao(
          1,
          deSuprimentos ? 'Vigência' : 'Formalização e vigência',
          deSuprimentos ? CalendarRange : FileCheck2,
          <>
            {!deSuprimentos && (
              <label className="flex cursor-pointer items-start gap-2.5 text-sm text-foreground">
                <input
                  type="checkbox"
                  aria-invalid={falta('assinaturaConfirmada')}
                  checked={dados.assinaturaConfirmada}
                  onChange={(e) => mudar({ assinaturaConfirmada: e.target.checked })}
                  className="mt-0.5"
                />
                <span>
                  Confirmo que o contrato foi assinado pelo cliente<span className="text-urgente-forte"> *</span>
                  {aviso('assinaturaConfirmada', 'Marque para confirmar a assinatura do cliente.')}
                </span>
              </label>
            )}
            <div className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${deSuprimentos ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
              {!deSuprimentos && (
                <label className="block">
                  <Rotulo texto="Data de assinatura" obrigatorio />
                  <input type="date" value={dados.dataAssinatura} onChange={(e) => mudar({ dataAssinatura: e.target.value })} {...doCampo('dataAssinatura')} />
                  {aviso('dataAssinatura', 'Informe a data de assinatura.')}
                </label>
              )}
              <label className="block">
                <Rotulo texto="Início da vigência" obrigatorio />
                <input type="date" value={dados.dataInicio} onChange={(e) => mudarVigencia({ dataInicio: e.target.value })} {...doCampo('dataInicio')} />
                {aviso('dataInicio', 'Informe o início da vigência.')}
              </label>
              <label className="block">
                <Rotulo texto="Término da vigência" obrigatorio />
                <input type="date" value={dados.dataTermino} onChange={(e) => mudarVigencia({ dataTermino: e.target.value })} {...doCampo('dataTermino')} />
                {aviso('dataTermino', 'Informe o término da vigência.')}
              </label>
              <label className="block">
                <Rotulo texto="Prazo (meses)" obrigatorio={deSuprimentos} />
                <CampoNumerico min={0} zeroComoVazio value={dados.prazoMeses} onValueChange={mudarPrazo} {...doCampo('prazoMeses')} />
                {aviso('prazoMeses', 'Informe o prazo em meses.')}
                <span className="mt-1 block text-xs text-muted-foreground">
                  {prazoDaVigencia !== null && dados.prazoMeses !== prazoDaVigencia
                    ? `Ajustado; pelas datas seriam ${prazoDaVigencia} meses.`
                    : 'Calculado pelas datas; pode ser ajustado.'}
                </span>
              </label>
              <label className="block">
                <Rotulo texto="Data máxima de execução (quando aplicável)" />
                <input type="date" value={dados.dataEficacia} onChange={(e) => mudar({ dataEficacia: e.target.value })} className={CAMPO} />
              </label>
            </div>
            {!deSuprimentos && <div className="rounded-xl bg-muted/50 p-3 space-y-2.5">
              <Rotulo texto="Documento final assinado (PDF)" />
              {documento ? (
                <p className="text-xs text-foreground">
                  <span className="font-mono font-medium break-all">{documento.nome}</span> · {documento.versao} · anexado por{' '}
                  {documento.usuario} em {formatDateBR(documento.dataUpload)}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">Nenhum contrato assinado anexado.</p>
              )}
              {assinados.length > 1 && (
                <label className="block">
                  <span className="text-xs text-muted-foreground">Versão que formaliza o contrato</span>
                  <select
                    value={dados.documentoAssinadoId}
                    onChange={(e) => mudar({ documentoAssinadoId: e.target.value })}
                    className={CAMPO}
                  >
                    {assinados.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.nome} ({a.versao})
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <label className="block flex-1">
                  <span className="text-xs text-muted-foreground">
                    {documento ? 'Anexar outra versão (a anterior é mantida)' : 'Nome do arquivo'}
                  </span>
                  <input
                    value={nomeDoArquivo}
                    onChange={(e) => {
                      setNomeDoArquivo(e.target.value);
                      setErroDoArquivo('');
                    }}
                    className={CAMPO}
                  />
                </label>
                <Botao variante="contorno" onClick={anexar}>
                  Anexar PDF
                </Botao>
              </div>
              {erroDoArquivo && (
                <p className="text-xs text-urgente-forte" role="alert">
                  {erroDoArquivo}
                </p>
              )}
              <p className="text-xs text-muted-foreground">O arquivo aparece também na aba Arquivos do contrato.</p>
            </div>}
          </>
        )}

        {!deSuprimentos && secao(
          2,
          'Condições financeiras',
          Wallet,
          <>
            <p className="text-xs text-muted-foreground">
              {contract.referenciaComercial ? 'Referência comercial original' : 'Negociado no pré-cadastro'}:{' '}
              <span className="font-medium text-foreground">
                {formatCurrency(referencia.valorTotal)}
                {referencia.principaisCondicoesPagamento ? ` · ${referencia.principaisCondicoesPagamento}` : ''}
              </span>
              . Fica preservado quando os dados definitivos mudam.
            </p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <label className="block">
                <Rotulo texto="Valor contratual definitivo (R$)" obrigatorio />
                <CampoNumerico
                  formato="moeda"
                  zeroComoVazio
                  placeholder="R$ 0,00"
                  value={dados.valorTotal}
                  onValueChange={(n) => mudar({ valorTotal: n ?? 0 })}
                  {...doCampo('valorTotal', 'font-mono')}
                />
                {aviso('valorTotal', 'Informe o valor contratual definitivo.')}
                {temMoedaEstrangeira(contract.totaisPorMoeda) && (
                  <span className="mt-1 block text-xs text-muted-foreground">
                    Só a parte em reais; em outra moeda:{' '}
                    {formatarTotaisPorMoeda((contract.totaisPorMoeda || []).filter((t) => t.moeda !== 'BRL'))}
                  </span>
                )}
              </label>
              <label className="block md:col-span-2">
                <Rotulo texto="Condições definitivas de pagamento" obrigatorio />
                <input
                  value={dados.principaisCondicoesPagamento}
                  onChange={(e) => mudar({ principaisCondicoesPagamento: e.target.value })}
                  {...doCampo('principaisCondicoesPagamento')}
                />
                {aviso('principaisCondicoesPagamento', 'Informe as condições de pagamento ou adicione as parcelas.')}
              </label>
            </div>
            <div className="space-y-2">
              <div className="text-xs font-medium text-foreground">
                Cronograma de parcelas ({dados.parcelasPagamento.length === 0 ? 'nenhuma' : dados.parcelasPagamento.length})
              </div>
              <ParcelasPorOrigem
                grupos={grupos}
                parcelas={dados.parcelasPagamento}
                onChange={(parcelasPagamento) => mudar({ parcelasPagamento })}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <label className="block">
                <Rotulo texto="Marcos de faturamento (quando aplicáveis)" />
                <textarea rows={2} value={dados.marcosFaturamento} onChange={(e) => mudar({ marcosFaturamento: e.target.value })} className={AREA} />
              </label>
              <label className="block">
                <Rotulo texto="Condições financeiras específicas (quando aplicáveis)" />
                <textarea rows={2} value={dados.condicoesFinanceiras} onChange={(e) => mudar({ condicoesFinanceiras: e.target.value })} className={AREA} />
              </label>
            </div>
          </>
        )}

        {secao(
          deSuprimentos ? 2 : 3,
          'Renovação e continuidade',
          Repeat,
          <>
            <div>
              <Rotulo texto="Renovação permitida" obrigatorio />
              <SimOuNao
                nome="Renovação permitida"
                valor={dados.renovacao}
                opcoes={[
                  { valor: 'Sim', rotulo: 'Sim' },
                  { valor: 'Não', rotulo: 'Não' },
                ]}
                onChange={(renovacao) => mudar({ renovacao })}
                invalido={falta('renovacao')}
              />
              {aviso('renovacao', 'Escolha Sim ou Não.')}
            </div>
            {dados.renovacao === 'Sim' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="block">
                  <Rotulo texto="Modalidade de renovação" obrigatorio />
                  <select
                    value={dados.modalidadeRenovacao}
                    onChange={(e) => mudar({ modalidadeRenovacao: e.target.value as DadosDoComplementar['modalidadeRenovacao'] })}
                    {...doCampo('modalidadeRenovacao')}
                  >
                    <option value="">Selecione</option>
                    <option value="Mediante aditivo expresso">Mediante aditivo expresso</option>
                    <option value="Automática">Automática</option>
                  </select>
                  {aviso('modalidadeRenovacao', 'Selecione a modalidade.')}
                </label>
                <label className="block">
                  <Rotulo texto="Antecedência (dias)" obrigatorio />
                  <CampoNumerico
                    min={0}
                    value={dados.prazoAntecedenciaDias}
                    onValueChange={(prazoAntecedenciaDias) => {
                      setDados((d) => comManifestacao(d, { prazoAntecedenciaDias }));
                      setErros([]);
                    }}
                    {...doCampo('prazoAntecedenciaDias')}
                  />
                  {aviso('prazoAntecedenciaDias', 'Informe a antecedência em dias.')}
                </label>
                <label className="block">
                  <Rotulo texto="Prazo para manifestação" />
                  <input
                    type="date"
                    value={dados.dataLimiteManifestacao}
                    onChange={(e) => mudar({ dataLimiteManifestacao: e.target.value })}
                    className={CAMPO}
                  />
                  <span className="mt-1 block text-xs text-muted-foreground">Término menos a antecedência; pode ser ajustado.</span>
                </label>
                <label className="block">
                  <Rotulo texto="Responsável pela renovação" />
                  <select
                    value={dados.responsavelRenovacao}
                    onChange={(e) => mudar({ responsavelRenovacao: e.target.value })}
                    className={CAMPO}
                  >
                    <option value="">A definir</option>
                    {nomes(dados.responsavelRenovacao).map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
              </div>
            )}
            {dados.renovacao === 'Não' && (
              <p className="text-xs text-muted-foreground">O contrato fica como não renovável; nada mais é exigido aqui.</p>
            )}
          </>
        )}

        {secao(
          deSuprimentos ? 3 : 4,
          'Reajustes',
          RotateCw,
          <>
            <div>
              <Rotulo texto="O contrato prevê reajuste?" obrigatorio />
              <SimOuNao
                nome="Previsão de reajuste"
                valor={dados.reajuste}
                opcoes={[
                  { valor: 'Sim', rotulo: 'Sim' },
                  { valor: 'Não', rotulo: 'Não possui reajuste' },
                ]}
                onChange={(valor) => mudar({ reajuste: valor })}
                invalido={falta('reajuste')}
              />
              {aviso('reajuste', 'Escolha se o contrato prevê reajuste.')}
            </div>
            {dados.reajuste === 'Sim' && (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="block">
                    <Rotulo texto="Índice de reajuste" obrigatorio />
                    <select value={dados.indiceReajuste} onChange={(e) => mudar({ indiceReajuste: e.target.value })} {...doCampo('indiceReajuste')}>
                      <option value="">Selecione</option>
                      {Array.from(new Set([...INDICES, dados.indiceReajuste].filter(Boolean))).map((i) => (
                        <option key={i}>{i}</option>
                      ))}
                    </select>
                    {aviso('indiceReajuste', 'Selecione o índice.')}
                  </label>
                  <label className="block">
                    <Rotulo texto="Periodicidade" obrigatorio />
                    <select
                      value={dados.periodicidadeReajuste}
                      onChange={(e) =>
                        mudar({ periodicidadeReajuste: e.target.value as DadosDoComplementar['periodicidadeReajuste'] })
                      }
                      {...doCampo('periodicidadeReajuste')}
                    >
                      <option value="">Selecione</option>
                      <option value="Anual">Anual</option>
                      <option value="Semestral">Semestral</option>
                    </select>
                    {aviso('periodicidadeReajuste', 'Selecione a periodicidade.')}
                  </label>
                  <label className="block">
                    <Rotulo texto="Data-base" obrigatorio />
                    <input
                      type="date"
                      value={dados.dataBaseReajuste}
                      onChange={(e) => mudar({ dataBaseReajuste: e.target.value })}
                      {...doCampo('dataBaseReajuste')}
                    />
                    {aviso('dataBaseReajuste', 'Informe a data-base.')}
                  </label>
                </div>
                <p className="text-xs text-muted-foreground">
                  {!reajuste ? (
                    'A próxima data é calculada pela data-base e pela periodicidade.'
                  ) : (
                    <>
                      Próximo reajuste previsto:{' '}
                      <strong className="font-semibold text-foreground">{formatDateBR(reajuste.data)}</strong>
                      {reajuste.previstos === 0
                        ? '. A data não cai dentro da vigência; nenhum reajuste será programado.'
                        : `. ${reajuste.previstos} ${
                            reajuste.previstos === 1 ? 'reajuste previsto' : 'reajustes previstos'
                          } na vigência, programado${reajuste.previstos === 1 ? '' : 's'} na aba Reajustes quando o contrato ficar Vigente.`}
                    </>
                  )}
                </p>
              </>
            )}
            {dados.reajuste === 'Não' && (
              <p className="text-xs text-muted-foreground">Índice, periodicidade e data-base não são exigidos.</p>
            )}
          </>
        )}

        {!deSuprimentos && secao(
          5,
          'Gestão operacional',
          Settings2,
          <>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <label className="block">
                <Rotulo texto="Gestor operacional responsável" obrigatorio />
                <input value={dados.gestorOperacional} onChange={(e) => mudar({ gestorOperacional: e.target.value })} {...doCampo('gestorOperacional')} />
                {aviso('gestorOperacional', 'Informe o gestor operacional.')}
              </label>
              <label className="block">
                <Rotulo texto="Departamento responsável" obrigatorio />
                <select
                  value={dados.departamentoResponsavel}
                  onChange={(e) => mudar({ departamentoResponsavel: e.target.value as ObligationDepartment | '' })}
                  {...doCampo('departamentoResponsavel')}
                >
                  <option value="">Selecione</option>
                  {DEPARTAMENTOS_DO_ESTOS.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
                {aviso('departamentoResponsavel', 'Selecione o departamento.')}
              </label>
              <label className="block">
                <Rotulo texto="Condições de execução e fiscalização" />
                <textarea rows={2} value={dados.condicoesExecucao} onChange={(e) => mudar({ condicoesExecucao: e.target.value })} className={AREA} />
              </label>
              <label className="block">
                <Rotulo texto="Observações para a gestão" />
                <textarea rows={2} value={dados.observacoesGestao} onChange={(e) => mudar({ observacoesGestao: e.target.value })} className={AREA} />
              </label>
            </div>
            <p className="flex items-start gap-2 text-xs text-muted-foreground">
              <CalendarRange className="size-4 shrink-0" />
              Obrigações continuam na aba Obrigações, e documentos com validade, na aba Documentos Controlados.
            </p>
          </>
        )}
      </div>
    </Modal>
  );
};
