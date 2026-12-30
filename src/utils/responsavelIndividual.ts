import { DEPARTAMENTOS_DO_ESTOS } from './pendenciasDoContrato';
import { RESPONSAVEL_A_DEFINIR } from './validacaoDeMinuta';

// D-134: leitura única do responsável gravado em qualquer registro. O departamento é obrigatório e o executor individual é
// opcional: sem ele, a atividade fica disponível para o departamento assumir.

export const SEM_RESPONSAVEL = 'Não atribuído';

/** A pessoa responsável. Vazio, "A definir", o nome de um departamento ou de uma equipe não identificam um executor. */
export function responsavelIndividual(nome?: string): string | undefined {
  const n = nome?.trim();
  const deUmGrupo = !n || n === RESPONSAVEL_A_DEFINIR || /^Equipe\s/.test(n) || DEPARTAMENTOS_DO_ESTOS.some((d) => d === n);
  return deUmGrupo ? undefined : n;
}

export const rotuloDoResponsavel = (nome?: string): string => responsavelIndividual(nome) ?? SEM_RESPONSAVEL;
