import React, { useState } from 'react';
import { CheckCircle2, Pencil, Plus, Trash2, UserPlus } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Client, ConferenciaSignatarios, SignatarioIndicado } from '../../types/estos';
import { formatDateTimeBR, nowTimestamp } from '../../utils/formatters';
import {
  confirmarSignatarios,
  corrigirSignatarios,
  cpfIncompleto,
  formatarCpf,
  mesmosSignatarios,
  novoSignatarioManual,
  signatarioDoContato,
  signatariosCorrigidosPeloJuridico,
} from '../../utils/signatarios';
import { SeloDosSignatarios, TabelaDeSignatarios } from '../ui/TabelaDeSignatarios';

// Conferência, pelo Jurídico, dos signatários do cliente indicados pelo Comercial na proposta.
// O Jurídico confere, corrige diretamente se precisar e confirma. No cadastro do contrato as ações
// alteram a conferência da janela (gravada ao salvar o cadastro); na página do contrato a conferência
// aparece só para leitura. As correções não alteram a proposta nem a lista recebida do CRM.

interface ConferenciaDeSignatariosProps {
  conferencia: ConferenciaSignatarios;
  cliente?: Client;
  somenteLeitura?: boolean;
  onChange?: (conferencia: ConferenciaSignatarios) => void;
}

const campo = 'w-full px-2 py-1 text-xs bg-card border border-input rounded-md';

