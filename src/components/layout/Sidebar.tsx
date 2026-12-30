import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight, Menu, RotateCcw, X } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { NavSection } from '../../types/estos';
import { daysUntil, hasValidDate } from '../../utils/formatters';
import { antesDaFormalizacao, emEncerramento } from '../../utils/situacoesDoContrato';
import { GRUPOS_DO_MENU, GrupoDoMenu, ItemDoMenu, ITENS_DA_PESSOA, SubgrupoDoMenu, TODOS_OS_ITENS, itensDoGrupo } from './navegacao';
import { BrasaoEstos, LogoEstos } from './LogoEstos';
import { useIndicadorQueDesliza } from './useIndicadorQueDesliza';
import { demandaExigeAtencao } from '../../utils/demandasJuridicas';
import { atividadeEmAberto } from '../../utils/minhasAtividades';
import { contaParaUsuario, documentoExigeAtencao } from '../../utils/prazosDeControle';
import { situacaoDoReajuste } from '../../utils/reajustes';
import { contratoDeSuprimentos } from '../../utils/validacaoDeMinuta';

// O MENU DO estOS-base (menu-lateral.tsx, navegacao.tsx e barra-do-celular.tsx de lá).
//
// Computador: um trilho fixo de 72px com o brasão e um ícone por departamento. Passar o
// mouse no ícone mostra os itens do departamento ao lado; clicar abre a coluna inteira
// (300px, por cima da página), que fecha quando o mouse sai, com Esc ou com um clique fora.
// A navegação pelo teclado também abre a coluna. O item atual leva a pílula branca, que
// desliza de um item ao outro; o que pede ação leva o número laranja.
//
// Celular (abaixo de 768px): uma barra no pé com os atalhos (`naBarra`) e o "Menu", que
// abre o menu inteiro numa folha que sobe de baixo.
//
// Três níveis: departamento (Jurídico) › subgrupo (Contratos, Processos) › item. Na coluna e
// na folha, departamento e subgrupo abrem e fecham; o painel ao lado do trilho mostra tudo.
//
// D-133 e D-138: Minhas Atividades e Solicitações ficam fora dos departamentos, no topo. Quem é de um departamento sem módulo
// vê só esses itens.

const departamentoDe = (secao: NavSection) =>
  GRUPOS_DO_MENU.find((g) => itensDoGrupo(g).some((i) => i.id === secao))?.id;

const subgrupoDe = (secao: NavSection) =>
  GRUPOS_DO_MENU.flatMap((g) => g.subgrupos ?? []).find((s) => s.itens.some((i) => i.id === secao))?.id;

/** O que fica aberto ao abrir um departamento: ele e o subgrupo da tela atual (ou todos, se a tela é de fora). */
const abertosAoAbrir = (d: GrupoDoMenu, secao: NavSection) => {
  const sub = subgrupoDe(secao);
  const doDept = (d.subgrupos ?? []).map((s) => s.id);
  return new Set([d.id, ...(sub && doDept.includes(sub) ? [sub] : doDept)]);
};

const NumeroDaEspera: React.FC<{ n: number }> = ({ n }) => (
  <span className="relative ml-auto rounded-full bg-atencao px-1.5 py-0.5 text-[11px] leading-none font-semibold tracking-normal text-white normal-case tabular-nums">
    {n}
  </span>
);

const PontoDaEspera: React.FC<{ n: number }> = ({ n }) => (
  <span
    aria-label={`${n} pedindo ação`}
    className="absolute top-1.5 left-[31px] size-2 rounded-full bg-atencao ring-2 ring-(--menu-base)"
  />
);

const FOCO_NO_MENU = 'outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring';

interface LinkDoMenuProps {
  item: ItemDoMenu;
  atual: boolean;
  espera: number;
  aoNavegar: (secao: NavSection) => void;
  /** Pílula desenhada no próprio item (painel ao lado do trilho), sem deslizar. */
  pilulaParada?: boolean;
}

