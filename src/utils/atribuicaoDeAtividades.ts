import type {
  AvisoDeAtividade,
  Contract,
  HistoryLog,
  ObligationDepartment,
  RegistroDeAtribuicao,
  TipoDeAtribuicao,
  UserProfile,
} from '../types/estos';
import { AutorDaMovimentacao, trocarResponsavel } from './demandasJuridicas';
import { Atividade, atividadeEmAberto, atividadesDosRegistros, CategoriaDeAtividade, RegistrosDeOrigem } from './minhasAtividades';
import { DEPARTAMENTOS_DO_ESTOS, departamentosDaPendencia } from './pendenciasDoContrato';
import { SEM_RESPONSAVEL } from './responsavelIndividual';

// D-134: Gestão Centralizada de Atribuição. Regra única de quem responde por uma atividade, para todos os módulos: quem
// assume, quem atribui, quem executa, como o registro original é atualizado e o histórico de atribuições. Só o responsável
// (e, na transferência do Administrador, o departamento) muda aqui; situação, documentos e fluxo são do módulo de origem.
// Um módulo novo entra em `atividadesDosRegistros` (leitura) e em `GRAVAR` (gravação) e recebe o resto pronto.

type Pessoa = Pick<UserProfile, 'nome' | 'area' | 'gestor' | 'administrador'>;

// ---------- Permissões ----------

/** Define e altera responsáveis: o gestor do departamento da atividade ou o Administrador. */
export const gerenciaDepartamento = (p: Pessoa, departamento: ObligationDepartment): boolean =>
  Boolean(p.administrador) || (Boolean(p.gestor) && p.area === departamento);

export const elegiveis = <P extends Pick<UserProfile, 'area'>>(pessoas: P[], departamento: string): P[] =>
  pessoas.filter((p) => p.area === departamento);

/** Responsável informado no cadastro da atividade: opcional e sempre do departamento dela. */
export const erroDoResponsavelInicial = (
  responsavel: string | undefined,
  departamento: string,
  pessoas: UserProfile[]
): string | undefined =>
  responsavel && !elegiveis(pessoas, departamento).some((p) => p.nome === responsavel)
    ? `${responsavel} não é do departamento ${departamento}.`
    : undefined;

const ENCERRADA = 'Esta atividade já foi encerrada.';

/** Assumir: só atividade em aberto, sem responsável e do departamento da pessoa. Devolve o que impede. */
export function erroAoAssumir(p: Pessoa, a: Atividade): string | undefined {
  if (!atividadeEmAberto(a)) return ENCERRADA;
  if (p.area !== a.departamento) return `Só quem é do departamento ${a.departamento} pode assumir esta atividade.`;
  if (a.responsavel === p.nome) return 'Você já é o responsável por esta atividade.';
  if (a.responsavel) return `A atividade já foi assumida por ${a.responsavel}.`;
  return undefined;
}

/** Executar: o responsável, o gestor do departamento ou o Administrador. Sem responsável, alguém assume antes. */
export function erroAoExecutar(p: Pessoa, a: Atividade): string | undefined {
  if (!a.responsavel) return 'A atividade ainda não tem responsável: é preciso assumi-la antes de executar.';
  if (a.responsavel === p.nome || gerenciaDepartamento(p, a.departamento)) return undefined;
  return `Só ${a.responsavel}, o gestor do departamento ${a.departamento} ou o Administrador executam esta atividade.`;
}

/** Departamentos que o processo de origem aceita. Só o Administrador transfere de um para outro. */
export function departamentosPossiveis(a: Atividade, contrato?: Pick<Contract, 'gestao'>): ObligationDepartment[] {
  const destinos =
    a.categoria === 'encerramento'
      ? DEPARTAMENTOS_DO_ESTOS
      : a.categoria === 'obrigacoes' && contrato
      ? departamentosDaPendencia(contrato)
      : // A pendência do Comercial é uma atividade do CRM: não entra nem sai dele. A do termo aditivo é de quem gere o contrato
      a.categoria === 'pendencias' && contrato && !a.aditivoId
      ? departamentosDaPendencia(contrato).filter((d) => d !== 'Comercial')
      : [];
  return destinos.includes(a.departamento) ? destinos : [a.departamento, ...destinos];
}

