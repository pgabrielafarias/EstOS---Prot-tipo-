import { useEffect } from 'react';
import { useEstOS } from '../../context/EstOSContext';

/**
 * D-137: registro aberto a partir de uma atividade. A tela rola até o item marcado com `data-registro` e o destaca
 * (`data-em-foco`, em index.css). `parte` é o que decide se o item está na tela, como a aba ou a página da lista.
 */
export function useRegistroEmFoco(parte?: unknown): void {
  const id = useEstOS().nav.registroEmFoco;
  useEffect(() => {
    const item = id ? document.querySelector(`[data-registro="${CSS.escape(id)}"]`) : null;
    if (!item) return;
    item.scrollIntoView({ block: 'center' });
    item.setAttribute('data-em-foco', '');
    return () => item.removeAttribute('data-em-foco');
  }, [id, parte]);
}
