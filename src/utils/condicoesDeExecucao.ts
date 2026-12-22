import {
  CommercialItem,
  DefinicaoDaCondicao,
  EtapaDeExecucao,
  GarantiaDoItem,
  TipoDeEtapa,
  UnidadeDePrazo,
} from '../types/estos';
import { formatDateBR } from './formatters';

// Prazos e condições de execução dos itens da proposta (D-91).

export const DEFINICOES: DefinicaoDaCondicao[] = ['Definida', 'A definir contratualmente', 'Não aplicável'];

export const TIPOS_DE_ETAPA: TipoDeEtapa[] = [
  'Entrega',
  'Instalação',
  'Treinamento',
  'Mobilização',
  'Operação',
  'Locação',
  'Outra etapa',
];

// D-94: categorias que o Comercial seleciona para incluir no item. Nenhuma entra sozinha e a
// garantia é uma categoria como as outras, não obrigatória.
export type CategoriaDeCondicao = TipoDeEtapa | 'Garantia';

export const CATEGORIAS_DE_CONDICAO: CategoriaDeCondicao[] = [
  'Garantia',
  'Entrega',
  'Instalação',
  'Treinamento',
  'Mobilização',
  'Operação',
  'Locação',
  'Outra etapa',
];

export const SEM_CONDICOES = 'Nenhuma etapa ou condição cadastrada';

// Só "Outra etapa" se repete no mesmo item (cada uma tem nome próprio); as demais saem da seleção depois de usadas.
export const categoriasDisponiveis = (item: Pick<CommercialItem, 'etapas' | 'garantia'>): CategoriaDeCondicao[] =>
  CATEGORIAS_DE_CONDICAO.filter((c) =>
    c === 'Outra etapa'
      ? true
      : c === 'Garantia'
        ? !item.garantia
        : !(item.etapas || []).some((e) => e.tipo === c)
  );

export const UNIDADES_DE_PRAZO: UnidadeDePrazo[] = ['dias úteis', 'dias corridos', 'meses'];
export const UNIDADES_DE_PERIODO: UnidadeDePrazo[] = ['meses', 'anos'];
export const UNIDADES_DE_GARANTIA: UnidadeDePrazo[] = ['dias', 'meses', 'anos'];

export const OUTRO_EVENTO = 'Outro evento';
export const OUTRA_CONDICAO = 'Outra condição';

export const MARCOS_INICIAIS = [
  'Assinatura do contrato',
  'Entrega do equipamento',
  'Instalação',
  'Aceite técnico',
  'Emissão da ordem de serviço',
  'Liberação de acesso ou infraestrutura pelo cliente',
  OUTRO_EVENTO,
];

export const MARCOS_DA_GARANTIA = [
  'Entrega do equipamento',
  'Instalação',
  'Aceite técnico',
  'Comissionamento', // D-94
  OUTRA_CONDICAO,
];

interface CampoDeData {
  campo: 'dataPrevistaInicio' | 'dataPrevistaConclusao';
  rotulo: string;
}

interface ConfiguracaoDaEtapa {
  rotuloDuracao: string;
  unidades: UnidadeDePrazo[];
  marco: boolean; // prazo relativo: pede o marco inicial da contagem
  datas: CampoDeData[];
  periodoMinimo?: boolean;
  rotuloComplemento: string; // D-94: campo opcional de condições da etapa
}