const LinkDoMenu: React.FC<LinkDoMenuProps> = ({ item, atual, espera, aoNavegar, pilulaParada }) => {
  const Icone = item.icone;
  return (
    <button
      type="button"
      onClick={() => aoNavegar(item.id)}
      aria-current={atual ? 'page' : undefined}
      className={`relative flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm whitespace-nowrap transition-colors md:h-9 ${FOCO_NO_MENU} ${
        atual ? 'font-medium text-(--pilula-texto)' : 'text-white/75 hover:bg-white/10 hover:text-white'
      }`}
    >
      {atual && pilulaParada && (
        <span aria-hidden="true" className="absolute inset-0 rounded-xl bg-(--pilula) shadow-[0_8px_24px_-10px_rgb(0_0_0/0.5)]" />
      )}
      <Icone className="relative size-[18px] shrink-0" aria-hidden="true" />
      <span className="relative truncate">{item.label}</span>
      {espera > 0 && <NumeroDaEspera n={espera} />}
    </button>
  );
};

interface ListaDoMenuProps {
  grupos: GrupoDoMenu[];
  atual: NavSection;
  contagens: Partial<Record<NavSection, number>>;
  abertos: Set<string>;
  alternar: (id: string) => void;
  aoNavegar: (secao: NavSection) => void;
}

const somaDaEspera = (itens: ItemDoMenu[], contagens: Partial<Record<NavSection, number>>) =>
  itens.reduce((soma, i) => soma + (contagens[i.id] ?? 0), 0);

