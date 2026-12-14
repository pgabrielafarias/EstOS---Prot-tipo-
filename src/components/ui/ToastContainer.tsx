import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';

// Aviso flutuante nos tons do estOS-base: cartão com cantos de 16px e sombra alta, o ícone
// num ladrilho do tom. No celular fica acima da barra do pé.
const TOM = {
  success: { Icone: CheckCircle2, ladrilho: 'bg-bom/10 text-bom-forte', borda: 'border-bom/25' },
  warning: { Icone: AlertTriangle, ladrilho: 'bg-atencao/10 text-atencao-forte', borda: 'border-atencao/30' },
  error: { Icone: XCircle, ladrilho: 'bg-urgente/10 text-urgente-forte', borda: 'border-urgente/25' },
  info: { Icone: Info, ladrilho: 'bg-primary/10 text-primary', borda: 'border-primary/15' },
} as const;

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useEstOS();

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed right-4 bottom-[calc(1rem+var(--altura-da-barra-do-celular))] z-[60] flex w-[calc(100%-2rem)] max-w-md flex-col gap-2"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const { Icone, ladrilho, borda } = TOM[toast.type];
        return (
          <div
            key={toast.id}
            className={`janela-que-entra pointer-events-auto flex items-start gap-3 rounded-2xl border bg-card px-4 py-3 text-card-foreground shadow-cartao-alta ${borda}`}
          >
            <span className={`grid size-8 shrink-0 place-items-center rounded-xl ${ladrilho}`}>
              <Icone className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-sm font-medium text-foreground">{toast.title}</p>
              {toast.description && <p className="mt-0.5 text-xs text-muted-foreground">{toast.description}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-4 focus-visible:ring-ring/25"
              aria-label="Fechar notificação"
            >
              <X className="size-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
