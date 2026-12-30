import React, { useRef } from 'react';
import { ArrowLeft, Moon, Sun, type LucideIcon } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { useMoldura } from './MolduraContext';
import { NotificacoesDoDepartamento } from './NotificacoesDoDepartamento';
import { iconeDaSecao } from './navegacao';
import { useIndicadorQueDesliza } from './useIndicadorQueDesliza';

// O CABEÇALHO DA PÁGINA (cabecalho.tsx do estOS-base): a primeira coisa da coluna, de
// borda a borda, grudado no topo a partir de 768px. É o único lugar do título e das
// ações da página. Leva o ícone da tela (o do item do menu), a seta de voltar quando a
// tela é de um registro, o título numa linha, a descrição curta, as ações à direita, o
// sino das notificações (D-130), o botão do tema e as abas, encostadas na linha de baixo. A partir de 768px, as abas que não
// cabem passam para outra linha, em vez de ficarem escondidas na rolagem (D-122).
interface CabecalhoProps {
  titulo: React.ReactNode;
  descricao?: React.ReactNode;
  /** Ações à direita; a principal é o botão laranja (uma por tela). */
  acoes?: React.ReactNode;
  /** Abas de página (`Aba`). */
  abas?: React.ReactNode;
  /** Segundo nível de abas (`SubAba`), numa faixa clara logo abaixo. */
  subAbas?: React.ReactNode;
  /** A seta de voltar, na tela de um registro. */
  voltar?: { rotulo: string; aoVoltar: () => void };
  /** Ao lado do título (ex.: o selo da situação do registro). */
  aoLadoDoTitulo?: React.ReactNode;
  /** Troca o ícone do item do menu, quando a tela pede outro. */
  icone?: LucideIcon;
}

export const BotaoDoTema: React.FC = () => {
  const { tema, alternarTema } = useMoldura();
  const escuro = tema === 'escuro';
  return (
    <button
      type="button"
      onClick={alternarTema}
      aria-label={escuro ? 'Usar o tema claro' : 'Usar o tema escuro'}
      title={escuro ? 'Tema claro' : 'Tema escuro'}
      className="grid size-9 shrink-0 place-items-center rounded-xl text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-4 focus-visible:ring-primary/25"
    >
      {escuro ? <Moon className="size-[18px]" aria-hidden="true" /> : <Sun className="size-[18px]" aria-hidden="true" />}
    </button>
  );
};

const FOCO_DA_ABA =
  'rounded-t-lg outline-none focus-visible:ring-4 focus-visible:ring-primary/25 focus-visible:ring-inset';

// As abas e o traço azul embaixo da ativa, que desliza de uma aba à outra
const FaixaDeAbas: React.FC<{ rotulo: string; className: string; children: React.ReactNode }> = ({
  rotulo,
  className,
  children,
}) => {
  const faixa = useRef<HTMLElement>(null);
  const alvo = useIndicadorQueDesliza(faixa, [children]);
  const traco: React.CSSProperties =
    typeof alvo.width === 'number' && typeof alvo.left === 'number' && typeof alvo.top === 'number' && typeof alvo.height === 'number'
      ? {
          ...alvo,
          left: alvo.left + 8,
          width: Math.max(0, alvo.width - 16),
          top: alvo.top + alvo.height - 2,
          height: 2,
        }
      : alvo;
  return (
    <nav ref={faixa} aria-label={rotulo} className={`relative flex max-w-full overflow-x-auto overflow-y-hidden [scrollbar-width:none] ${className}`}>
      <span
        aria-hidden="true"
        style={traco}
        className="pointer-events-none absolute rounded-full bg-primary transition-[top,left,width,opacity] duration-300 ease-[cubic-bezier(0.3,1.25,0.5,1)]"
      />
      {children}
    </nav>
  );
};