// Campos de cada tipo de etapa: só os pertinentes aparecem no formulário.
export const CONFIGURACAO_DA_ETAPA: Record<TipoDeEtapa, ConfiguracaoDaEtapa> = {
  Entrega: {
    rotuloDuracao: 'Prazo de entrega',
    unidades: UNIDADES_DE_PRAZO,
    marco: true,
    datas: [{ campo: 'dataPrevistaConclusao', rotulo: 'Data prevista da entrega' }],
    rotuloComplemento: 'Condições adicionais',
  },
  Instalação: {
    rotuloDuracao: 'Prazo de instalação',
    unidades: UNIDADES_DE_PRAZO,
    marco: true,
    datas: [
      { campo: 'dataPrevistaInicio', rotulo: 'Início previsto' },
      { campo: 'dataPrevistaConclusao', rotulo: 'Conclusão prevista' },
    ],
    rotuloComplemento: 'Condições de execução',
  },
  Treinamento: {
    rotuloDuracao: 'Prazo para o treinamento',
    unidades: UNIDADES_DE_PRAZO,
    marco: true,
    datas: [{ campo: 'dataPrevistaInicio', rotulo: 'Data prevista' }],
    rotuloComplemento: 'Condições de realização',
  },
  Mobilização: {
    rotuloDuracao: 'Prazo de mobilização',
    unidades: UNIDADES_DE_PRAZO,
    marco: true,
    datas: [{ campo: 'dataPrevistaConclusao', rotulo: 'Mobilização prevista' }],
    rotuloComplemento: 'Condições complementares',
  },
  Operação: {
    rotuloDuracao: 'Duração da operação',
    unidades: ['dias corridos', 'meses', 'anos'],
    marco: false,
    datas: [
      { campo: 'dataPrevistaInicio', rotulo: 'Início previsto da operação' },
      { campo: 'dataPrevistaConclusao', rotulo: 'Término previsto da operação' },
    ],
    rotuloComplemento: 'Condições complementares',
  },
  Locação: {
    rotuloDuracao: 'Duração prevista da locação',
    unidades: UNIDADES_DE_PERIODO,
    marco: false,
    periodoMinimo: true,
    datas: [
      { campo: 'dataPrevistaInicio', rotulo: 'Início previsto da locação' },
      { campo: 'dataPrevistaConclusao', rotulo: 'Término previsto' },
    ],
    rotuloComplemento: 'Condições complementares',
  },
  'Outra etapa': {
    rotuloDuracao: 'Prazo',
    unidades: UNIDADES_DE_PRAZO,
    marco: true,
    datas: [
      { campo: 'dataPrevistaInicio', rotulo: 'Início previsto' },
      { campo: 'dataPrevistaConclusao', rotulo: 'Conclusão prevista' },
    ],
    rotuloComplemento: 'Condições complementares',
  },
};

// Marcos contextuais: a etapa não conta a partir dela mesma (ex.: a instalação não começa "após a instalação").
const MARCO_DA_PROPRIA_ETAPA: Partial<Record<TipoDeEtapa, string>> = {
  Entrega: 'Entrega do equipamento',
  Instalação: 'Instalação',
};

export const marcosDaEtapa = (tipo: TipoDeEtapa): string[] =>
  MARCOS_INICIAIS.filter((m) => m !== MARCO_DA_PROPRIA_ETAPA[tipo]);