export interface DestinoDaAtribuicao {
  departamento: ObligationDepartment;
  responsavel?: string; // vazio só na transferência para outro departamento, que recebe a atividade para assumir
  motivo?: string;
}

export function erroAoAtribuir(
  p: Pessoa,
  a: Atividade,
  destino: DestinoDaAtribuicao,
  pessoas: UserProfile[],
  contrato?: Pick<Contract, 'gestao'>
): string | undefined {
  if (!atividadeEmAberto(a)) return ENCERRADA;
  if (!gerenciaDepartamento(p, a.departamento)) {
    return `Só o gestor do departamento ${a.departamento} ou o Administrador define ou altera o responsável.`;
  }
  const outroDepartamento = destino.departamento !== a.departamento;
  if (outroDepartamento && !p.administrador) return 'Só o Administrador transfere a atividade para outro departamento.';
  if (outroDepartamento && !departamentosPossiveis(a, contrato).includes(destino.departamento)) {
    return `Esta atividade não pode ser transferida para ${destino.departamento}.`;
  }
  if (!outroDepartamento && !destino.responsavel) return 'Selecione o responsável.';
  if (!outroDepartamento && destino.responsavel === a.responsavel) return `${a.responsavel} já é o responsável.`;
  return erroDoResponsavelInicial(destino.responsavel, destino.departamento, pessoas);
}

// ---------- Gravação no registro original ----------

export const ACAO_DA_ATRIBUICAO: Record<TipoDeAtribuicao, string> = {
  Criação: 'Atividade criada',
  Assunção: 'Atividade assumida',
  Atribuição: 'Responsável atribuído',
  Transferência: 'Atividade transferida',
};

function tipoDaMudanca(antes: Atividade, depois: DestinoDaAtribuicao, usuario: string): Exclude<TipoDeAtribuicao, 'Criação'> {
  if (antes.responsavel || antes.departamento !== depois.departamento) return 'Transferência';
  return depois.responsavel === usuario ? 'Assunção' : 'Atribuição';
}

type Gravador = (
  r: RegistrosDeOrigem,
  a: Atividade,
  d: DestinoDaAtribuicao,
  autor: AutorDaMovimentacao,
  registro: { acao: string; detalhe: string }
) => Partial<RegistrosDeOrigem>;

/** Acrescenta o fato ao histórico do contrato e, quando preciso, muda o registro guardado nele. */
const noContrato = (
  r: RegistrosDeOrigem,
  contratoId: string | undefined,
  autor: AutorDaMovimentacao,
  evento: Pick<HistoryLog, 'acao' | 'detalhe' | 'encerramento'>,
  mudar: (c: Contract) => Partial<Contract> = () => ({})
): Contract[] =>
  r.contracts.map((c) =>
    c.id === contratoId
      ? { ...c, ...mudar(c), historico: [{ id: autor.novoId('hc'), data: autor.data, usuario: autor.usuario, ...evento }, ...c.historico] }
      : c
  );

const eventoDe = (autor: AutorDaMovimentacao, prefixo: string, registro: { acao: string; detalhe: string }) => ({
  id: autor.novoId(prefixo),
  data: autor.data,
  usuario: autor.usuario,
  ...registro,
});

