import React, { useState } from 'react';
import { Eye } from 'lucide-react';
import { AttachmentFile, Contract, ContractAddendum } from '../../types/estos';
import { getContractDisplayCode } from '../../utils/formatters';
import { documentosDoAditivo, TIPOS_DE_DOCUMENTO_DO_ADITIVO } from '../../utils/situacoesDoContrato';
import { Botao } from '../ui/Botao';
import { dataDoAnexo, formatoDoArquivo, IconeDoFormato, JanelaDoDocumento } from './DocumentoSimulado';

// D-113: consulta dos documentos do termo aditivo. São os mesmos registros da aba Arquivos do contrato, filtrados pelo
// vínculo com o termo (aditivoId), sem cópia. Os anexos do protótipo são simulados: só os dados ficam guardados, então a
// janela mostra os dados do documento e avisa que não há conteúdo. Consultar não grava nada.

// O primeiro anexo de cada tipo pode estar gravado sem número (ex.: "Assinado")
const versaoDoDocumento = (f: AttachmentFile) => `Versão ${f.versao.match(/versão (\d+)/i)?.[1] ?? 1}`;

const tipoDoDocumento = (f: AttachmentFile) =>
  f.tipoDocumentoDoAditivo ? TIPOS_DE_DOCUMENTO_DO_ADITIVO[f.tipoDocumentoDoAditivo] : undefined;

export const DocumentosDoAditivo: React.FC<{ contract: Contract; aditivo: ContractAddendum }> = ({ contract, aditivo }) => {
  const [aberto, setAberto] = useState<AttachmentFile | null>(null);
  const documentos = documentosDoAditivo(contract, aditivo.id);

  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <div className="px-3 py-2 bg-muted/40 text-xs font-medium text-foreground">
        Documentos do termo aditivo{' '}
        <span className="text-muted-foreground font-normal">· {documentos.length} · os mesmos da aba Arquivos do contrato</span>
      </div>
      {documentos.length === 0 ? (
        <div className="px-3 py-2.5 text-xs text-muted-foreground">Nenhum documento anexado.</div>
      ) : (
        <ul className="divide-y divide-border/60 text-xs">
          {documentos.map((f) => {
            const tipo = tipoDoDocumento(f);
            return (
              <li key={f.id} className="px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-start gap-2">
                  <IconeDoFormato nome={f.nome} />
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-mono text-foreground break-all">{f.nome}</div>
                    <div className="text-muted-foreground">
                      {[tipo?.nome, formatoDoArquivo(f.nome), versaoDoDocumento(f), tipo && `Etapa: ${tipo.etapa}`]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                    <div className="text-muted-foreground">
                      Anexado em {dataDoAnexo(f)} · Responsável: {f.usuario}
                    </div>
                  </div>
                </div>
                <Botao
                  variante="contorno"
                  tamanho="pequeno"
                  aria-label={`Visualizar documento ${f.nome}`}
                  onClick={() => setAberto(f)}
                >
                  <Eye />
                  Visualizar documento
                </Botao>
              </li>
            );
          })}
        </ul>
      )}

      {aberto && (
        <JanelaDoDocumento
          arquivo={aberto}
          subtitulo={`${getContractDisplayCode(contract)} · ${aditivo.identificacao}`}
          onClose={() => setAberto(null)}
          dados={[
            ['Documento', tipoDoDocumento(aberto)?.nome || aberto.categoria],
            ['Formato', formatoDoArquivo(aberto.nome)],
            ['Tamanho', aberto.tamanho],
            ['Versão', versaoDoDocumento(aberto)],
            ['Etapa em que foi anexado', tipoDoDocumento(aberto)?.etapa || '—'],
            ['Data do anexo', dataDoAnexo(aberto)],
            ['Responsável pelo anexo', aberto.usuario],
          ]}
        />
      )}
    </div>
  );
};
