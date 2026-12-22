import {
  FaturamentoRecorrente,
  ModalidadeDeFaturamento,
  Moeda,
  ParcelaDePagamento,
  Proposal,
  TerminoDaRecorrencia,
  TotalPorMoeda,
  VencimentoDoPagamento,
} from '../types/estos';
import { marcoNaFrase, OUTRO_EVENTO, quantidadeComUnidade } from './condicoesDeExecucao';
import { formatCurrency, formatDateBR, totaisPorMoeda } from './formatters';

// Condições comerciais estruturadas da proposta e do contrato (D-91).

export const EVENTOS_DE_FATURAMENTO = [
  'Assinatura do contrato',
  'Entrega do equipamento',
  'Instalação',
  'Aceite técnico',
  'Comissionamento',
  'Início da operação',
  OUTRO_EVENTO,
];

export const REFERENCIAS_DE_VENCIMENTO = ['Emissão da nota fiscal', 'Faturamento', OUTRO_EVENTO];

export const PERIODICIDADES = ['Único', 'Mensal', 'Trimestral', 'Semestral', 'Anual', 'Outra periodicidade'];

export const periodicidadeRecorrente = (periodicidade?: string): boolean =>
  Boolean(periodicidade) && periodicidade !== 'Único';

export const novaParcela = (tipoValor: ParcelaDePagamento['tipoValor'] = 'Percentual'): ParcelaDePagamento => ({
  id: `pp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
  tipoValor,
});

const TOLERANCIA = 0.005;

// Valor da parcela para exibição: "30%" ou "R$ 10.000,00".
export const valorDaParcela = (p: ParcelaDePagamento, moedaPadrao: Moeda = 'BRL'): string =>
  p.tipoValor === 'Percentual'
    ? `${(p.percentual ?? 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`
    : formatCurrency(p.valor ?? 0, p.moeda || moedaPadrao);

export const eventoDaParcela = (p: Pick<ParcelaDePagamento, 'evento' | 'eventoOutro'>): string =>
  !p.evento ? 'Evento não informado' : p.evento === OUTRO_EVENTO ? (p.eventoOutro || '').trim() || OUTRO_EVENTO : p.evento;

export const vencimentoDaParcela = (p: ParcelaDePagamento): string => {
  if (!((p.vencimentoDias ?? 0) > 0)) return '';
  const ref = marcoNaFrase(p.vencimentoReferencia, p.vencimentoReferenciaOutra);
  return `${quantidadeComUnidade(p.vencimentoDias!, p.vencimentoUnidade || 'dias corridos')}${ref ? ` após ${ref}` : ''}`;
};

// "Parcela 1: 30%, faturada após a assinatura do contrato; vencimento em 30 dias corridos após a emissão da nota fiscal."
export const descreverParcela = (p: ParcelaDePagamento, indice: number, moedaPadrao: Moeda = 'BRL'): string => {
  const evento = p.evento ? `, faturada após ${marcoNaFrase(p.evento, p.eventoOutro)}` : '';
  const venc = vencimentoDaParcela(p);
  return `Parcela ${indice + 1}: ${valorDaParcela(p, moedaPadrao)}${evento}${venc ? `; vencimento em ${venc}` : ''}.`;
};

// Resumo curto, para o campo "Principais condições de pagamento" do contrato.
export const resumoDasParcelas = (parcelas: ParcelaDePagamento[] | undefined, moedaPadrao: Moeda = 'BRL'): string =>
  (parcelas || [])
    .map((p) => `${valorDaParcela(p, moedaPadrao)} ${p.evento ? eventoDaParcela(p).toLowerCase() : ''}`.trim())
    .join(' · ');

// Prazo de pagamento padrão (D-93: sem a condição específica do pagamento, que é exibida em campo próprio).
export const descreverVencimento = (v?: VencimentoDoPagamento): string => {
  if (!v || !((v.dias ?? 0) > 0)) return '';
  const ref = marcoNaFrase(v.referencia, v.referenciaOutra);
  return `${quantidadeComUnidade(v.dias!, v.unidade || 'dias corridos')}${ref ? ` após ${ref}` : ''}.`;
};

type CamposDeFaturamento = Pick<
  Proposal,
  | 'formaPrimeiroFaturamento'
  | 'dataPrimeiroFaturamento'
  | 'eventoPrimeiroFaturamento'
  | 'eventoPrimeiroFaturamentoOutro'
  | 'periodicidadeFaturamento'
  | 'periodicidadeOutra'
  | 'eventoInicioFaturamento'
  | 'eventoInicioFaturamentoOutro'
>;

// Data prevista ou evento que determina o início do faturamento. Propostas da D-88 só têm a data.
export const descreverPrimeiroFaturamento = (p: CamposDeFaturamento): string => {
  if (p.formaPrimeiroFaturamento === 'Evento') {
    return p.eventoPrimeiroFaturamento
      ? `Após ${marcoNaFrase(p.eventoPrimeiroFaturamento, p.eventoPrimeiroFaturamentoOutro)}`
      : '';
  }
  return p.dataPrimeiroFaturamento ? formatDateBR(p.dataPrimeiroFaturamento) : '';
};

export const descreverPeriodicidade = (p: CamposDeFaturamento): string => {
  if (!p.periodicidadeFaturamento) return '';
  const nome =
    p.periodicidadeFaturamento === 'Outra periodicidade'
      ? (p.periodicidadeOutra || '').trim() || 'Outra periodicidade'
      : p.periodicidadeFaturamento;
  if (!periodicidadeRecorrente(p.periodicidadeFaturamento) || !p.eventoInicioFaturamento) return nome;
  return `${nome}, a partir de ${marcoNaFrase(p.eventoInicioFaturamento, p.eventoInicioFaturamentoOutro)}`;
};

// Guarda só os campos da forma escolhida (percentual ou valor fixo) e os preenchidos.
export const limparParcela = (p: ParcelaDePagamento, moedaUnica?: Moeda): ParcelaDePagamento => {
  const base: ParcelaDePagamento = { id: p.id, tipoValor: p.tipoValor };
  if (p.tipoValor === 'Percentual') base.percentual = p.percentual ?? 0;
  else {
    base.valor = p.valor ?? 0;
    base.moeda = moedaUnica || p.moeda || 'BRL';
  }
  if (p.evento) {
    base.evento = p.evento;
    if (p.evento === OUTRO_EVENTO && (p.eventoOutro || '').trim()) base.eventoOutro = p.eventoOutro!.trim();
  }
  if ((p.vencimentoDias ?? 0) > 0) {
    base.vencimentoDias = p.vencimentoDias;
    base.vencimentoUnidade = p.vencimentoUnidade || 'dias corridos';
    if (p.vencimentoReferencia) {
      base.vencimentoReferencia = p.vencimentoReferencia;
      if (p.vencimentoReferencia === OUTRO_EVENTO && (p.vencimentoReferenciaOutra || '').trim())
        base.vencimentoReferenciaOutra = p.vencimentoReferenciaOutra!.trim();
    }
  }
  return base;
};

// Validação das parcelas (D-91). Só percentuais: somam 100%. Valor fixo só com uma moeda (decisão de
// 17/12/2026); então fixos + percentuais aplicados ao total = total. Sem parcelas, nada a validar.
export const errosDasParcelas = (parcelas: ParcelaDePagamento[], totais: TotalPorMoeda[]): string[] => {
  if (parcelas.length === 0) return [];
  const erros: string[] = [];
  parcelas.forEach((p, i) => {
    const n = i + 1;
    if (p.tipoValor === 'Percentual' && !((p.percentual ?? 0) > 0)) erros.push(`Informe o percentual da parcela ${n}.`);
    if (p.tipoValor === 'Valor fixo' && !((p.valor ?? 0) > 0)) erros.push(`Informe o valor da parcela ${n}.`);
    if (p.evento === OUTRO_EVENTO && !(p.eventoOutro || '').trim())
      erros.push(`Descreva o evento que gera o faturamento da parcela ${n}.`);
    if ((p.vencimentoDias ?? 0) > 0 && !p.vencimentoReferencia)
      erros.push(`Informe a partir de quando conta o vencimento da parcela ${n}.`);
    if (p.vencimentoReferencia === OUTRO_EVENTO && (p.vencimentoDias ?? 0) > 0 && !(p.vencimentoReferenciaOutra || '').trim())
      erros.push(`Descreva o evento que inicia a contagem do vencimento da parcela ${n}.`);
  });
  if (erros.length > 0) return erros;

  const somaPercentual = parcelas.reduce((acc, p) => acc + (p.tipoValor === 'Percentual' ? p.percentual ?? 0 : 0), 0);
  const fixas = parcelas.filter((p) => p.tipoValor === 'Valor fixo');
  if (fixas.length === 0) {
    if (Math.abs(somaPercentual - 100) > TOLERANCIA)
      erros.push(
        `Os percentuais das parcelas somam ${somaPercentual.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%; o total precisa ser 100%.`
      );
    return erros;
  }
  if (totais.length > 1) {
    erros.push('Com itens em mais de uma moeda, as parcelas só podem ser percentuais.');
    return erros;
  }
  const moeda = totais[0]?.moeda ?? 'BRL';
  const total = totais[0]?.total ?? 0;
  const soma = fixas.reduce((acc, p) => acc + (p.valor ?? 0), 0) + (somaPercentual / 100) * total;
  if (Math.abs(soma - total) > 0.01)
    erros.push(
      `As parcelas somam ${formatCurrency(soma, moeda)}, mas o valor total é ${formatCurrency(total, moeda)}.`
    );
  return erros;
};

// Textos livres anteriores à D-91, exibidos só para leitura enquanto a estrutura correspondente não for
// preenchida. Nada é apagado: os textos continuam gravados na proposta.
export const textosAnteriores = (
  p: Pick<
    Proposal,
    | 'itens'
    | 'parcelasPagamento'
    | 'condicoesPagamento'
    | 'parcelas'
    | 'vencimento'
    | 'vencimentoPagamento'
    | 'prazosEntrega'
    | 'garantias'
    | 'prazoVigenciaMeses'
    | 'periodoMinimoVigenciaMeses'
  > &
    Partial<CamposDeFaturamento> &
    Pick<Partial<Proposal>, 'modalidadeFaturamento'>
): Array<{ rotulo: string; valor: string }> => {
  const lista: Array<{ rotulo: string; valor: string }> = [];
  const add = (rotulo: string, valor?: string | number) => {
    const v = valor === undefined || valor === null ? '' : String(valor).trim();
    if (v) lista.push({ rotulo, valor: v });
  };
  if ((p.parcelasPagamento || []).length === 0) {
    add('Condições de pagamento', p.condicoesPagamento);
    add('Parcelas', p.parcelas);
  }
  if (!p.vencimento) add('Vencimento do pagamento', p.vencimentoPagamento);
  // D-93: primeiro faturamento, periodicidade e início gerais (D-88/D-91). Na modalidade Recorrente o primeiro
  // faturamento passou ao bloco recorrente; nas modalidades com recorrência, a periodicidade e o início também.
  if (p.modalidadeFaturamento !== 'Recorrente') add('Primeiro faturamento', descreverPrimeiroFaturamento(p));
  if (!usaRecorrente(p.modalidadeFaturamento)) add('Periodicidade de faturamento', descreverPeriodicidade(p));
  // Prazos somem quando algum item tem etapas; garantias, quando algum item tem garantia estruturada
  if (!p.itens.some((i) => (i.etapas || []).length > 0)) add('Prazos de entrega', p.prazosEntrega);
  if (!p.itens.some((i) => i.garantia)) add('Garantias', p.garantias);
  const temLocacao = p.itens.some((i) => (i.etapas || []).some((e) => e.tipo === 'Locação'));
  if (p.prazoVigenciaMeses != null) add('Prazo de vigência', `${p.prazoVigenciaMeses} meses`);
  if (!temLocacao && p.periodoMinimoVigenciaMeses != null)
    add('Período mínimo de vigência', `${p.periodoMinimoVigenciaMeses} meses`);
  return lista;
};

// Texto do campo "Principais condições de pagamento" do contrato: as parcelas estruturadas ou, sem elas,
// o texto anterior da proposta (mesmo formato de antes da D-91).
// D-93: com cobrança recorrente, o resumo acrescenta "Recorrente: R$ 14.600,00 mensal", separado das parcelas.
export const condicoesPrincipaisDaProposta = (p: Proposal, separador = ' · '): string => {
  const parcelas = usaParcelas(p.modalidadeFaturamento) || !p.modalidadeFaturamento ? p.parcelasPagamento || [] : [];
  const recorrente = usaRecorrente(p.modalidadeFaturamento) ? resumoDoRecorrente(p.faturamentoRecorrente) : '';
  if (parcelas.length > 0 || recorrente) {
    const totais = totaisPorMoeda(p.itens, p.descontoGeralPercentual);
    return [
      parcelas.length > 0 ? resumoDasParcelas(parcelas, totais.length === 1 ? totais[0].moeda : 'BRL') : '',
      recorrente ? `Recorrente: ${recorrente}` : '',
    ]
      .filter(Boolean)
      .join(separador);
  }
  return [p.condicoesPagamento, p.parcelas].filter((v) => v && v.trim()).join(separador);
};

// Resumo comercial do contrato. Prazos e garantias estruturados ficam por item (não são juntados num texto);
// sem estrutura, entram os textos anteriores, como antes.
export const resumoComercialDaProposta = (p: Proposal): string => {
  const partes: string[] = [];
  if (p.modeloPrecificacao) partes.push(`Precificação: ${p.modeloPrecificacao}`);
  const temEtapas = p.itens.some((i) => (i.etapas || []).length > 0);
  const temGarantia = p.itens.some((i) => i.garantia);
  if (temEtapas || temGarantia) partes.push('Prazos de execução e garantias registrados por item');
  if (!temEtapas && p.prazosEntrega) partes.push(`Entrega: ${p.prazosEntrega}`);
  if (!temGarantia && p.garantias) partes.push(`Garantia: ${p.garantias}`);
  if (p.condicoesEspecificas) partes.push(p.condicoesEspecificas);
  return partes.join(' · ');
};

// ---------------------------------------------------------------------------------------------------------
// D-93: modalidade de faturamento (Parcelado, Recorrente ou Ambos) e condições de faturamento recorrente.

export const MODALIDADES_DE_FATURAMENTO: Array<{ valor: ModalidadeDeFaturamento; ajuda: string }> = [
  { valor: 'Parcelado', ajuda: 'Pagamento em parcelas.' },
  { valor: 'Recorrente', ajuda: 'Cobranças periódicas.' },
  { valor: 'Ambos', ajuda: 'Parcelas e cobrança recorrente, independentes.' },
];

export const usaParcelas = (m?: ModalidadeDeFaturamento): boolean => m === 'Parcelado' || m === 'Ambos';
export const usaRecorrente = (m?: ModalidadeDeFaturamento): boolean => m === 'Recorrente' || m === 'Ambos';

export const PERIODICIDADES_RECORRENTES = [
  'Semanal',
  'Quinzenal',
  'Mensal',
  'Bimestral',
  'Trimestral',
  'Semestral',
  'Anual',
  'Outra periodicidade',
];

export const TERMINOS_DA_RECORRENCIA: TerminoDaRecorrencia[] = ['Data de término', 'Duração', 'Prazo indeterminado'];

const temTexto = (v?: string) => Boolean((v || '').trim());

// "dd/mm/aaaa" ou "Após a assinatura do contrato"
const descreverMomento = (forma?: 'Data prevista' | 'Evento', data?: string, evento?: string, outro?: string): string => {
  if (forma === 'Evento') return evento ? `Após ${marcoNaFrase(evento, outro)}` : '';
  return data ? formatDateBR(data) : '';
};

export const nomeDaPeriodicidade = (r?: FaturamentoRecorrente): string =>
  !r?.periodicidade
    ? ''
    : r.periodicidade === 'Outra periodicidade'
    ? (r.periodicidadeOutra || '').trim() || 'Outra periodicidade'
    : r.periodicidade;

export const valorDaCobranca = (r?: FaturamentoRecorrente): string =>
  r && (r.valor ?? 0) > 0 ? formatCurrency(r.valor!, r.moeda || 'BRL') : '';

export const descreverInicioDaRecorrencia = (r?: FaturamentoRecorrente): string =>
  r ? descreverMomento(r.formaInicio, r.dataInicio, r.eventoInicio, r.eventoInicioOutro) : '';

export const descreverPrimeiroFaturamentoRecorrente = (r?: FaturamentoRecorrente): string =>
  r
    ? descreverMomento(r.formaPrimeiroFaturamento, r.dataPrimeiroFaturamento, r.eventoPrimeiroFaturamento, r.eventoPrimeiroFaturamentoOutro)
    : '';

export const descreverTermino = (r?: FaturamentoRecorrente): string => {
  if (!r?.termino) return '';
  if (r.termino === 'Prazo indeterminado') return 'Prazo indeterminado';
  if (r.termino === 'Duração') return (r.duracaoMeses ?? 0) > 0 ? quantidadeComUnidade(r.duracaoMeses!, 'meses') : '';
  return r.dataTermino ? `Até ${formatDateBR(r.dataTermino)}` : '';
};

// Prazo próprio da cobrança recorrente (exceção ao prazo padrão); vazio = prazo padrão.
export const prazoProprioDoRecorrente = (r?: FaturamentoRecorrente): string => {
  if (!r || !((r.vencimentoDias ?? 0) > 0)) return '';
  const ref = marcoNaFrase(r.vencimentoReferencia, r.vencimentoReferenciaOutra);
  return `${quantidadeComUnidade(r.vencimentoDias!, r.vencimentoUnidade || 'dias corridos')}${ref ? ` após ${ref}` : ''}`;
};

// "R$ 14.600,00 mensal" (resumo do contrato e totais)
export const resumoDoRecorrente = (r?: FaturamentoRecorrente): string =>
  [valorDaCobranca(r), nomeDaPeriodicidade(r).toLowerCase()].filter(Boolean).join(' ');

// Primeiro faturamento das parcelas: o evento da 1ª parcela.
export const primeiroFaturamentoDasParcelas = (parcelas?: ParcelaDePagamento[]): string => {
  const primeira = (parcelas || [])[0];
  return primeira?.evento ? `Na 1ª parcela, após ${marcoNaFrase(primeira.evento, primeira.eventoOutro)}` : '';
};

// Exceções ao prazo padrão: parcelas e cobrança recorrente com prazo próprio.
export const excecoesDePrazo = (
  p: Pick<Proposal, 'modalidadeFaturamento' | 'parcelasPagamento' | 'faturamentoRecorrente'>
): string[] => {
  const lista: string[] = [];
  if (usaParcelas(p.modalidadeFaturamento) || !p.modalidadeFaturamento)
    (p.parcelasPagamento || []).forEach((parcela, i) => {
      const venc = vencimentoDaParcela(parcela);
      if (venc) lista.push(`Parcela ${i + 1}: ${venc}`);
    });
  if (usaRecorrente(p.modalidadeFaturamento)) {
    const prazo = prazoProprioDoRecorrente(p.faturamentoRecorrente);
    if (prazo) lista.push(`Cobrança recorrente: ${prazo}`);
  }
  return lista;
};

// Há algo preenchido no bloco recorrente? (para avisar antes de descartar)
export const recorrentePreenchido = (r?: FaturamentoRecorrente): boolean =>
  Boolean(r) &&
  Object.entries(r!).some(([campo, v]) => campo !== 'moeda' && v !== undefined && v !== '' && v !== 0);

// Validação mínima (decisão de 17/12/2026): valor, moeda e periodicidade; o restante é opcional, mas o que
// for escolhido precisa estar completo.
export const errosDoRecorrente = (r: FaturamentoRecorrente): string[] => {
  const erros: string[] = [];
  if (!((r.valor ?? 0) > 0)) erros.push('Informe o valor da cobrança recorrente.');
  if (!r.moeda) erros.push('Informe a moeda da cobrança recorrente.');
  if (!r.periodicidade) erros.push('Informe a periodicidade da cobrança recorrente.');
  if (r.periodicidade === 'Outra periodicidade' && !temTexto(r.periodicidadeOutra))
    erros.push('Informe qual é a periodicidade da cobrança recorrente.');
  if (r.formaInicio === 'Evento' && r.eventoInicio === OUTRO_EVENTO && !temTexto(r.eventoInicioOutro))
    erros.push('Descreva o evento de início da recorrência.');
  if (
    r.formaPrimeiroFaturamento === 'Evento' &&
    r.eventoPrimeiroFaturamento === OUTRO_EVENTO &&
    !temTexto(r.eventoPrimeiroFaturamentoOutro)
  )
    erros.push('Descreva o evento do primeiro faturamento recorrente.');
  if (r.termino === 'Data de término' && !r.dataTermino) erros.push('Informe a data de término da recorrência.');
  if (r.termino === 'Duração' && !((r.duracaoMeses ?? 0) > 0)) erros.push('Informe a duração da recorrência, em meses.');
  if (
    r.termino === 'Data de término' &&
    r.dataTermino &&
    r.formaInicio !== 'Evento' &&
    r.dataInicio &&
    r.dataTermino < r.dataInicio
  )
    erros.push('O término da recorrência não pode ser anterior ao início.');
  if ((r.vencimentoDias ?? 0) > 0 && !r.vencimentoReferencia)
    erros.push('Informe a partir de quando conta o prazo de pagamento da cobrança recorrente.');
  if ((r.vencimentoDias ?? 0) > 0 && r.vencimentoReferencia === OUTRO_EVENTO && !temTexto(r.vencimentoReferenciaOutra))
    erros.push('Descreva o evento que inicia a contagem do prazo da cobrança recorrente.');
  return erros;
};

// Guarda só os campos pertinentes às escolhas feitas.
export const limparRecorrente = (r: FaturamentoRecorrente, moedaPadrao: Moeda): FaturamentoRecorrente => {
  const base: FaturamentoRecorrente = { valor: r.valor ?? 0, moeda: r.moeda || moedaPadrao };
  if (r.periodicidade) {
    base.periodicidade = r.periodicidade;
    if (r.periodicidade === 'Outra periodicidade') base.periodicidadeOutra = (r.periodicidadeOutra || '').trim();
  }
  const momento = (
    forma: 'Data prevista' | 'Evento' | undefined,
    data: string | undefined,
    evento: string | undefined,
    outro: string | undefined
  ) =>
    forma === 'Evento'
      ? evento
        ? { forma, evento, outro: evento === OUTRO_EVENTO ? (outro || '').trim() : undefined }
        : null
      : data
      ? { forma: 'Data prevista' as const, data }
      : null;
  const inicio = momento(r.formaInicio, r.dataInicio, r.eventoInicio, r.eventoInicioOutro);
  if (inicio) {
    base.formaInicio = inicio.forma;
    if ('data' in inicio) base.dataInicio = inicio.data;
    else {
      base.eventoInicio = inicio.evento;
      if (inicio.outro) base.eventoInicioOutro = inicio.outro;
    }
  }
  const primeiro = momento(
    r.formaPrimeiroFaturamento,
    r.dataPrimeiroFaturamento,
    r.eventoPrimeiroFaturamento,
    r.eventoPrimeiroFaturamentoOutro
  );
  if (primeiro) {
    base.formaPrimeiroFaturamento = primeiro.forma;
    if ('data' in primeiro) base.dataPrimeiroFaturamento = primeiro.data;
    else {
      base.eventoPrimeiroFaturamento = primeiro.evento;
      if (primeiro.outro) base.eventoPrimeiroFaturamentoOutro = primeiro.outro;
    }
  }
  if (r.termino) {
    base.termino = r.termino;
    if (r.termino === 'Data de término') base.dataTermino = r.dataTermino;
    if (r.termino === 'Duração') base.duracaoMeses = r.duracaoMeses;
  }
  if ((r.vencimentoDias ?? 0) > 0) {
    base.vencimentoDias = r.vencimentoDias;
    base.vencimentoUnidade = r.vencimentoUnidade || 'dias corridos';
    if (r.vencimentoReferencia) {
      base.vencimentoReferencia = r.vencimentoReferencia;
      if (r.vencimentoReferencia === OUTRO_EVENTO && temTexto(r.vencimentoReferenciaOutra))
        base.vencimentoReferenciaOutra = r.vencimentoReferenciaOutra!.trim();
    }
  }
  return base;
};

// Modalidade das propostas gravadas antes da D-93 (decisão de 17/12/2026, "Inferir e converter"): com parcelas
// e sem periodicidade recorrente = Parcelado; só periodicidade recorrente = Recorrente; os dois = Ambos; nenhum
// = sem modalidade. Periodicidade e evento de início passam ao bloco recorrente (o valor fica em branco); na
// modalidade Recorrente, o primeiro faturamento geral também. Os campos antigos continuam gravados.
export const comModalidadeInferida = <T extends Partial<Proposal>>(p: T, forcada?: ModalidadeDeFaturamento): T => {
  if (p.modalidadeFaturamento) return p;
  const temParcelas = (p.parcelasPagamento || []).length > 0;
  const recorrente = periodicidadeRecorrente(p.periodicidadeFaturamento);
  const modalidade: ModalidadeDeFaturamento | undefined =
    forcada || (temParcelas && recorrente ? 'Ambos' : temParcelas ? 'Parcelado' : recorrente ? 'Recorrente' : undefined);
  if (!modalidade) return p;
  if (!usaRecorrente(modalidade)) return { ...p, modalidadeFaturamento: modalidade };
  const periodicidade = (p.periodicidadeFaturamento || '').trim();
  const naLista = PERIODICIDADES_RECORRENTES.includes(periodicidade);
  const r: FaturamentoRecorrente = {
    periodicidade: naLista ? periodicidade : 'Outra periodicidade',
    periodicidadeOutra: naLista ? p.periodicidadeOutra : periodicidade,
  };
  if (p.eventoInicioFaturamento) {
    r.formaInicio = 'Evento';
    r.eventoInicio = p.eventoInicioFaturamento;
    r.eventoInicioOutro = p.eventoInicioFaturamentoOutro;
  }
  if (modalidade === 'Recorrente') {
    if (p.formaPrimeiroFaturamento === 'Evento' && p.eventoPrimeiroFaturamento) {
      r.formaPrimeiroFaturamento = 'Evento';
      r.eventoPrimeiroFaturamento = p.eventoPrimeiroFaturamento;
      r.eventoPrimeiroFaturamentoOutro = p.eventoPrimeiroFaturamentoOutro;
    } else if (p.formaPrimeiroFaturamento !== 'Evento' && p.dataPrimeiroFaturamento) {
      r.formaPrimeiroFaturamento = 'Data prevista';
      r.dataPrimeiroFaturamento = p.dataPrimeiroFaturamento;
    }
  }
  // Remove chaves vazias
  (Object.keys(r) as Array<keyof FaturamentoRecorrente>).forEach((k) => r[k] === undefined && delete r[k]);
  return { ...p, modalidadeFaturamento: modalidade, faturamentoRecorrente: r };
};