/** Como cada módulo guarda o responsável. Nenhum gravador toca na situação do registro. */
const GRAVAR: Record<CategoriaDeAtividade, Gravador> = {
  obrigacoes: (r, a, d, autor, registro) => ({
    obligations: r.obligations.map((o) =>
      o.id === a.registroId ? { ...o, departamento: d.departamento, responsavel: d.responsavel ?? '' } : o
    ),
    contracts: noContrato(r, a.contratoId, autor, { acao: registro.acao, detalhe: `${a.descricao} · ${registro.detalhe}` }),
  }),
  encerramento: (r, a, d, autor, registro) => ({
    contracts: noContrato(
      r,
      a.contratoId,
      autor,
      { acao: registro.acao, detalhe: `${a.descricao} · ${registro.detalhe}`, encerramento: true },
      (c) => ({
        planejamentoEncerramento: c.planejamentoEncerramento && {
          ...c.planejamentoEncerramento,
          obrigacoes: c.planejamentoEncerramento.obrigacoes.map((o) =>
            o.id === a.registroId
              ? {
                  ...o,
                  departamento: d.departamento,
                  responsavel: d.responsavel ?? '',
                  historico: [{ ...eventoDe(autor, 'ho', registro), tipo: 'Responsável' as const }, ...o.historico],
                }
              : o
          ),
        },
      })
    ),
  }),
  pendencias: (r, a, d, autor, registro) => ({
    contracts: noContrato(r, a.contratoId, autor, { acao: registro.acao, detalhe: `${a.descricao} · ${registro.detalhe}` }, (c) =>
      a.aditivoId
        ? {
            aditivos: c.aditivos.map((ad) =>
              ad.id === a.aditivoId
                ? {
                    ...ad,
                    pendencias: ad.pendencias?.map((p) => (p.id === a.registroId ? { ...p, responsavel: d.responsavel } : p)),
                    historico: [
                      eventoDe(autor, 'ha', { acao: registro.acao, detalhe: `${a.descricao} · ${registro.detalhe}` }),
                      ...(ad.historico ?? []),
                    ],
                  }
                : ad
            ),
          }
        : { pendenciasComercial: naPendencia(c, a.registroId, d, autor, registro) }
    ),
  }),
  comerciais: (r, a, d, autor, registro) => {
    const atividade = r.atividades.find((x) => x.id === a.registroId);
    return {
      atividades: r.atividades.map((x) => (x === atividade ? { ...x, responsavel: d.responsavel ?? '' } : x)),
      // A pendência que gerou a atividade acompanha o responsável
      contracts: noContrato(
        r,
        atividade?.contratoId,
        autor,
        { acao: registro.acao, detalhe: `${a.descricao} · ${registro.detalhe}` },
        (c) => ({ pendenciasComercial: naPendencia(c, atividade?.pendenciaId, d, autor, registro) })
      ),
    };
  },
  demandas: (r, a, d, autor, registro) => {
    const demanda = r.demandas.find((x) => x.id === a.registroId);
    return {
      demandas: r.demandas.map((x) => (x === demanda ? trocarResponsavel(x, d.responsavel ?? '', d.motivo ?? '', autor) : x)),
      // D-123: a validação de minuta também aparece no histórico do contrato de Suprimentos
      ...(demanda?.validacao
        ? { contracts: noContrato(r, demanda.contratoId, autor, { acao: registro.acao, detalhe: `${demanda.codigo} · ${registro.detalhe}` }) }
        : {}),
    };
  },
  processos: () => ({}), // D-137: o responsável do processo só muda no módulo dele
};

const naPendencia = (
  c: Contract,
  pendenciaId: string | undefined,
  d: DestinoDaAtribuicao,
  autor: AutorDaMovimentacao,
  registro: { acao: string; detalhe: string }
): Contract['pendenciasComercial'] =>
  c.pendenciasComercial?.map((p) =>
    p.id === pendenciaId
      ? {
          ...p,
          departamento: d.departamento,
          responsavel: d.responsavel,
          historico: [eventoDe(autor, 'evp', registro), ...(p.historico ?? [])],
        }
      : p
  );

/** Atualiza o responsável no registro original, sem mudar a situação dele. */
export function gravarAtribuicao(
  r: RegistrosDeOrigem,
  a: Atividade,
  destino: DestinoDaAtribuicao,
  autor: AutorDaMovimentacao
): Partial<RegistrosDeOrigem> {
  const detalhe = [
    destino.departamento !== a.departamento && `Departamento: ${a.departamento} → ${destino.departamento}`,
    `Responsável: ${a.responsavel ?? SEM_RESPONSAVEL} → ${destino.responsavel ?? SEM_RESPONSAVEL}`,
    destino.motivo && `Motivo: ${destino.motivo}`,
  ]
    .filter(Boolean)
    .join(' · ');
  return GRAVAR[a.categoria](r, a, destino, autor, { acao: ACAO_DA_ATRIBUICAO[tipoDaMudanca(a, destino, autor.usuario)], detalhe });
}