export const ConferenciaDeSignatarios: React.FC<ConferenciaDeSignatariosProps> = ({
  conferencia,
  cliente,
  somenteLeitura = false,
  onChange,
}) => {
  const { currentUser } = useEstOS();
  const [editando, setEditando] = useState(false);
  const [edicao, setEdicao] = useState<SignatarioIndicado[]>([]);
  const [erro, setErro] = useState('');
  const [verRecebidos, setVerRecebidos] = useState(false);

  const confirmado = conferencia.situacao === 'Confirmado';
  const corrigidos = signatariosCorrigidosPeloJuridico(conferencia);

  const confirmar = () => {
    if (!onChange || conferencia.signatarios.length === 0) return;
    onChange(confirmarSignatarios(conferencia, currentUser.nome, nowTimestamp()));
  };

  const abrirEdicao = () => {
    setEdicao(conferencia.signatarios.map((s) => ({ ...s })));
    setErro('');
    setEditando(true);
  };

  const salvarEdicao = () => {
    const lista = edicao.map((s) => ({ ...s, nome: s.nome.trim(), email: s.email.trim(), cargo: s.cargo.trim() }));
    if (lista.length === 0) {
      setErro('Mantenha ao menos um signatário.');
      return;
    }
    if (lista.some((s) => !s.nome)) {
      setErro('Informe o nome de todos os signatários.');
      return;
    }
    if (lista.some((s) => cpfIncompleto(s.cpf))) {
      setErro('CPF incompleto: informe os 11 dígitos ou deixe em branco.');
      return;
    }
    // Sem alteração: nada a registrar, a situação da conferência continua a mesma
    if (!mesmosSignatarios(conferencia.signatarios, lista)) {
      onChange?.(corrigirSignatarios(conferencia, lista, currentUser.nome, nowTimestamp()));
    }
    setEditando(false);
    setErro('');
  };

  const alterar = (i: number, patch: Partial<SignatarioIndicado>) =>
    setEdicao((prev) => prev.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));

  const naEdicao = new Set(edicao.map((s) => s.contatoId));
  const contatosParaIncluir = (cliente?.contatos || []).filter((c) => !naEdicao.has(c.id));

  return (
    <div
      className="p-3 bg-muted/50 border border-border rounded-lg space-y-3"
      // Enter nos campos da conferência não envia o formulário do cadastro
      onKeyDown={(e) => {
        if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') e.preventDefault();
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-semibold text-foreground">Signatários do contratante (indicados pelo Comercial)</div>
          <div className="text-xs text-muted-foreground mt-0.5">
            Recebidos de {conferencia.recebidosDe} em {formatDateTimeBR(conferencia.recebidosEm)}
            {corrigidos ? ' · dados corrigidos pelo Jurídico' : ''}
          </div>
        </div>
        <SeloDosSignatarios situacao={conferencia.situacao} />
      </div>

      {confirmado && conferencia.confirmadoPor && (
        <div className="flex items-center gap-1.5 text-xs text-bom-forte">
          <CheckCircle2 className="w-4 h-4" />
          <span>
            Confirmado por {conferencia.confirmadoPor} em {formatDateTimeBR(conferencia.confirmadoEm || '')}
          </span>
        </div>
      )}

      {editando ? (
        <div className="space-y-2">
          {edicao.map((s, i) => (
            <div key={s.contatoId} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
              <input className={`md:col-span-2 ${campo}`} value={s.nome} onChange={(e) => alterar(i, { nome: e.target.value })} placeholder="Nome *" aria-label="Nome" />
              <input className={`md:col-span-2 ${campo} font-mono`} value={s.cpf || ''} onChange={(e) => alterar(i, { cpf: formatarCpf(e.target.value) || undefined })} placeholder="CPF" aria-label="CPF" />
              <input className={`md:col-span-3 ${campo}`} value={s.email} onChange={(e) => alterar(i, { email: e.target.value })} placeholder="E-mail" aria-label="E-mail" />
              <input className={`md:col-span-2 ${campo}`} value={s.telefone} onChange={(e) => alterar(i, { telefone: e.target.value })} placeholder="Telefone" aria-label="Telefone" />
              <input className={`md:col-span-2 ${campo}`} value={s.cargo} onChange={(e) => alterar(i, { cargo: e.target.value })} placeholder="Cargo / função" aria-label="Cargo" />
              <button
                type="button"
                onClick={() => setEdicao((prev) => prev.filter((_, idx) => idx !== i))}
                className="md:col-span-1 justify-self-end text-muted-foreground/70 hover:text-urgente p-1"
                title={`Retirar ${s.nome || 'signatário'}`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {contatosParaIncluir.length > 0 && (
              <div className="flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5 text-muted-foreground" />
                <select
                  value=""
                  onChange={(e) => {
                    const contato = cliente?.contatos.find((c) => c.id === e.target.value);
                    if (contato) setEdicao((prev) => [...prev, signatarioDoContato(contato)]);
                  }}
                  className="h-7 px-1.5 text-xs bg-card border border-input rounded-md"
                  aria-label="Incluir contato do cliente"
                >
                  <option value="">Incluir contato do cliente…</option>
                  {contatosParaIncluir.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <button
              type="button"
              onClick={() => setEdicao((prev) => [...prev, novoSignatarioManual()])}
              className="inline-flex items-center gap-1 h-7 px-2 font-medium bg-card border border-border rounded-md hover:bg-muted"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Adicionar signatário</span>
            </button>
          </div>
          {erro && <div className="text-xs text-urgente-forte">{erro}</div>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setEditando(false);
                setErro('');
              }}
              className="h-8 px-3 text-xs font-medium bg-card border border-border rounded-lg hover:bg-muted"
            >
              Cancelar
            </button>
            <button type="button" onClick={salvarEdicao} className="h-8 px-3 text-xs font-semibold text-primary-foreground bg-primary rounded-lg hover:brightness-110">
              Salvar signatários
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            As alterações valem só para este contrato: a proposta comercial e os dados recebidos do CRM ficam preservados.
            {confirmado ? ' Alterar a lista confirmada exige nova confirmação.' : ''}
          </p>
        </div>
      ) : conferencia.signatarios.length > 0 ? (
        <TabelaDeSignatarios signatarios={conferencia.signatarios} />
      ) : (
        <p className="text-xs text-muted-foreground">Nenhum signatário na lista.</p>
      )}

      {corrigidos && !editando && (
        <div className="text-xs">
          <button type="button" onClick={() => setVerRecebidos((v) => !v)} className="font-medium text-primary hover:underline">
            {verRecebidos ? 'Ocultar' : 'Ver'} dados originais recebidos do CRM
          </button>
          {verRecebidos && (
            <div className="mt-2">
              <TabelaDeSignatarios signatarios={conferencia.recebidos} />
            </div>
          )}
        </div>
      )}

      {!somenteLeitura && !editando && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button type="button" onClick={abrirEdicao} className="inline-flex items-center gap-1 h-8 px-3 text-xs font-medium bg-card border border-border rounded-lg hover:bg-muted">
            <Pencil className="w-3.5 h-3.5" />
            <span>Editar signatários</span>
          </button>
          {!confirmado && (
            <button
              type="button"
              onClick={confirmar}
              disabled={conferencia.signatarios.length === 0}
              title={conferencia.signatarios.length === 0 ? 'Inclua ao menos um signatário.' : undefined}
              className="inline-flex items-center gap-1 h-8 px-3 text-xs font-semibold text-primary-foreground bg-primary rounded-lg hover:brightness-110 disabled:opacity-55 disabled:pointer-events-none"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Confirmar signatários</span>
            </button>
          )}
        </div>
      )}

      {conferencia.historico.length > 0 && (
        <details className="text-xs">
          <summary className="cursor-pointer font-medium text-muted-foreground hover:text-foreground">
            Histórico da conferência ({conferencia.historico.length})
          </summary>
          <ul className="mt-2 space-y-1.5">
            {conferencia.historico.map((h) => (
              <li key={h.id} className="text-muted-foreground">
                <span className="tabular-nums">{formatDateTimeBR(h.data)}</span> · {h.usuario} ·{' '}
                <span className="font-medium text-foreground">{h.acao}</span>
                {h.detalhe ? ` — ${h.detalhe}` : ''}
              </li>
            ))}
          </ul>
        </details>
      )}

      {!somenteLeitura && (
        <p className="text-xs text-muted-foreground">
          A confirmação é exigida antes da etapa de assinatura. As ações da conferência são gravadas ao salvar o cadastro.
        </p>
      )}
    </div>
  );
};
