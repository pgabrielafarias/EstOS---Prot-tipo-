import React, { useState } from 'react';
import { Eye, File, FileImage, FileSpreadsheet, FileText, Info } from 'lucide-react';
import { AttachmentFile, Contract, ContractAddendum } from '../../types/estos';
import { formatDateBR, formatDateTimeBR, getContractDisplayCode } from '../../utils/formatters';
import { documentosDoAditivo, TIPOS_DE_DOCUMENTO_DO_ADITIVO } from '../../utils/situacoesDoContrato';
import { Botao } from '../ui/Botao';
import { Modal } from '../ui/Modal';

// D-113: consulta dos documentos do termo aditivo. São os mesmos registros da aba Arquivos do contrato, filtrados pelo
// vínculo com o termo (aditivoId), sem cópia. Os anexos do protótipo são simulados: só os dados ficam guardados, então a
// janela mostra os dados do documento e avisa que não há conteúdo. Consultar não grava nada.

const formatoDoArquivo = (nome: string) => nome.match(/\.([a-z0-9]{1,5})$/i)?.[1].toUpperCase() || 'Sem extensão';

const IconeDoFormato: React.FC<{ nome: string }> = ({ nome }) => {
  const formato = formatoDoArquivo(nome);
  const Icone = ['XLS', 'XLSX', 'CSV'].includes(formato)
    ? FileSpreadsheet
    : ['PNG', 'JPG', 'JPEG', 'WEBP'].includes(formato)
    ? FileImage
    : ['PDF', 'DOC', 'DOCX', 'ODT', 'TXT'].includes(formato)
    ? FileText
    : File;
  return <Icone className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />;
};

// O primeiro anexo de cada tipo pode estar gravado sem número (ex.: "Assinado")
const versaoDoDocumento = (f: AttachmentFile) => `Versão ${f.versao.match(/versão (\d+)/i)?.[1] ?? 1}`;

// D-115: com o horário, quando gravado
const dataDoAnexo = (f: AttachmentFile) =>
  f.horaUpload ? formatDateTimeBR(`${f.dataUpload} ${f.horaUpload}`) : formatDateBR(f.dataUpload);

const tipoDoDocumento = (f: AttachmentFile) =>
  f.tipoDocumentoDoAditivo ? TIPOS_DE_DOCUMENTO_DO_ADITIVO[f.tipoDocumentoDoAditivo] : undefined;

const Dado: React.FC<{ rotulo: string; children: React.ReactNode }> = ({ rotulo, children }) => (
  <div className="min-w-0">
    <dt className="text-muted-foreground">{rotulo}</dt>
    <dd className="font-medium text-foreground break-words">{children}</dd>
  </div>
);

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

      <Modal
        open={Boolean(aberto)}
        onClose={() => setAberto(null)}
        title={aberto?.nome || ''}
        subtitle={`${getContractDisplayCode(contract)} · ${aditivo.identificacao}`}
        size="lg"
        footer={
          <Botao variante="contorno" onClick={() => setAberto(null)}>
            Fechar
          </Botao>
        }
      >
        {aberto && (
          <div className="space-y-4 text-xs">
            <div className="flex items-start gap-2 p-3 bg-muted/40 border border-border rounded-xl text-muted-foreground">
              <Info className="size-4 shrink-0" aria-hidden="true" />
              <p>
                Anexo simulado: o EstOS guarda os dados do documento, não o arquivo. Por isso não há conteúdo para exibir,
                abrir em outra aba ou baixar.
              </p>
            </div>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Dado rotulo="Documento">{tipoDoDocumento(aberto)?.nome || aberto.categoria}</Dado>
              <Dado rotulo="Formato">{formatoDoArquivo(aberto.nome)}</Dado>
              <Dado rotulo="Versão">{versaoDoDocumento(aberto)}</Dado>
              <Dado rotulo="Etapa em que foi anexado">{tipoDoDocumento(aberto)?.etapa || '—'}</Dado>
              <Dado rotulo="Data do anexo">{dataDoAnexo(aberto)}</Dado>
              <Dado rotulo="Responsável pelo anexo">{aberto.usuario}</Dado>
              {aberto.observacao && (
                <div className="sm:col-span-2">
                  <Dado rotulo="Observação">{aberto.observacao}</Dado>
                </div>
              )}
            </dl>
          </div>
        )}
      </Modal>
    </div>
  );
};