// ---------- Histórico central e avisos ----------

interface ComAtribuicoes extends RegistrosDeOrigem {
  atribuicoes: RegistroDeAtribuicao[];
  avisosDeAtividade: AvisoDeAtividade[];
}

const TIPO_DO_AVISO: Record<TipoDeAtribuicao, NonNullable<AvisoDeAtividade['tipo']>> = {
  Criação: 'Atribuída',
  Atribuição: 'Atribuída',
  Assunção: 'Assumida',
  Transferência: 'Transferida',
};

/**
 * Compara os registros antes e depois de uma mudança e acrescenta ao histórico central o que aconteceu com os responsáveis,
 * em qualquer módulo. O que já está no histórico nunca é alterado. Quem recebeu a atividade ganha o aviso no sino.
 */
export function registrarAtribuicoes<E extends ComAtribuicoes>(
  antes: E,
  depois: E,
  autor: AutorDaMovimentacao,
  pessoas: UserProfile[],
  motivo?: string
): E {
  const iguais =
    antes.contracts === depois.contracts &&
    antes.obligations === depois.obligations &&
    antes.demandas === depois.demandas &&
    antes.atividades === depois.atividades;
  if (iguais) return depois;

  const anteriores = new Map(atividadesDosRegistros(antes).map((a) => [a.chave, a]));
  const mudaram = atividadesDosRegistros(depois).filter((a) => {
    const x = anteriores.get(a.chave);
    return !x || x.responsavel !== a.responsavel || x.departamento !== a.departamento;
  });
  if (mudaram.length === 0) return depois;

  const registros = mudaram.map((a): RegistroDeAtribuicao => {
    const x = anteriores.get(a.chave);
    return {
      id: autor.novoId('atr'),
      atividade: a.chave,
      tipo: x ? tipoDaMudanca(x, a, autor.usuario) : 'Criação',
      departamento: a.departamento,
      departamentoAnterior: x && x.departamento !== a.departamento ? x.departamento : undefined,
      de: x?.responsavel,
      para: a.responsavel,
      usuario: autor.usuario,
      data: autor.data,
      motivo: motivo || undefined,
    };
  });
  const avisos = mudaram.flatMap((a, i): AvisoDeAtividade[] =>
    a.responsavel && atividadeEmAberto(a) && pessoas.some((p) => p.nome === a.responsavel)
      ? [
          {
            id: autor.novoId('av'),
            atividade: a.chave,
            responsavel: a.responsavel,
            tipo: TIPO_DO_AVISO[registros[i].tipo],
            usuario: autor.usuario,
            data: autor.data,
            lido: false,
          },
        ]
      : []
  );
  // Um aviso por atividade e pessoa: o novo ocupa o lugar do anterior
  const substituido = (x: AvisoDeAtividade) => avisos.some((n) => n.atividade === x.atividade && n.responsavel === x.responsavel);
  return {
    ...depois,
    atribuicoes: [...registros, ...depois.atribuicoes],
    avisosDeAtividade: [...avisos, ...depois.avisosDeAtividade.filter((x) => !substituido(x))],
  };
}

/** Linha do histórico na tela. `anterior`: a atividade já existia quando o histórico central começou. */
export type LinhaDeAtribuicao = RegistroDeAtribuicao & { anterior?: true };

/** Histórico da atividade, do mais recente para o mais antigo, terminando sempre na criação. */
export function historicoDaAtividade(a: Atividade, registros: RegistroDeAtribuicao[]): LinhaDeAtribuicao[] {
  const daAtividade = registros.filter((r) => r.atividade === a.chave);
  const maisAntigo = daAtividade[daAtividade.length - 1];
  if (maisAntigo?.tipo === 'Criação') return daAtividade;
  return [
    ...daAtividade,
    {
      id: `criacao-${a.chave}`,
      atividade: a.chave,
      tipo: 'Criação',
      departamento: maisAntigo ? maisAntigo.departamentoAnterior ?? maisAntigo.departamento : a.departamento,
      para: maisAntigo ? maisAntigo.de : a.responsavel,
      usuario: a.criadaPor ?? '',
      data: a.criadaEm ?? '',
      anterior: true,
    },
  ];
}
