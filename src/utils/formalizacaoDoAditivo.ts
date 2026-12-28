import type { AttachmentFile, Contract, ContractAddendum } from '../types/estos';
import { hasValidDate } from './formatters';
import { documentosDoAditivo } from './situacoesDoContrato';

// D-115: regras da etapa final do termo aditivo (Pendente de assinatura → Assinado).

/** Documento assinado mais recente do termo: é a versão formalizada pela confirmação. */
export const documentoAssinadoDoAditivo = (c: Pick<Contract, 'arquivos'>, aditivoId: string): AttachmentFile | undefined =>
  documentosDoAditivo(c, aditivoId, 'Assinado')[0];

/** Motivo que impede confirmar a assinatura (vazio quando o documento assinado existe, é deste termo e está completo). */
export function problemaNoDocumentoAssinado(
  c: Pick<Contract, 'id' | 'arquivos'>,
  a: Pick<ContractAddendum, 'id' | 'contratoOrigemId'>
): string {
  const documento = documentoAssinadoDoAditivo(c, a.id);
  if (!documento) return 'Anexe o documento assinado do termo aditivo antes de confirmar a assinatura.';
  if (a.contratoOrigemId && a.contratoOrigemId !== c.id) return 'O termo aditivo não pertence a este contrato.';
  const completo = documento.nome.trim() && documento.versao && documento.usuario && hasValidDate(documento.dataUpload);
  if (!completo || c.arquivos.filter((f) => f.id === documento.id).length !== 1)
    return 'O registro do documento assinado está incompleto. Anexe o documento novamente.';
  return '';
}

/** Meses completos entre duas datas (negativo quando a segunda é anterior). O fim do mês conta como mês completo. */
function mesesEntre(de: string, ate: string): number {
  if (ate < de) return -mesesEntre(ate, de);
  const [anoDe, mesDe, diaDe] = de.split('-').map(Number);
  const [anoAte, mesAte, diaAte] = ate.split('-').map(Number);
  const ultimoDia = new Date(anoAte, mesAte, 0).getDate();
  return (anoAte - anoDe) * 12 + (mesAte - mesDe) - (diaAte < diaDe && diaAte !== ultimoDia ? 1 : 0);
}

/** Prazo em meses com o novo término. Sem prazo ou término cadastrado, o prazo não muda. */
export const prazoComNovoTermino = (c: Pick<Contract, 'prazoMeses' | 'dataTermino'>, novoTermino: string): number =>
  c.prazoMeses > 0 && hasValidDate(c.dataTermino) && hasValidDate(novoTermino)
    ? Math.max(c.prazoMeses + mesesEntre(c.dataTermino, novoTermino), 0)
    : c.prazoMeses;

/**
 * Valor mensal depois de um novo valor total, pela regra do cadastro do contrato (total ÷ prazo em meses). Contrato
 * sem valor mensal ou sem prazo fica como está; prorrogar sem novo valor não chama esta regra.
 */
export const valorMensalComNovoValor = (
  c: Pick<Contract, 'valorMensalEstimado'>,
  valorTotal: number,
  prazoMeses: number
): number | undefined =>
  c.valorMensalEstimado && prazoMeses > 0 ? valorTotal / prazoMeses : c.valorMensalEstimado;