export const Cabecalho: React.FC<CabecalhoProps> = ({
  titulo,
  descricao,
  acoes,
  abas,
  subAbas,
  voltar,
  aoLadoDoTitulo,
  icone,
}) => {
  const { nav } = useEstOS();
  const Icone = icone ?? iconeDaSecao(nav.section);

  return (
    <header className="relative z-20 -mx-6 mb-6 flex flex-col gap-3 border-b border-border/70 bg-background/80 px-6 py-3 backdrop-blur-xl md:sticky md:top-0">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 md:flex-nowrap">
        <div className="flex min-w-0 items-center gap-3 md:max-w-2/3 md:min-w-48 md:flex-[1_0_auto]">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-primary shadow-cartao"
          >
            <Icone className="size-[18px]" />
          </span>

          {voltar && (
            <button
              type="button"
              onClick={voltar.aoVoltar}
              title={`Voltar a ${voltar.rotulo}`}
              aria-label={`Voltar a ${voltar.rotulo}`}
              className="grid size-9 shrink-0 place-items-center rounded-xl text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              <ArrowLeft className="size-[18px]" aria-hidden="true" />
            </button>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 md:flex-nowrap">
              <h1
                key={typeof titulo === 'string' ? titulo : undefined}
                title={typeof titulo === 'string' ? titulo : undefined}
                className="titulo-da-pagina titulo-que-entra min-w-0 truncate text-foreground"
              >
                {titulo}
              </h1>
              {aoLadoDoTitulo && <span className="flex max-w-full shrink-0 items-center">{aoLadoDoTitulo}</span>}
            </div>
            {descricao && (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground md:[contain:inline-size]">
                {descricao}
              </div>
            )}
          </div>
        </div>

        {acoes ? (
          <div className="flex w-full max-w-full min-w-0 items-start gap-3 md:w-auto md:flex-[1_1_auto] md:items-center md:justify-end">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3 md:flex-initial md:justify-end">{acoes}</div>
            <div className="flex shrink-0 items-center gap-1">
              <NotificacoesDoDepartamento />
              <BotaoDoTema />
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-end gap-1 md:flex-1">
            <NotificacoesDoDepartamento />
            <BotaoDoTema />
          </div>
        )}
      </div>

      {(abas || subAbas) && (
        <div data-abas className="-mb-3 min-w-0">
          {abas && (
            <FaixaDeAbas rotulo="Abas da página" className="-mx-1 gap-1 md:flex-wrap">
              {abas}
            </FaixaDeAbas>
          )}
          {subAbas && (
            <div className="-mx-6 border-t border-border bg-secondary/60 px-5">
              <FaixaDeAbas rotulo="Abas da seção" className="gap-0.5">
                {subAbas}
              </FaixaDeAbas>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

interface AbaProps {
  ativa: boolean;
  onClick: () => void;
  icone?: LucideIcon;
  contador?: React.ReactNode;
  /** Contador em vermelho-claro, quando conta o urgente. */
  contadorUrgente?: boolean;
  children: React.ReactNode;
}

const Contagem: React.FC<{ valor: React.ReactNode; urgente?: boolean }> = ({ valor, urgente }) => (
  <span
    className={`rounded-md px-1.5 text-xs font-medium tabular-nums ${
      urgente ? 'bg-urgente-suave text-urgente-forte' : 'bg-foreground/5 text-muted-foreground'
    }`}
  >
    {valor}
  </span>
);

export const Aba: React.FC<AbaProps> = ({ ativa, onClick, icone: Icone, contador, contadorUrgente, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-current={ativa ? 'page' : undefined}
    className={`relative inline-flex shrink-0 items-center gap-2 px-3 pt-1 pb-3 text-sm font-medium whitespace-nowrap transition-colors ${FOCO_DA_ABA} ${
      ativa ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
    }`}
  >
    {Icone && <Icone className="size-4" aria-hidden="true" />}
    <span>{children}</span>
    {contador !== undefined && <Contagem valor={contador} urgente={contadorUrgente} />}
  </button>
);

export const SubAba: React.FC<Omit<AbaProps, 'icone'>> = ({ ativa, onClick, contador, contadorUrgente, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-current={ativa ? 'page' : undefined}
    className={`relative inline-flex shrink-0 items-center gap-1.5 px-3 pt-1.5 pb-1.5 text-[13px] font-medium whitespace-nowrap transition-colors ${FOCO_DA_ABA} ${
      ativa ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
    }`}
  >
    <span>{children}</span>
    {contador !== undefined && <Contagem valor={contador} urgente={contadorUrgente} />}
  </button>
);