export const novaEtapa = (tipo: TipoDeEtapa): EtapaDeExecucao => ({
  id: `et-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
  tipo,
  definicao: 'Definida',
  unidade: CONFIGURACAO_DA_ETAPA[tipo].unidades.includes('dias corridos') ? 'dias corridos' : 'meses',
  ...(CONFIGURACAO_DA_ETAPA[tipo].periodoMinimo ? { unidadePeriodoMinimo: 'meses' as UnidadeDePrazo } : {}),
});

export const nomeDaEtapa = (e: Pick<EtapaDeExecucao, 'tipo' | 'nomeOutra'>): string =>
  e.tipo === 'Outra etapa' ? (e.nomeOutra || '').trim() || 'Outra etapa' : e.tipo;

// 1 dia corrido, 2 dias úteis, 1 mês, 3 anos
const SINGULAR: Record<UnidadeDePrazo, string> = {
  'dias úteis': 'dia útil',
  'dias corridos': 'dia corrido',
  dias: 'dia',
  meses: 'mês',
  anos: 'ano',
};

export const quantidadeComUnidade = (n: number, unidade?: UnidadeDePrazo): string => {
  const u = unidade || 'dias corridos';
  return `${n.toLocaleString('pt-BR')} ${n === 1 ? SINGULAR[u] : u}`;
};

// Marco dentro da frase: "após a assinatura do contrato", "após o aceite técnico".
const MARCO_NA_FRASE: Record<string, string> = {
  'Assinatura do contrato': 'a assinatura do contrato',
  'Entrega do equipamento': 'a entrega do equipamento',
  Instalação: 'a instalação',
  'Aceite técnico': 'o aceite técnico',
  'Emissão da ordem de serviço': 'a emissão da ordem de serviço',
  'Liberação de acesso ou infraestrutura pelo cliente': 'a liberação de acesso ou infraestrutura pelo cliente',
  Comissionamento: 'o comissionamento',
  'Início da operação': 'o início da operação',
  'Emissão da nota fiscal': 'a emissão da nota fiscal',
  Faturamento: 'o faturamento',
};

export const marcoNaFrase = (marco?: string, outro?: string): string => {
  if (!marco) return '';
  if (marco === OUTRO_EVENTO || marco === OUTRA_CONDICAO) return (outro || '').trim() || 'evento a informar';
  return MARCO_NA_FRASE[marco] || marco.toLowerCase();
};

// Rótulo do marco para tabelas: "Outro evento" mostra o evento informado.
export const rotuloDoMarco = (marco?: string, outro?: string): string =>
  !marco ? '' : marco === OUTRO_EVENTO || marco === OUTRA_CONDICAO ? (outro || '').trim() || marco : marco;

const periodoPrevisto = (inicio?: string, fim?: string): string => {
  if (inicio && fim) return `${formatDateBR(inicio)} a ${formatDateBR(fim)}`;
  if (inicio) return `início em ${formatDateBR(inicio)}`;
  if (fim) return formatDateBR(fim);
  return '';
};

// Descrição padronizada da etapa, montada a partir dos campos (o Comercial não escreve a frase).
// D-94: as condições complementares da etapa entram depois do prazo, como na garantia.
export const descreverEtapa = (e: EtapaDeExecucao): string => {
  const frase = fraseDoPrazo(e);
  const complemento = e.definicao === 'Definida' ? (e.condicaoComplementar || '').trim() : '';
  return complemento ? `${frase} ${complemento}` : frase;
};

const fraseDoPrazo = (e: EtapaDeExecucao): string => {
  const nome = nomeDaEtapa(e);
  if (e.definicao === 'A definir contratualmente') return `${nome}: a definir contratualmente.`;
  if (e.definicao === 'Não aplicável') return `${nome}: não aplicável.`;
  const cfg = CONFIGURACAO_DA_ETAPA[e.tipo];
  const previsto = periodoPrevisto(e.dataPrevistaInicio, e.dataPrevistaConclusao);
  const temDuracao = (e.duracao ?? 0) > 0;

  if (!cfg.marco) {
    // Operação e locação: período de execução
    const partes: string[] = [];
    if (temDuracao) partes.push(`${nome} por ${quantidadeComUnidade(e.duracao!, e.unidade)}`);
    else partes.push(nome);
    if (cfg.periodoMinimo && (e.periodoMinimo ?? 0) > 0)
      partes.push(`com permanência mínima de ${quantidadeComUnidade(e.periodoMinimo!, e.unidadePeriodoMinimo)}`);
    let frase = partes.join(', ');
    if (previsto) frase += ` (previsão: ${previsto})`;
    else if (!temDuracao) frase += ': prazo não informado';
    return `${frase}.`;
  }

  if (temDuracao) {
    const marco = marcoNaFrase(e.marco, e.marcoOutro);
    let frase = `${nome} em até ${quantidadeComUnidade(e.duracao!, e.unidade)}${marco ? ` após ${marco}` : ''}`;
    if (previsto) frase += ` (previsão: ${previsto})`;
    return `${frase}.`;
  }
  if (previsto) {
    if (e.tipo === 'Outra etapa') return `${nome}: previsão ${previsto}.`;
    return `${nome} ${e.tipo === 'Treinamento' ? 'previsto' : 'prevista'} para ${previsto}.`;
  }
  return `${nome}: prazo não informado.`;
};

export const descreverGarantia = (g?: GarantiaDoItem): string => {
  if (!g) return '';
  if (g.definicao === 'A definir contratualmente') return 'Garantia: a definir contratualmente.';
  if (g.definicao === 'Não aplicável') return 'Garantia: não aplicável.';
  const partes: string[] = [];
  if ((g.duracao ?? 0) > 0) {
    const marco = marcoNaFrase(g.marco, g.marcoOutro);
    partes.push(`Garantia de ${quantidadeComUnidade(g.duracao!, g.unidade || 'meses')}${marco ? ` após ${marco}` : ''}`);
  } else partes.push('Garantia: prazo não informado');
  const complemento = (g.condicaoComplementar || '').trim();
  return `${partes.join('')}.${complemento ? ` ${complemento}` : ''}`;
};

// Resumo do item para o indicador da seção (D-94): só as etapas e condições efetivamente cadastradas.
export const resumoDasCondicoes = (item: Pick<CommercialItem, 'etapas' | 'garantia'>): string => {
  const nomes = [...(item.etapas || []).map(nomeDaEtapa), ...(item.garantia ? ['Garantia'] : [])];
  return nomes.length === 0 ? SEM_CONDICOES : nomes.join(' · ');
};

// Frases do item (etapas e garantia), na ordem do cadastro.
export const frasesDoItem = (item: Pick<CommercialItem, 'etapas' | 'garantia'>): string[] => [
  ...(item.etapas || []).map(descreverEtapa),
  ...(item.garantia ? [descreverGarantia(item.garantia)] : []),
];

// Guarda a etapa só com os campos do seu tipo e da sua definição (nada de valores escondidos).
export const limparEtapa = (e: EtapaDeExecucao): EtapaDeExecucao => {
  const base: EtapaDeExecucao = { id: e.id, tipo: e.tipo, definicao: e.definicao };
  if (e.tipo === 'Outra etapa' && (e.nomeOutra || '').trim()) base.nomeOutra = e.nomeOutra!.trim();
  if (e.definicao !== 'Definida') return base;
  const cfg = CONFIGURACAO_DA_ETAPA[e.tipo];
  if ((e.duracao ?? 0) > 0) {
    base.duracao = e.duracao;
    base.unidade = e.unidade;
  }
  if (cfg.marco && e.marco) {
    base.marco = e.marco;
    if (e.marco === OUTRO_EVENTO && (e.marcoOutro || '').trim()) base.marcoOutro = e.marcoOutro!.trim();
  }
  cfg.datas.forEach(({ campo }) => {
    if (e[campo]) base[campo] = e[campo];
  });
  if (cfg.periodoMinimo && (e.periodoMinimo ?? 0) > 0) {
    base.periodoMinimo = e.periodoMinimo;
    base.unidadePeriodoMinimo = e.unidadePeriodoMinimo;
  }
  if ((e.condicaoComplementar || '').trim()) base.condicaoComplementar = e.condicaoComplementar!.trim();
  return base;
};

export const limparGarantia = (g?: GarantiaDoItem): GarantiaDoItem | undefined => {
  if (!g) return undefined;
  if (g.definicao !== 'Definida') return { definicao: g.definicao };
  const base: GarantiaDoItem = { definicao: 'Definida' };
  if ((g.duracao ?? 0) > 0) {
    base.duracao = g.duracao;
    base.unidade = g.unidade || 'meses';
  }
  if (g.marco) {
    base.marco = g.marco;
    if (g.marco === OUTRA_CONDICAO && (g.marcoOutro || '').trim()) base.marcoOutro = g.marcoOutro!.trim();
  }
  if ((g.condicaoComplementar || '').trim()) base.condicaoComplementar = g.condicaoComplementar!.trim();
  return base;
};

// Validações das etapas e da garantia de um item. Condições "a definir" ou "não aplicável" não geram erro.
export const errosDasCondicoes = (item: CommercialItem): string[] => {
  const desc = item.descricao.trim() || 'sem descrição';
  const erros: string[] = [];
  (item.etapas || []).forEach((e) => {
    if (e.definicao !== 'Definida') return;
    const nome = nomeDaEtapa(e);
    const cfg = CONFIGURACAO_DA_ETAPA[e.tipo];
    if (e.tipo === 'Outra etapa' && !(e.nomeOutra || '').trim())
      erros.push(`Informe o nome da etapa "Outra etapa" do item "${desc}".`);
    if (cfg.marco && (e.duracao ?? 0) > 0 && !e.marco)
      erros.push(`Informe o marco inicial do prazo de ${nome.toLowerCase()} do item "${desc}".`);
    if (cfg.marco && e.marco === OUTRO_EVENTO && !(e.marcoOutro || '').trim())
      erros.push(`Descreva o "Outro evento" que inicia o prazo de ${nome.toLowerCase()} do item "${desc}".`);
    if (e.dataPrevistaInicio && e.dataPrevistaConclusao && e.dataPrevistaConclusao < e.dataPrevistaInicio)
      erros.push(`A data final de ${nome.toLowerCase()} do item "${desc}" não pode ser anterior à data inicial.`);
  });
  const g = item.garantia;
  if (g && g.definicao === 'Definida') {
    if (!((g.duracao ?? 0) > 0) || !g.marco)
      erros.push(
        `A garantia do item "${desc}" precisa de prazo e marco inicial, ou ser indicada como "A definir contratualmente".`
      );
    else if (g.marco === OUTRA_CONDICAO && !(g.marcoOutro || '').trim())
      erros.push(`Descreva a "Outra condição" que inicia a garantia do item "${desc}".`);
  }
  return erros;
};
