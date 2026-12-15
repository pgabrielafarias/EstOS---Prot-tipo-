import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ChevronUp, MessagesSquare, Plus } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Contract, ContractTratativa } from '../../types/estos';
import { formatDateTimeBR, REFERENCE_TODAY } from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { Selo } from '../ui/Selo';

// Data e horário do registro, no mesmo formato do restante do protótipo (YYYY-MM-DD HH:mm)
const agora = (): string => {
  const d = new Date();
  return `${REFERENCE_TODAY} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const Autoria: React.FC<{ tratativa: ContractTratativa }> = ({ tratativa }) => (
  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
    <span className="font-medium text-foreground">{tratativa.usuario}</span>
    <span aria-hidden="true">·</span>
    <span className="tabular-nums">{formatDateTimeBR(tratativa.data)}</span>
    {tratativa.exemplo && (
      <Selo tom="neutro" className="ml-1 h-5 px-2" title="Registro demonstrativo do protótipo">
        Exemplo
      </Selo>
    )}
  </div>
);

// Seção Tratativas da aba Resumo: última tratativa em destaque, histórico recolhível (mais recente
// primeiro) e registro em janela. Independente das Pendências.
export const TratativasDoContrato: React.FC<{ contract: Contract; codigo: string }> = ({ contract, codigo }) => {
  const { currentUser, addContractTratativa } = useEstOS();
  const [historicoAberto, setHistoricoAberto] = useState(false);
  const [janelaAberta, setJanelaAberta] = useState(false);
  const [dataDoRegistro, setDataDoRegistro] = useState('');
  const [descricao, setDescricao] = useState('');
  const [tentouSalvar, setTentouSalvar] = useState(false);

  // Mais recente para a mais antiga (ordenação estável: no mesmo minuto vale a ordem de inclusão)
  const tratativas = [...(contract.tratativas || [])].sort((a, b) => b.data.localeCompare(a.data));
  const [ultima, ...anteriores] = tratativas;

  const abrirJanela = () => {
    setDescricao('');
    setTentouSalvar(false);
    setDataDoRegistro(agora());
    setJanelaAberta(true);
  };

  const salvar = (e: React.FormEvent) => {
    e.preventDefault();
    setTentouSalvar(true);
    if (!descricao.trim()) return;
    addContractTratativa(contract.id, descricao);
    setJanelaAberta(false);
  };

  const descricaoInvalida = tentouSalvar && !descricao.trim();

  return (
    <div className="bg-card border border-border rounded-3xl shadow-cartao p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-foreground">Tratativas</h2>
          <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-muted text-foreground tabular-nums">
            {tratativas.length}
          </span>
        </div>
        <button
          type="button"
          onClick={abrirJanela}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-primary-foreground bg-primary rounded-xl hover:bg-primary/90"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Registrar tratativa</span>
        </button>
      </div>

      {!ultima ? (
        <div className="py-6 text-center text-xs text-muted-foreground space-y-1.5">
          <MessagesSquare className="w-6 h-6 text-muted-foreground/70 mx-auto" />
          <p>Nenhuma tratativa registrada</p>
        </div>
      ) : (
        <>
          {/* Última tratativa registrada */}
          <div className="p-3.5 bg-primary/5 border border-primary/20 rounded-xl space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-primary">Última tratativa</div>
            <Autoria tratativa={ultima} />
            <p className="text-sm text-foreground leading-relaxed whitespace-pre-line break-words">
              {ultima.descricao}
            </p>
          </div>

          {/* Histórico de tratativas */}
          {anteriores.length > 0 && (
            <div className="pt-3 border-t border-border/60">
              <button
                type="button"
                onClick={() => setHistoricoAberto((v) => !v)}
                aria-expanded={historicoAberto}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                {historicoAberto ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                {historicoAberto ? 'Ocultar tratativas anteriores' : `Ver tratativas anteriores (${anteriores.length})`}
              </button>
              {historicoAberto && (
                <ol className="mt-3 space-y-3">
                  {anteriores.map((t, i) => (
                    <li key={t.id} className="relative pl-5">
                      <span
                        className="absolute left-0 top-1.5 size-2 rounded-full bg-muted-foreground/40"
                        aria-hidden="true"
                      />
                      {i < anteriores.length - 1 && (
                        <span className="absolute left-[3px] top-4 -bottom-3 w-px bg-border" aria-hidden="true" />
                      )}
                      <Autoria tratativa={t} />
                      <p className="mt-1 text-xs text-foreground leading-relaxed whitespace-pre-line break-words">
                        {t.descricao}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </>
      )}

      {/* A aba Resumo entra com animação (transform), que prenderia a janela fixa dentro dela:
          a janela é montada no body, como as demais janelas da tela do contrato ficam fora da aba. */}
      {createPortal(
        <Modal
          open={janelaAberta}
          onClose={() => setJanelaAberta(false)}
          title="Registrar tratativa"
          subtitle={codigo}
          size="md"
          footer={
            <>
              <button
                type="button"
                onClick={() => setJanelaAberta(false)}
                className="px-4 py-2 text-sm font-medium text-foreground bg-card border border-input rounded-xl"
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="nova-tratativa-form"
                className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded-xl"
              >
                Salvar tratativa
              </button>
            </>
          }
        >
          <form id="nova-tratativa-form" onSubmit={salvar} noValidate className="space-y-3.5">
            <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/40 p-3 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Usuário</dt>
                <dd className="font-medium text-foreground">{currentUser.nome}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Data e horário</dt>
                <dd className="font-medium text-foreground tabular-nums">{formatDateTimeBR(dataDoRegistro)}</dd>
              </div>
            </dl>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Descrição da tratativa *</span>
              <textarea
                rows={6}
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Descreva a interação, comunicação ou providência realizada em relação a este contrato."
                aria-invalid={descricaoInvalida}
                className={`mt-1 w-full px-3 py-1.5 text-sm bg-card border rounded-lg ${
                  descricaoInvalida ? 'border-urgente' : 'border-input'
                }`}
                autoFocus
              />
              {descricaoInvalida && (
                <span className="mt-1 block text-xs text-urgente-forte">Informe a descrição da tratativa.</span>
              )}
            </label>
          </form>
        </Modal>,
        document.body
      )}
    </div>
  );
};