// A lista aberta: departamento em maiúsculas com a seta, e os itens recuados com a linha guia.
const ListaDoMenu: React.FC<ListaDoMenuProps> = ({ grupos, atual, contagens, abertos, alternar, aoNavegar }) => {
  const lista = useRef<HTMLElement>(null);
  const pilula = useIndicadorQueDesliza(lista, [atual, abertos]);
  return (
    <nav ref={lista} aria-label="Itens do menu" className="relative flex min-h-0 flex-1 flex-col gap-2 overflow-x-hidden overflow-y-auto">
      <span
        aria-hidden="true"
        style={pilula}
        className="pointer-events-none absolute rounded-xl bg-(--pilula) shadow-[0_8px_24px_-10px_rgb(0_0_0/0.5)] transition-[top,left,width,height,opacity] duration-300 ease-[cubic-bezier(0.3,1.25,0.5,1)]"
      />
      <div className="flex shrink-0 flex-col gap-0.5 px-[3px]">
        {ITENS_DA_PESSOA.map((item) => (
          <LinkDoMenu key={item.id} item={item} atual={item.id === atual} espera={contagens[item.id] ?? 0} aoNavegar={aoNavegar} />
        ))}
      </div>
      {grupos.map((d) => {
        const aberto = abertos.has(d.id);
        const IconeDoDept = d.icone;
        const deptAceso = itensDoGrupo(d).some((i) => i.id === atual);
        const espera = somaDaEspera(itensDoGrupo(d), contagens);
        return (
          <div key={d.id} className="shrink-0">
            <button
              type="button"
              onClick={() => alternar(d.id)}
              aria-expanded={aberto}
              className={`mb-1 flex h-10 w-full items-center gap-3 rounded-lg px-[15px] text-[11px] font-semibold tracking-wider whitespace-nowrap uppercase transition-colors hover:bg-white/10 hover:text-white md:h-8 ${FOCO_NO_MENU} ${
                deptAceso ? 'text-white' : 'text-white/60'
              }`}
            >
              <IconeDoDept className="size-[18px] shrink-0" aria-hidden="true" />
              <span className="flex-1 truncate text-left">{d.label}</span>
              {!aberto && espera > 0 && <NumeroDaEspera n={espera} />}
              <ChevronRight className={`size-3.5 shrink-0 transition-transform ${aberto ? 'rotate-90' : ''}`} aria-hidden="true" />
            </button>
            <ul className={`ml-4 flex flex-col gap-0.5 border-l border-white/15 pl-2 ${aberto ? '' : 'hidden'}`}>
              {d.itens.map((item) => (
                <li key={item.id}>
                  <LinkDoMenu item={item} atual={item.id === atual} espera={contagens[item.id] ?? 0} aoNavegar={aoNavegar} />
                </li>
              ))}
              {(d.subgrupos ?? []).map((sub) => (
                <li key={sub.id}>
                  <SubgrupoNaLista
                    subgrupo={sub}
                    aberto={abertos.has(sub.id)}
                    alternar={() => alternar(sub.id)}
                    atual={atual}
                    contagens={contagens}
                    aoNavegar={aoNavegar}
                  />
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
};

// Segundo nível da lista aberta: o subgrupo (Contratos, Processos), que abre e fecha, e os seus itens.
const SubgrupoNaLista: React.FC<{
  subgrupo: SubgrupoDoMenu;
  aberto: boolean;
  alternar: () => void;
  atual: NavSection;
  contagens: Partial<Record<NavSection, number>>;
  aoNavegar: (secao: NavSection) => void;
}> = ({ subgrupo: sub, aberto, alternar, atual, contagens, aoNavegar }) => {
  const Icone = sub.icone;
  const aceso = sub.itens.some((i) => i.id === atual);
  const espera = somaDaEspera(sub.itens, contagens);
  return (
    <>
      <button
        type="button"
        onClick={alternar}
        aria-expanded={aberto}
        className={`flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm whitespace-nowrap transition-colors hover:bg-white/10 hover:text-white md:h-9 ${FOCO_NO_MENU} ${
          aceso ? 'font-medium text-white' : 'text-white/75'
        }`}
      >
        <Icone className="size-[18px] shrink-0" aria-hidden="true" />
        <span className="flex-1 truncate text-left">{sub.label}</span>
        {!aberto && espera > 0 && <NumeroDaEspera n={espera} />}
        <ChevronRight className={`size-3.5 shrink-0 transition-transform ${aberto ? 'rotate-90' : ''}`} aria-hidden="true" />
      </button>
      <ul className={`ml-[21px] flex flex-col gap-0.5 border-l border-white/15 pl-2 ${aberto ? '' : 'hidden'}`}>
        {sub.itens.map((item) => (
          <li key={item.id}>
            <LinkDoMenu item={item} atual={item.id === atual} espera={contagens[item.id] ?? 0} aoNavegar={aoNavegar} />
          </li>
        ))}
      </ul>
    </>
  );
};

// No trilho: o item fora dos departamentos. O clique já abre a tela.
const ItemNoTrilho: React.FC<Omit<LinkDoMenuProps, 'pilulaParada'>> = ({ item, atual, espera, aoNavegar }) => {
  const Icone = item.icone;
  return (
    <button
      type="button"
      title={item.label}
      aria-label={item.label}
      aria-current={atual ? 'page' : undefined}
      onClick={() => aoNavegar(item.id)}
      className={`relative mb-0.5 flex h-9 w-full shrink-0 items-center rounded-xl px-[15px] transition-colors ${FOCO_NO_MENU} ${
        atual ? 'bg-white/15 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'
      }`}
    >
      <Icone className="size-[18px] shrink-0" aria-hidden="true" />
      {espera > 0 && <PontoDaEspera n={espera} />}
    </button>
  );
};

// No trilho: o ícone do departamento. O mouse em cima mostra os itens ao lado; o clique abre a coluna.
const DepartamentoNoTrilho: React.FC<{
  departamento: GrupoDoMenu;
  atual: NavSection;
  contagens: Partial<Record<NavSection, number>>;
  aoNavegar: (secao: NavSection) => void;
  abrirAColuna: () => void;
}> = ({ departamento: d, atual, contagens, aoNavegar, abrirAColuna }) => {
  const [painel, setPainel] = useState<{ top: number; left: number } | null>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const relogio = useRef<number | undefined>(undefined);
  const IconeDoDept = d.icone;
  const deptAceso = itensDoGrupo(d).some((i) => i.id === atual);
  const espera = somaDaEspera(itensDoGrupo(d), contagens);
  const linkNoPainel = (item: ItemDoMenu) => (
    <li key={item.id}>
      <LinkDoMenu
        item={item}
        atual={item.id === atual}
        espera={contagens[item.id] ?? 0}
        aoNavegar={(s) => {
          setPainel(null);
          aoNavegar(s);
        }}
        pilulaParada
      />
    </li>
  );

  const agendar = (abrir: boolean) => {
    window.clearTimeout(relogio.current);
    relogio.current = window.setTimeout(
      () => {
        if (!abrir) return setPainel(null);
        const r = botao.current?.getBoundingClientRect();
        if (r) setPainel({ top: r.top - 8, left: r.right + 14 });
      },
      abrir ? 60 : 140
    );
  };
  useEffect(() => () => window.clearTimeout(relogio.current), []);

  return (
    <div className="shrink-0" onMouseEnter={() => agendar(true)} onMouseLeave={() => agendar(false)}>
      <button
        ref={botao}
        type="button"
        aria-label={d.label}
        aria-expanded={painel !== null}
        onClick={() => {
          window.clearTimeout(relogio.current);
          setPainel(null);
          abrirAColuna();
        }}
        className={`relative mb-0.5 flex h-9 w-full items-center rounded-xl px-[15px] transition-colors ${FOCO_NO_MENU} ${
          deptAceso || painel ? 'bg-white/15 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'
        }`}
      >
        <IconeDoDept className="size-[18px] shrink-0" aria-hidden="true" />
        {espera > 0 && <PontoDaEspera n={espera} />}
      </button>
      {painel && (
        <div
          style={{ top: painel.top, left: painel.left }}
          className="fundo-do-menu fixed z-50 flex w-64 flex-col gap-1 rounded-xl border border-white/10 p-2 text-sidebar-foreground shadow-[0_16px_48px_-16px_rgb(0_0_0/0.5)]"
        >
          <p className="flex h-8 items-center gap-2 px-3 text-[11px] font-semibold tracking-wider text-white/60 uppercase">{d.label}</p>
          <ul className="flex flex-col gap-0.5">{d.itens.map(linkNoPainel)}</ul>
          {(d.subgrupos ?? []).map((sub) => {
            const IconeDoSub = sub.icone;
            return (
              <div key={sub.id}>
                <p className="flex h-8 items-center gap-2 px-3 text-xs font-medium text-white/70">
                  <IconeDoSub className="size-4 shrink-0" aria-hidden="true" />
                  {sub.label}
                </p>
                <ul className="ml-[19px] flex flex-col gap-0.5 border-l border-white/15 pl-1.5">{sub.itens.map(linkNoPainel)}</ul>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const Sidebar: React.FC = () => {
  const {
    nav,
    navigateTo,
    currentUser,
    pessoas,
    soMinhasAtividades,
    minhasAtividades,
    setCurrentUser,
    resetDemoData,
    contracts,
    obligations,
    controlledDocs,
    adjustments,
    atividades,
    demandas,
    solicitacoes,
  } = useEstOS();
  const [aberto, setAberto] = useState(false);
  const [folhaAberta, setFolhaAberta] = useState(false);
  const [abertos, setAbertos] = useState<Set<string>>(
    () => new Set([departamentoDe(nav.section) ?? '', subgrupoDe(nav.section) ?? ''])
  );
  const coluna = useRef<HTMLElement>(null);
  const barra = useRef<HTMLElement>(null);

  // O departamento e o subgrupo da tela atual ficam sempre abertos na lista
  useEffect(() => {
    const daTela = [departamentoDe(nav.section), subgrupoDe(nav.section)].filter((id): id is string => !!id);
    setAbertos((atual) => (daTela.every((id) => atual.has(id)) ? atual : new Set([...atual, ...daTela])));
  }, [nav.section]);

  // A coluna aberta fecha com um clique fora ou com Esc
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => {
      if (!coluna.current?.contains(e.target as Node)) setAberto(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      setAberto(false);
      (document.activeElement as HTMLElement | null)?.blur?.();
    };
    document.addEventListener('pointerdown', fora);
    window.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', fora);
      window.removeEventListener('keydown', esc);
    };
  }, [aberto]);

  // A folha do celular fecha com Esc
  useEffect(() => {
    if (!folhaAberta) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setFolhaAberta(false);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [folhaAberta]);

  // Contador real de pendências de controle do Jurídico
  // D-127: os números são da pessoa (os registros dela e, no Jurídico, os sem responsável); o gestor vê o total
  const daPessoa = (responsavel: string) => contaParaUsuario(currentUser, responsavel);
  // D-123: sem os contratos geridos por Suprimentos, que o perfil de Suprimentos também recebe
  const deSuprimentos = new Set(contracts.filter(contratoDeSuprimentos).map((c) => c.id));
  const doJuridico = (x: { contratoId: string }) => !deSuprimentos.has(x.contratoId);
  const juridicoPendingCount =
    obligations.filter((o) => doJuridico(o) && daPessoa(o.responsavel) && o.departamento === 'Jurídico' && o.situacao !== 'Concluída').length +
    // D-102: reajustes a iniciar (próximos do vencimento e vencidos)
    adjustments.filter((a) => doJuridico(a) && daPessoa(a.responsavel) && ['Próximo do vencimento', 'Vencido'].includes(situacaoDoReajuste(a))).length +
    controlledDocs.filter((d) => doJuridico(d) && daPessoa(d.responsavel) && documentoExigeAtencao(d)).length +
    contracts.filter(
      (c) =>
        !contratoDeSuprimentos(c) &&
        daPessoa(c.responsavelJuridico) &&
        c.situacao !== 'Encerrado' &&
        !antesDaFormalizacao(c) &&
        (emEncerramento(c) ||
          (hasValidDate(c.dataTermino) && daysUntil(c.dataTermino) <= 90))
    ).length;

  const grupos = soMinhasAtividades ? [] : GRUPOS_DO_MENU;
  const contagens: Partial<Record<NavSection, number>> = {
    'minhas-atividades': minhasAtividades.filter(atividadeEmAberto).length,
    solicitacoes: solicitacoes.filter((s) => s.pedido).length, // D-138: as que dependem da pessoa
    'crm-atividades': atividades.filter((a) => a.situacao === 'Pendente').length,
    'juridico-demandas': demandas.filter((d) => demandaExigeAtencao(d) && daPessoa(d.responsavel)).length,
    'juridico-controle': juridicoPendingCount,
  };

  const alternar = (id: string) =>
    setAbertos((atual) => {
      const proximo = new Set(atual);
      if (!proximo.delete(id)) proximo.add(id);
      return proximo;
    });

  const iniciais = currentUser.nome
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  // Rodapé do menu: a pessoa, o perfil de demonstração e o "Resetar" do protótipo
  const rodape = (
    <div className="flex flex-col gap-2.5 border-t border-sidebar-foreground/15 pt-3">
      <div className="min-w-0" title={currentUser.nome}>
        <div className="truncate text-sm text-sidebar-foreground">{currentUser.nome}</div>
        <div className="truncate text-xs text-sidebar-foreground/60">
          {currentUser.cargo} · {currentUser.area}
        </div>
      </div>
      <label className="block min-w-0">
        <span className="sr-only">Perfil em demonstração</span>
        <select
          value={currentUser.id}
          onChange={(e) => setCurrentUser(e.target.value)}
          className="h-9 w-full rounded-lg border border-white/20 bg-white/10 px-2.5 text-sm text-sidebar-foreground shadow-none outline-none hover:border-white/40 focus-visible:border-white/60 focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          style={{ backgroundColor: 'rgb(255 255 255 / 0.1)', color: 'var(--sidebar-foreground)' }}
        >
          {pessoas.map((u) => (
            <option key={u.id} value={u.id} className="bg-card text-foreground">
              {u.nome} ({u.administrador ? 'Administrador' : u.gestor ? `${u.area} · gestor` : u.area})
            </option>
          ))}
        </select>
      </label>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs leading-tight text-sidebar-foreground/60">Protótipo local · Dados fictícios</span>
        <button
          type="button"
          onClick={resetDemoData}
          title="Restaurar dados iniciais de demonstração"
          className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs whitespace-nowrap text-white/75 transition-colors hover:bg-white/10 hover:text-white ${FOCO_NO_MENU}`}
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          <span>Resetar</span>
        </button>
      </div>
    </div>
  );

  const naBarra = soMinhasAtividades ? ITENS_DA_PESSOA : TODOS_OS_ITENS.filter((i) => i.naBarra);
  const esperaNoMenu = soMinhasAtividades
    ? 0
    : TODOS_OS_ITENS.filter((i) => !i.naBarra).reduce((soma, i) => soma + (contagens[i.id] ?? 0), 0);
  const menuAceso = folhaAberta || !naBarra.some((i) => i.id === nav.section);
  const pilulaDaBarra = useIndicadorQueDesliza(barra, [nav.section, folhaAberta], '[data-pilula="sim"]');

  const ITEM_DA_BARRA = `flex h-16 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] leading-tight ${FOCO_NO_MENU}`;

  return (
    <div className="shrink-0 md:w-(--largura-do-trilho)">
      {/* Computador: o trilho fixo de 72px, que abre para 300px por cima da página */}
      <aside
        ref={coluna}
        aria-label="Menu principal"
        onMouseLeave={() => setAberto(false)}
        onFocus={(e) => {
          if ((e.target as HTMLElement).matches(':focus-visible')) setAberto(true);
        }}
        onBlur={(e) => {
          if (!coluna.current?.contains(e.relatedTarget as Node)) setAberto(false);
        }}
        className={`fundo-do-menu fixed inset-y-0 left-0 z-40 hidden h-svh shrink-0 flex-col gap-6 overflow-hidden border-r border-white/5 px-3 py-4 text-sidebar-foreground transition-[width,box-shadow] duration-300 select-none md:flex ${
          aberto ? 'w-(--largura-do-menu-aberto) shadow-[16px_0_48px_-16px_rgb(0_0_0/0.5)]' : 'w-(--largura-do-trilho)'
        }`}
      >
        <div className="relative h-11 shrink-0">
          <div className={`absolute top-0 left-[42px] transition-opacity duration-200 ${aberto ? 'opacity-100 delay-75' : 'pointer-events-none opacity-0'}`}>
            <LogoEstos className="w-48" />
          </div>
          <div className={`absolute top-1.5 left-[4.5px] transition-opacity duration-200 ${aberto ? 'pointer-events-none opacity-0' : 'opacity-100'}`}>
            <BrasaoEstos className="h-8 w-auto" />
          </div>
        </div>

        {aberto ? (
          <div className="flex min-h-0 w-[276px] flex-1 flex-col">
            <ListaDoMenu grupos={grupos} atual={nav.section} contagens={contagens} abertos={abertos} alternar={alternar} aoNavegar={(s) => navigateTo(s)} />
          </div>
        ) : (
          <nav aria-label="Departamentos" className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
            <div className="shrink-0">
              {ITENS_DA_PESSOA.map((item) => (
                <ItemNoTrilho
                  key={item.id}
                  item={item}
                  atual={nav.section === item.id}
                  espera={contagens[item.id] ?? 0}
                  aoNavegar={(s) => navigateTo(s)}
                />
              ))}
            </div>
            {grupos.map((d) => (
              <DepartamentoNoTrilho
                key={d.id}
                departamento={d}
                atual={nav.section}
                contagens={contagens}
                aoNavegar={(s) => navigateTo(s)}
                abrirAColuna={() => {
                  setAbertos(abertosAoAbrir(d, nav.section));
                  setAberto(true);
                }}
              />
            ))}
          </nav>
        )}

        <div className="relative shrink-0">
          <div className={`w-[276px] transition-opacity duration-200 ${aberto ? 'opacity-100 delay-75' : 'pointer-events-none opacity-0'}`}>
            {rodape}
          </div>
          <div className={`absolute bottom-0 left-0 grid w-12 place-items-center transition-opacity duration-200 ${aberto ? 'pointer-events-none opacity-0' : 'opacity-100 delay-75'}`}>
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setAberto(true)}
              title={`${currentUser.nome} · ${currentUser.cargo} · ${currentUser.area}`}
              aria-label="Abrir o menu com o perfil"
              className="grid size-9 place-items-center rounded-full bg-white/15 text-xs font-semibold text-sidebar-foreground ring-1 ring-white/25 transition-colors ring-inset hover:bg-white/25"
            >
              {iniciais}
            </button>
          </div>
        </div>
      </aside>

      {/* Celular: a barra no pé, com os atalhos e o "Menu" */}
      <nav
        ref={barra}
        aria-label="Menu principal"
        className="fundo-do-menu fixed inset-x-0 bottom-0 z-40 flex h-(--altura-da-barra-do-celular) justify-around border-t border-white/10 px-2 pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
      >
        <span
          aria-hidden="true"
          style={pilulaDaBarra}
          className="pointer-events-none absolute rounded-full bg-(--pilula) transition-[top,left,width,height,opacity] duration-300 ease-[cubic-bezier(0.3,1.25,0.5,1)]"
        />
        {naBarra.map((item) => {
          const Icone = item.icone;
          const atual = !folhaAberta && item.id === nav.section;
          const espera = contagens[item.id] ?? 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo(item.id)}
              aria-current={item.id === nav.section ? 'page' : undefined}
              className={ITEM_DA_BARRA}
            >
              <IconeDaBarra atual={atual} espera={espera}>
                <Icone className="relative size-5" aria-hidden="true" />
              </IconeDaBarra>
              <span className={`max-w-full truncate ${atual ? 'font-medium text-white' : 'text-white/75'}`}>{item.label}</span>
            </button>
          );
        })}
        <button type="button" onClick={() => setFolhaAberta(true)} aria-haspopup="dialog" aria-expanded={folhaAberta} className={ITEM_DA_BARRA}>
          <IconeDaBarra atual={menuAceso} espera={esperaNoMenu}>
            <Menu className="relative size-5" aria-hidden="true" />
          </IconeDaBarra>
          <span className={menuAceso ? 'font-medium text-white' : 'text-white/75'}>Menu</span>
        </button>
      </nav>

      {/* Celular: o menu inteiro numa folha que sobe de baixo */}
      {folhaAberta && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="veu-que-entra absolute inset-0 bg-(--veu) backdrop-blur-sm" onClick={() => setFolhaAberta(false)} />
          <div className="fundo-do-menu janela-que-entra absolute inset-x-0 bottom-0 flex h-[88dvh] flex-col gap-3 rounded-t-3xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-sidebar-foreground">
            <div className="flex shrink-0 items-center justify-between gap-3">
              <LogoEstos className="w-32" />
              <button
                type="button"
                onClick={() => setFolhaAberta(false)}
                aria-label="Fechar o menu"
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl text-white/75 hover:bg-white/10 hover:text-white ${FOCO_NO_MENU}`}
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            <ListaDoMenu
              grupos={grupos}
              atual={nav.section}
              contagens={contagens}
              abertos={abertos}
              alternar={alternar}
              aoNavegar={(s) => {
                setFolhaAberta(false);
                navigateTo(s);
              }}
            />
            {rodape}
          </div>
        </div>
      )}
    </div>
  );
};

const IconeDaBarra: React.FC<{ atual: boolean; espera: number; children: React.ReactNode }> = ({ atual, espera, children }) => (
  <span
    data-pilula={atual ? 'sim' : undefined}
    className={`relative flex h-8 w-14 items-center justify-center rounded-full transition-colors ${atual ? 'text-(--pilula-texto)' : 'text-white/75'}`}
  >
    {children}
    {espera > 0 && (
      <span className="absolute -top-0.5 right-0.5 min-w-4 rounded-full bg-atencao px-1 text-center text-[11px] leading-4 font-semibold text-white tabular-nums">
        {espera}
      </span>
    )}
  </span>
);
