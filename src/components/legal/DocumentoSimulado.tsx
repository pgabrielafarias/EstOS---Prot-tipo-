import React, { useState } from 'react';
import { Download, Eye, File, FileImage, FileSpreadsheet, FileText, Info, Paperclip } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { AttachmentFile } from '../../types/estos';
import { formatDateBR, formatDateTimeBR } from '../../utils/formatters';
import { Botao } from '../ui/Botao';
import { Modal } from '../ui/Modal';

// Consulta de um anexo, igual no termo aditivo (D-113) e na validação de minuta (D-123). Os anexos do protótipo são
// simulados: só os dados ficam guardados, então a janela mostra os dados do documento e avisa que não há conteúdo.

export const formatoDoArquivo = (nome: string) => nome.match(/\.([a-z0-9]{1,5})$/i)?.[1].toUpperCase() || 'Sem extensão';

export const IconeDoFormato: React.FC<{ nome: string }> = ({ nome }) => {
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

// D-115: com o horário, quando gravado
export const dataDoAnexo = (f: AttachmentFile) =>
  f.horaUpload ? formatDateTimeBR(`${f.dataUpload} ${f.horaUpload}`) : formatDateBR(f.dataUpload);

const Dado: React.FC<{ rotulo: string; children: React.ReactNode }> = ({ rotulo, children }) => (
  <div className="min-w-0">
    <dt className="text-muted-foreground">{rotulo}</dt>
    <dd className="font-medium text-foreground break-words">{children}</dd>
  </div>
);

export const JanelaDoDocumento: React.FC<{
  arquivo: Pick<AttachmentFile, 'nome' | 'observacao'>;
  subtitulo: string;
  dados: Array<[string, React.ReactNode]>;
  onClose: () => void;
}> = ({ arquivo, subtitulo, dados, onClose }) => (
  <Modal
    open
    onClose={onClose}
    title={arquivo.nome}
    subtitle={subtitulo}
    size="lg"
    footer={
      <Botao variante="contorno" onClick={onClose}>
        Fechar
      </Botao>
    }
  >
    <div className="space-y-4 text-xs">
      <div className="flex items-start gap-2 p-3 bg-muted/40 border border-border rounded-xl text-muted-foreground">
        <Info className="size-4 shrink-0" aria-hidden="true" />
        <p>
          Anexo simulado: o EstOS guarda os dados do documento, não o arquivo. Por isso não há conteúdo para exibir,
          abrir em outra aba ou baixar.
        </p>
      </div>
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {dados.map(([rotulo, valor]) => (
          <Dado key={rotulo} rotulo={rotulo}>
            {valor}
          </Dado>
        ))}
        {arquivo.observacao && (
          <div className="sm:col-span-2">
            <Dado rotulo="Observação">{arquivo.observacao}</Dado>
          </div>
        )}
      </dl>
    </div>
  </Modal>
);

const ConsultaDoDocumento: React.FC<{ arquivo: AttachmentFile; subtitulo: string; onClose: () => void }> = ({
  arquivo,
  subtitulo,
  onClose,
}) => (
  <JanelaDoDocumento
    arquivo={arquivo}
    subtitulo={subtitulo}
    onClose={onClose}
    dados={[
      ['Documento', arquivo.categoria],
      ['Formato', formatoDoArquivo(arquivo.nome)],
      ['Versão', arquivo.versao],
      ['Data do anexo', dataDoAnexo(arquivo)],
      ['Responsável pelo anexo', arquivo.usuario],
    ]}
  />
);

/** D-135: documentos citados numa célula ou num histórico; o nome abre a consulta. */
export const LinksDosDocumentos: React.FC<{ arquivos?: AttachmentFile[]; subtitulo: string }> = ({ arquivos = [], subtitulo }) => {
  const [aberto, setAberto] = useState<AttachmentFile | null>(null);
  if (arquivos.length === 0) return null;
  return (
    <>
      <ul aria-label="Documentos da resposta" className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs">
        {arquivos.map((f) => (
          <li key={f.id} className="min-w-0">
            <button
              type="button"
              onClick={() => setAberto(f)}
              aria-label={`Visualizar ${f.nome}`}
              className="inline-flex items-start gap-1 text-left font-medium break-all text-primary hover:underline"
            >
              <Paperclip className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
              {f.nome}
              {f.versao !== 'v1.0' && ` (${f.versao})`}
            </button>
          </li>
        ))}
      </ul>
      {aberto && <ConsultaDoDocumento arquivo={aberto} subtitulo={subtitulo} onClose={() => setAberto(null)} />}
    </>
  );
};

/** D-123: visualizar e baixar um documento da validação (simulado, como os demais anexos). */
export const AcoesDoDocumento: React.FC<{ arquivo: AttachmentFile; subtitulo: string }> = ({ arquivo, subtitulo }) => {
  const { notify } = useEstOS();
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Botao variante="contorno" tamanho="pequeno" aria-label={`Visualizar ${arquivo.nome}`} onClick={() => setAberto(true)}>
          <Eye />
          Visualizar
        </Botao>
        <Botao
          variante="contorno"
          tamanho="pequeno"
          aria-label={`Baixar ${arquivo.nome}`}
          onClick={() =>
            notify({
              type: 'info',
              title: 'Download simulado',
              description: `${arquivo.nome}: o EstOS guarda só os dados do anexo, sem o arquivo.`,
            })
          }
        >
          <Download />
          Baixar
        </Botao>
      </div>
      {aberto && <ConsultaDoDocumento arquivo={arquivo} subtitulo={subtitulo} onClose={() => setAberto(false)} />}
    </>
  );
};

export const LinhaDoDocumento: React.FC<{ arquivo: AttachmentFile; subtitulo: string }> = ({ arquivo, subtitulo }) => (
  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs">
    <div className="flex min-w-0 flex-1 basis-52 items-start gap-2">
      <IconeDoFormato nome={arquivo.nome} />
      <div className="min-w-0">
        <div className="font-medium break-all text-foreground">{arquivo.nome}</div>
        <div className="text-muted-foreground">
          {arquivo.categoria} · {arquivo.versao} · {arquivo.usuario} · {dataDoAnexo(arquivo)}
        </div>
      </div>
    </div>
    <AcoesDoDocumento arquivo={arquivo} subtitulo={subtitulo} />
  </div>
);
