import React from 'react';

// Campo de formulário: rótulo, orientação, o controle e o erro embaixo. Usado nas Demandas Jurídicas e em Solicitações.

export const classeDoCampo = (erro?: string) =>
  `mt-1 w-full px-3 h-10 py-2 text-sm border rounded-xl bg-card ${erro ? 'border-urgente' : 'border-input'}`;

/** Texto de várias linhas: a mesma aparência, sem a altura fixa. */
export const classeDaArea = (erro?: string) => classeDoCampo(erro).replace('h-10 ', '');

interface CampoProps {
  rotulo: string;
  obrigatorio?: boolean;
  orientacao?: string;
  erro?: string;
  className?: string;
  children: React.ReactNode;
}

const Rotulo: React.FC<Pick<CampoProps, 'rotulo' | 'obrigatorio'>> = ({ rotulo, obrigatorio }) => (
  <>
    {rotulo}
    {obrigatorio && <span className="text-urgente"> *</span>}
  </>
);

export const Campo: React.FC<CampoProps> = ({ rotulo, obrigatorio, orientacao, erro, className = '', children }) => (
  <label className={`block ${className}`}>
    <span className="text-xs font-medium text-foreground">
      <Rotulo rotulo={rotulo} obrigatorio={obrigatorio} />
    </span>
    {orientacao && <span className="mt-0.5 block text-xs text-muted-foreground">{orientacao}</span>}
    {children}
    {erro && <span className="mt-1 block text-xs text-urgente-forte">{erro}</span>}
  </label>
);

/** Pergunta com várias opções, cada uma com o próprio rótulo. */
export const GrupoDeOpcoes: React.FC<CampoProps> = ({ rotulo, obrigatorio, orientacao, erro, className = '', children }) => (
  <fieldset className={`min-w-0 ${className}`}>
    <legend className="text-xs font-medium text-foreground">
      <Rotulo rotulo={rotulo} obrigatorio={obrigatorio} />
    </legend>
    {orientacao && <p className="mt-0.5 text-xs text-muted-foreground">{orientacao}</p>}
    <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2.5">{children}</div>
    {erro && <p className="mt-1 text-xs text-urgente-forte">{erro}</p>}
  </fieldset>
);

export const Opcoes: React.FC<{ vazio: string; itens: string[]; rotulo?: (item: string) => string }> = ({ vazio, itens, rotulo }) => (
  <>
    <option value="">{vazio}</option>
    {itens.map((i) => (
      <option key={i} value={i}>
        {rotulo ? rotulo(i) : i}
      </option>
    ))}
  </>
);

export const TITULO_DA_SECAO = 'text-xs font-semibold uppercase tracking-wider text-muted-foreground border-b border-border pb-1.5';

/** Aviso do rodapé de um formulário: o que falta revisar ou a legenda do asterisco. */
export const AvisoDeErros: React.FC<{ total: number }> = ({ total }) => (
  <span className="mr-auto text-xs text-muted-foreground" role={total > 0 ? 'alert' : undefined}>
    {total > 0 ? (
      <span className="text-urgente-forte">{total === 1 ? 'Revise 1 campo destacado.' : `Revise ${total} campos destacados.`}</span>
    ) : (
      '* Obrigatório'
    )}
  </span>
);
