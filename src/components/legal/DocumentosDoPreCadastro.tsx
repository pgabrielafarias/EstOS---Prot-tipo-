import React, { useState } from 'react';
import { FileText, Plus, Trash2 } from 'lucide-react';
import { AttachmentFile } from '../../types/estos';
import { formatDateBR, REFERENCE_TODAY } from '../../utils/formatters';
import { CATEGORIAS_DO_PRE_CADASTRO } from '../../utils/arquivosDoContrato';
import { Botao } from '../ui/Botao';

const CAMPO = 'mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card';

interface DocumentosDoPreCadastroProps {
  vinculados: AttachmentFile[]; // já gravados no contrato, só consulta
  novos: AttachmentFile[]; // entram no contrato ao salvar o pré-cadastro
  onChange: (novos: AttachmentFile[]) => void;
  usuario: string;
  // D-120: os mesmos campos nas Demandas Jurídicas, com as categorias e os textos delas
  categorias?: string[];
  titulo?: string;
  ajuda?: string;
  exemplo?: string;
  versaoDe?: (arquivos: AttachmentFile[], nome: string, categoria: string) => string;
  somenteConsulta?: boolean;
}

// Pré-cadastro do contrato: a versão conta os documentos do mesmo tipo
const versaoPorCategoria = (arquivos: AttachmentFile[], _nome: string, categoria: string) =>
  `v${arquivos.filter((a) => a.categoria === categoria).length + 1}.0`;

// D-119: documentação do pré-cadastro do contrato de cliente. Os arquivos são os mesmos da aba Arquivos do contrato
// (anexo simulado, como nas demais telas); nenhum é obrigatório, nem a minuta do cliente.
export const DocumentosDoPreCadastro: React.FC<DocumentosDoPreCadastroProps> = ({
  vinculados,
  novos,
  onChange,
  usuario,
  categorias = CATEGORIAS_DO_PRE_CADASTRO,
  titulo = 'Documentação (opcional)',
  ajuda = 'A minuta do cliente não é obrigatória: sem ela, o Jurídico elabora a minuta. Os documentos ficam na aba Arquivos do contrato.',
  exemplo = 'Ex.: Minuta_Cliente.docx',
  versaoDe = versaoPorCategoria,
  somenteConsulta = false,
}) => {
  const [categoria, setCategoria] = useState(categorias[0]);
  const [nome, setNome] = useState('');
  const [faltaNome, setFaltaNome] = useState(false);

  const incluir = () => {
    if (!nome.trim()) {
      setFaltaNome(true);
      return;
    }
    onChange([
      {
        id: `ca-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        nome: nome.trim(),
        categoria,
        versao: versaoDe([...vinculados, ...novos], nome, categoria),
        dataUpload: REFERENCE_TODAY,
        usuario,
        tamanho: '950 KB',
        simuladoLocal: true,
      },
      ...novos,
    ]);
    setNome('');
    setFaltaNome(false);
  };

  return (
    <section className="space-y-3">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground border-b border-border pb-1.5">
        {titulo}
      </h3>
      {ajuda && !somenteConsulta && <p className="text-xs text-muted-foreground">{ajuda}</p>}
      {!somenteConsulta && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <label className="block md:col-span-4">
            <span className="text-xs font-medium text-foreground">Tipo de documento</span>
            <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className={CAMPO}>
              {categorias.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="block md:col-span-6">
            <span className="text-xs font-medium text-foreground">Nome do arquivo</span>
            <input
              type="text"
              value={nome}
              onChange={(e) => {
                setNome(e.target.value);
                setFaltaNome(false);
              }}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return;
                e.preventDefault();
                incluir();
              }}
              placeholder={exemplo}
              aria-invalid={faltaNome}
              className={CAMPO}
            />
          </label>
          <Botao variante="contorno" onClick={incluir} className="md:col-span-2">
            <Plus />
            Anexar
          </Botao>
        </div>
      )}
      {faltaNome && (
        <p className="text-xs text-urgente-forte" role="alert">
          Informe o nome do arquivo.
        </p>
      )}
      {novos.length + vinculados.length === 0 ? (
        <p className="text-xs text-muted-foreground">Nenhum documento vinculado.</p>
      ) : (
        <ul className="divide-y divide-border border border-border rounded-xl text-xs">
          {novos.map((a) => (
            <li key={a.id} className="flex items-center gap-3 px-3 py-2">
              <FileText className="size-4 shrink-0 text-primary" />
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-foreground break-words">{a.nome}</span>
                <span className="text-muted-foreground">
                  {a.categoria} · {a.versao} · será anexado ao salvar
                </span>
              </span>
              <button
                type="button"
                aria-label={`Retirar ${a.nome}`}
                onClick={() => onChange(novos.filter((n) => n.id !== a.id))}
                className="p-1 text-muted-foreground hover:text-urgente"
              >
                <Trash2 className="size-3.5" />
              </button>
            </li>
          ))}
          {vinculados.map((a) => (
            <li key={a.id} className="flex items-center gap-3 px-3 py-2">
              <FileText className="size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-foreground break-words">{a.nome}</span>
                <span className="text-muted-foreground">
                  {a.categoria} · {a.versao} · {a.usuario} · {formatDateBR(a.dataUpload)}
                  {a.observacao ? ` · ${a.observacao}` : ''}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
