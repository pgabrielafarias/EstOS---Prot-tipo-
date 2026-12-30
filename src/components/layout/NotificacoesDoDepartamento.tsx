import React, { useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { AvisoDeAtividade, EncaminhamentoAosDepartamentos } from '../../types/estos';
import { notificacoesDaPessoa } from '../../utils/encaminhamentoAosDepartamentos';
import { formatDateBR, formatDateTimeBR } from '../../utils/formatters';
import { avisosDaPessoa } from '../../utils/minhasAtividades';
import { agrupamentoDaAtividade } from '../atividades/agrupamentos';
import { JanelaDoEncaminhamento } from '../legal/EncaminhamentosDoContrato';

// D-134: o que aconteceu com a responsabilidade. Atividade só do departamento, sem responsável, não gera aviso individual
const TITULO_DO_AVISO: Record<NonNullable<AvisoDeAtividade['tipo']>, string> = {
  Atribuída: 'Atividade atribuída a você',
  Assumida: 'Você assumiu a atividade',
  Transferida: 'Atividade transferida para você',
  'Informações solicitadas': 'Informações solicitadas',
  'Mensagem do solicitante': 'Mensagem do solicitante',
  'Cancelada pelo solicitante': 'Cancelada pelo solicitante',
};

interface ItemDoSino {
  id: string;
  data: string;
  lida: boolean;
  titulo: React.ReactNode;
  texto: string;
  detalhe: string;
  abrir: () => void;
}

// D-130: sino do cabeçalho, em todas as telas, com as notificações de alteração contratual do departamento da pessoa. O
// número laranja (o mesmo do menu) conta as que ela ainda não abriu; abrir a comunicação marca como lida.
// D-133: na mesma lista, as atividades atribuídas à pessoa, que abrem o registro original.
export const NotificacoesDoDepartamento: React.FC = () => {
  const {
    notificacoes,
    encaminhamentos,
    avisosDeAtividade,
    minhasAtividades,
    currentUser,
    marcarNotificacaoComoLida,
    marcarAvisoComoLido,
    abrirAtividade,
  } = useEstOS();
  const [aberto, setAberto] = useState(false);
  const [consultado, setConsultado] = useState<EncaminhamentoAosDepartamentos | null>(null);
  const raiz = useRef<HTMLDivElement>(null);
  const recebidas: ItemDoSino[] = [
    ...notificacoesDaPessoa(notificacoes, encaminhamentos, currentUser).map(
      ({ notificacao, encaminhamento: e, lida }): ItemDoSino => ({
        id: notificacao.id,
        data: e.data,
        lida,
        titulo: (
          <>
            Alteração contratual · <span className="font-mono">{e.numeroDoContrato}</span>
          </>
        ),
        texto: e.parte,
        detalhe: `${e.instrumento} · ${e.usuario} · ${formatDateTimeBR(e.data)}`,
        abrir: () => {
          marcarNotificacaoComoLida(notificacao.id);
          setConsultado(e);
        },
      })
    ),
    ...avisosDaPessoa(avisosDeAtividade, minhasAtividades, currentUser).map(
      ({ aviso, atividade: a }): ItemDoSino => ({
        id: aviso.id,
        data: aviso.data,
        lida: aviso.lido,
        titulo: (
          <>
            {TITULO_DO_AVISO[aviso.tipo ?? 'Atribuída']} · <span className="font-mono">{a.referencia}</span>
          </>
        ),
        texto: a.descricao,
        detalhe: [
          agrupamentoDaAtividade(a).titulo,
          a.prazo && `prazo ${formatDateBR(a.prazo)}`,
          aviso.usuario,
          formatDateTimeBR(aviso.data),
        ]
          .filter(Boolean)
          .join(' · '),
        abrir: () => {
          marcarAvisoComoLido(aviso.id);
          abrirAtividade(a.chave);
        },
      })
    ),
  ].sort((a, b) => b.data.localeCompare(a.data));
  const naoLidas = recebidas.filter((n) => !n.lida).length;

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => {
      if (!raiz.current?.contains(e.target as Node)) setAberto(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setAberto(false);
    document.addEventListener('pointerdown', fora);
    window.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', fora);
      window.removeEventListener('keydown', esc);
    };
  }, [aberto]);

  return (
    <div ref={raiz} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        aria-expanded={aberto}
        aria-label={naoLidas > 0 ? `Notificações: ${naoLidas} ${naoLidas === 1 ? 'não lida' : 'não lidas'}` : 'Notificações'}
        title="Notificações"
        className="relative grid size-9 place-items-center rounded-xl text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-4 focus-visible:ring-primary/25"
      >
        <Bell className="size-[18px]" aria-hidden="true" />
        {naoLidas > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 rounded-full bg-atencao px-1.5 py-0.5 text-[11px] leading-none font-semibold text-white tabular-nums ring-2 ring-background"
          >
            {naoLidas}
          </span>
        )}
      </button>

      {aberto && (
        <div
          role="region"
          aria-label={`Notificações de ${currentUser.nome}`}
          className="absolute top-full -right-10 z-30 mt-2 sm:right-0 w-[min(22rem,calc(100vw-3rem))] overflow-hidden rounded-2xl border border-border bg-card text-left shadow-cartao-alta"
        >
          <div className="border-b border-border px-4 py-3">
            <div className="text-sm font-semibold text-foreground">Notificações</div>
            <div className="text-xs text-muted-foreground">Suas atividades e as alterações para {currentUser.area}</div>
          </div>
          {recebidas.length === 0 ? (
            <p className="px-4 py-6 text-center text-xs text-muted-foreground">Nenhuma notificação para você ou para o departamento.</p>
          ) : (
            <ul className="max-h-[min(24rem,60dvh)] divide-y divide-border overflow-y-auto">
              {recebidas.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setAberto(false);
                      n.abrir();
                    }}
                    className="flex w-full items-start gap-2.5 px-4 py-3 text-left text-xs outline-none hover:bg-muted/50 focus-visible:bg-muted"
                  >
                    <span
                      className={`mt-1 size-2 shrink-0 rounded-full ${n.lida ? 'bg-transparent' : 'bg-atencao'}`}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1 space-y-0.5">
                      <span className={`block text-foreground ${n.lida ? 'font-medium' : 'font-semibold'}`}>
                        {n.titulo}
                        {!n.lida && <span className="sr-only"> (não lida)</span>}
                      </span>
                      <span className="block truncate text-foreground">{n.texto}</span>
                      <span className="block text-muted-foreground">{n.detalhe}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {consultado && <JanelaDoEncaminhamento encaminhamento={consultado} onClose={() => setConsultado(null)} />}
    </div>
  );
};
