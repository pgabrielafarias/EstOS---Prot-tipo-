import React from 'react';
import { ExternalLink } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';

// Link para o registro do contrato a partir do CRM e de outras telas. Respeita a permissão:
// para o perfil Comercial, e para o contrato gerido por outra área (D-123), o código vira texto (sem cara de link) e os
// botões de ação somem.
// A regra de fato fica em openContract; aqui só não se oferece o que seria recusado.
const semCaraDeLink = (classes: string) =>
  classes
    .split(/\s+/)
    .filter((c) => c && !c.startsWith('hover:'))
    .map((c) => (c === 'text-primary' ? 'text-foreground' : c))
    .join(' ');

export const LinkDoContrato: React.FC<{
  contratoId: string;
  className?: string;
  title?: string;
  // Ícone de link externo ao lado do texto (só quando é link)
  comIcone?: boolean;
  // Botões de ação ("Abrir contrato") somem para quem não tem acesso, em vez de virar texto
  ocultarSemAcesso?: boolean;
  // Algo a fazer antes de abrir (ex.: fechar a janela da lista)
  antesDeAbrir?: () => void;
  children: React.ReactNode;
}> = ({ contratoId, className = '', title, comIcone, ocultarSemAcesso, antesDeAbrir, children }) => {
  const { podeOperarContrato, openContract } = useEstOS();

  if (!podeOperarContrato(contratoId)) {
    if (ocultarSemAcesso) return null;
    return (
      <span className={semCaraDeLink(className)} title={title}>
        {children}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        antesDeAbrir?.();
        openContract(contratoId);
      }}
      className={className}
      title={title}
    >
      {children}
      {comIcone && <ExternalLink className="w-3 h-3" />}
    </button>
  );
};
