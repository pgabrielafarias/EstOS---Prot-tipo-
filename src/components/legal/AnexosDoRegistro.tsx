import React, { useRef, useState } from 'react';
import { Eye, Paperclip, Plus, Trash2 } from 'lucide-react';
import { AnexoSelecionado } from '../../types/estos';
import { Botao } from '../ui/Botao';
import { formatoDoArquivo, IconeDoFormato, JanelaDoDocumento } from './DocumentoSimulado';

const tamanhoDoArquivo = (bytes: number) => {
  const kb = Math.max(1, Math.round(bytes / 1024));
  return kb < 1024 ? `${kb} KB` : `${(kb / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`;
};

// D-126: documentos escolhidos no computador antes de registrar o termo aditivo. Anexo simulado, como os demais (D-113):
// só nome, formato e tamanho são lidos; o conteúdo do arquivo não é aberto nem guardado.
export const AnexosDoRegistro: React.FC<{
  anexos: AnexoSelecionado[];
  onChange: (anexos: AnexoSelecionado[]) => void;
  subtitulo: string;
  /** Textos do bloco. Sem valor, os do registro do termo aditivo (D-126); o apostilamento (D-130) usa os dele. */
  titulo?: string;
  descricao?: string;
  registro?: { rotulo: string; situacao: string; detalhe: string };
  /** Texto do botão que inclui arquivos. Sem valor, "Selecionar arquivos". */
  adicionar?: string;
  /** Marca o título com o asterisco dos campos obrigatórios. */
  obrigatorio?: boolean;
  erro?: boolean;
}> = ({
  anexos,
  onChange,
  subtitulo,
  titulo = 'Documentos anexos (opcional)',
  descricao = 'Propostas, minutas e outros arquivos do termo aditivo. Não substituem o documento da negociação nem o termo aditivo.',
  registro = {
    rotulo: 'Arquivos do termo aditivo',
    situacao: 'será anexado ao registrar',
    detalhe: 'Será anexado ao registrar o termo aditivo',
  },
  adicionar,
  obrigatorio = false,
  erro = false,
}) => {
  const seletor = useRef<HTMLInputElement>(null);
  const [aberto, setAberto] = useState<AnexoSelecionado | null>(null);
  const [repetidos, setRepetidos] = useState<string[]>([]);

  const incluir = (e: React.ChangeEvent<HTMLInputElement>) => {
    const jaNaLista = new Set(anexos.map((a) => a.nome.toLowerCase()));
    const escolhidos = Array.from(e.target.files ?? []);
    const novos = escolhidos.filter((f) => !jaNaLista.has(f.name.toLowerCase()));
    setRepetidos(escolhidos.filter((f) => !novos.includes(f)).map((f) => f.name));
    onChange([...anexos, ...novos.map((f) => ({ nome: f.name, tamanho: tamanhoDoArquivo(f.size) }))]);
    e.target.value = ''; // permite escolher de novo um arquivo retirado
  };

  return (
    <section aria-label={titulo} className="space-y-2">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0 flex-1 basis-60">
          <h4 className="text-xs font-medium text-foreground">
            {titulo}
            {obrigatorio && <span className="text-urgente"> *</span>}
          </h4>
          <p className={`text-xs ${erro ? 'text-urgente-forte' : 'text-muted-foreground'}`}>{descricao}</p>
        </div>
        <input ref={seletor} type="file" multiple hidden onChange={incluir} aria-label={registro.rotulo} />
        <Botao variante="contorno" tamanho="pequeno" onClick={() => seletor.current?.click()}>
          {adicionar ? <Plus /> : <Paperclip />}
          {adicionar ?? 'Selecionar arquivos'}
        </Botao>
      </div>
      {repetidos.length > 0 && (
        <p className="text-xs text-atencao-forte" role="alert">
          Já está na lista: {repetidos.join(', ')}.
        </p>
      )}
      {anexos.length > 0 && (
        <ul className="divide-y divide-border/60 rounded-xl border border-border bg-card text-xs">
          {anexos.map((a) => (
            <li key={a.nome} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
              <div className="flex min-w-0 flex-1 basis-52 items-start gap-2">
                <IconeDoFormato nome={a.nome} />
                <div className="min-w-0">
                  <div className="font-medium break-all text-foreground">{a.nome}</div>
                  <div className="text-muted-foreground">
                    {formatoDoArquivo(a.nome)} · {a.tamanho} · {registro.situacao}
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <Botao variante="contorno" tamanho="pequeno" aria-label={`Visualizar ${a.nome}`} onClick={() => setAberto(a)}>
                  <Eye />
                  Visualizar
                </Botao>
                <Botao
                  variante="contorno"
                  tamanho="pequeno"
                  aria-label={`Remover ${a.nome}`}
                  onClick={() => {
                    setRepetidos([]);
                    onChange(anexos.filter((x) => x !== a));
                  }}
                >
                  <Trash2 />
                  Remover
                </Botao>
              </div>
            </li>
          ))}
        </ul>
      )}
      {aberto && (
        <JanelaDoDocumento
          arquivo={aberto}
          subtitulo={subtitulo}
          onClose={() => setAberto(null)}
          dados={[
            ['Formato', formatoDoArquivo(aberto.nome)],
            ['Tamanho', aberto.tamanho],
            ['Situação', registro.detalhe],
          ]}
        />
      )}
    </section>
  );
};

/** D-135: documentos da resposta de uma pendência, iguais na atividade do CRM e na pendência do contrato. */
export const AnexosDaResposta: React.FC<{
  anexos: AnexoSelecionado[];
  onChange: (anexos: AnexoSelecionado[]) => void;
  subtitulo: string;
}> = (props) => (
  <AnexosDoRegistro
    {...props}
    titulo="Anexar documentos (opcional)"
    descricao="Um ou mais arquivos que completam ou comprovam a resposta."
    adicionar="Adicionar documento"
    registro={{
      rotulo: 'Documentos da resposta',
      situacao: 'será anexado ao concluir',
      detalhe: 'Será anexado ao registrar a resposta',
    }}
  />
);
