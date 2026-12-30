import React, { useState } from 'react';
import { MessageCircleQuestion, Send } from 'lucide-react';
import type { AnexoSelecionado, AttachmentFile, CampoDoTemplate, Solicitacao } from '../../types/estos';
import type { SolicitacaoAcompanhada } from '../../utils/controleDasSolicitacoes';
import { formatDateBR } from '../../utils/formatters';
import { mensagensDaSolicitacao, arquivosDoEvento } from '../../utils/solicitacoes';
import { AnexosDoRegistro } from '../legal/AnexosDoRegistro';
import { LinhaDoTempo } from '../legal/BlocosDaDemanda';
import { LinhaDoDocumento, LinksDosDocumentos } from '../legal/DocumentoSimulado';
import { Botao } from '../ui/Botao';
import { classeDaArea } from '../ui/Campo';

// D-138: o que a solicitação mostra, igual para quem pediu (Solicitações) e para quem atende (tela do departamento).

const Resposta: React.FC<{ campo: CampoDoTemplate; solicitacao: Solicitacao }> = ({ campo: c, solicitacao: s }) => {
  const valor = s.respostas[c.id];
  if (!valor) return <span className="text-muted-foreground">Não respondida</span>;
  if (c.tipo === 'Anexos')
    return <LinksDosDocumentos arquivos={s.arquivos.filter((a) => valor.includes(a.id))} subtitulo={`${s.codigo} · ${c.pergunta}`} />;
  if (Array.isArray(valor)) return <>{valor.join(', ')}</>;
  if (c.tipo === 'Data') return <>{formatDateBR(valor)}</>;
  if (c.tipo === 'Número') return <>{Number(valor).toLocaleString('pt-BR', { maximumFractionDigits: 6 })}</>;
  return <span className="whitespace-pre-line">{valor}</span>;
};

const EM_LINHA_INTEIRA: Array<CampoDoTemplate['tipo']> = ['Texto longo', 'Informação complementar', 'Anexos'];

/** As perguntas e as respostas como estavam no envio, mesmo que o template tenha mudado depois. */
export const RespostasDaSolicitacao: React.FC<{ solicitacao: Solicitacao }> = ({ solicitacao: s }) => {
  const lista = (campos: CampoDoTemplate[]) =>
    campos.map((c) => (
      <div key={c.id} className={`min-w-0 ${EM_LINHA_INTEIRA.includes(c.tipo) ? 'sm:col-span-2' : ''}`}>
        <dt className="text-muted-foreground">{c.pergunta}</dt>
        <dd className="mt-0.5 leading-relaxed font-medium break-words text-foreground">
          <Resposta campo={c} solicitacao={s} />
        </dd>
      </div>
    ));
  const complementares = s.formulario.campos.filter((c) => c.tipo === 'Informação complementar');
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-1 gap-x-4 gap-y-3.5 text-xs sm:grid-cols-2">
        {lista(s.formulario.campos.filter((c) => c.tipo !== 'Informação complementar'))}
      </dl>
      {(s.informacoes || complementares.length > 0) && (
        <div className="space-y-2 border-t border-border/60 pt-4">
          <h3 className="text-xs font-semibold text-foreground">Informações complementares</h3>
          {complementares.length > 0 && <dl className="grid grid-cols-1 gap-y-3 text-xs sm:grid-cols-2">{lista(complementares)}</dl>}
          {s.informacoes && <p className="text-xs leading-relaxed break-words whitespace-pre-line text-foreground">{s.informacoes}</p>}
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        Formulário "{s.formulario.nome}", versão {s.templateVersao}.
      </p>
    </div>
  );
};

export const ListaDeDocumentos: React.FC<{ titulo: string; arquivos: AttachmentFile[]; subtitulo: string }> = ({ titulo, arquivos, subtitulo }) => (
  <div className="space-y-2">
    <h3 className="text-xs font-semibold text-foreground">
      {titulo} ({arquivos.length})
    </h3>
    {arquivos.length === 0 ? (
      <p className="text-xs text-muted-foreground">Nenhum documento.</p>
    ) : (
      <div className="divide-y divide-border rounded-xl border border-border">
        {arquivos.map((a) => (
          <LinhaDoDocumento key={a.id} arquivo={a} subtitulo={subtitulo} />
        ))}
      </div>
    )}
  </div>
);

interface AcaoDaConversa {
  rotulo: string;
  icone?: 'enviar' | 'perguntar';
  /** Devolve se a mensagem foi gravada. */
  enviar: (texto: string, anexos: AnexoSelecionado[]) => boolean;
}

/** Mensagem com documentos. Cada ação é um botão; a última é a principal. */
export const EscreverNaConversa: React.FC<{
  rotulo: string;
  ajuda: string;
  acoes: AcaoDaConversa[];
  /** O solicitante pode enviar só o documento; o departamento sempre escreve. */
  textoObrigatorio?: boolean;
}> = ({ rotulo, ajuda, acoes, textoObrigatorio = false }) => {
  const [texto, setTexto] = useState('');
  const [anexos, setAnexos] = useState<AnexoSelecionado[]>([]);
  const [erro, setErro] = useState('');

  const enviar = (acao: AcaoDaConversa) => {
    if (!texto.trim() && (textoObrigatorio || anexos.length === 0)) {
      setErro(textoObrigatorio ? 'Escreva a mensagem.' : 'Escreva a mensagem ou anexe um documento.');
      return;
    }
    if (!acao.enviar(texto, anexos)) return;
    setTexto('');
    setAnexos([]);
    setErro('');
  };

  return (
    <div role="group" aria-label={rotulo} className="space-y-3 rounded-2xl border border-border bg-muted/40 p-3.5">
      <label className="block">
        <span className="text-xs font-medium text-foreground">{rotulo}</span>
        <textarea
          rows={3}
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setErro('');
          }}
          aria-invalid={Boolean(erro)}
          className={classeDaArea(erro)}
        />
        {erro && (
          <span className="mt-1 block text-xs text-urgente-forte" role="alert">
            {erro}
          </span>
        )}
      </label>
      <AnexosDoRegistro
        anexos={anexos}
        onChange={(novos) => {
          setAnexos(novos);
          setErro('');
        }}
        subtitulo={rotulo}
        titulo="Documentos (opcional)"
        descricao="Seguem junto com a mensagem."
        registro={{ rotulo: 'Documentos da mensagem', situacao: 'será enviado com a mensagem', detalhe: 'Será enviado com a mensagem' }}
      />
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3">
        <span className="min-w-0 flex-1 basis-52 text-xs text-muted-foreground">{ajuda}</span>
        <div className="flex flex-wrap gap-2">
          {acoes.map((a, i) => (
            <Botao key={a.rotulo} tamanho="pequeno" variante={i === acoes.length - 1 ? 'principal' : 'contorno'} onClick={() => enviar(a)}>
              {a.icone === 'perguntar' ? <MessageCircleQuestion /> : <Send />}
              {a.rotulo}
            </Botao>
          ))}
        </div>
      </div>
    </div>
  );
};

/** Pedidos de informação e respostas dos dois lados, a mais recente primeiro. */
export const MensagensDaSolicitacao: React.FC<{ solicitacao: SolicitacaoAcompanhada }> = ({ solicitacao: s }) => (
  <LinhaDoTempo
    titulo="Mensagens"
    eventos={mensagensDaSolicitacao(s).map((e) => ({ ...e, arquivos: arquivosDoEvento(s.arquivos, e) }))}
    vazio="Nenhuma mensagem trocada."
  />
);
