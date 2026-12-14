import React, { useLayoutEffect, useState } from 'react';

// A pílula do menu e o traço da aba ativa deslizam de um item ao outro, como no
// estOS-base (lá com a biblioteca motion; aqui com uma transição de CSS). O
// indicador é um só, posicionado sobre o item marcado com `aria-current` dentro
// do contêiner, e acompanha o contêiner quando ele muda de tamanho ou rola.
export function useIndicadorQueDesliza(
  conteiner: React.RefObject<HTMLElement | null>,
  dependencias: React.DependencyList,
  seletor = '[aria-current="page"]'
): React.CSSProperties {
  const [estilo, setEstilo] = useState<React.CSSProperties>({ opacity: 0 });

  useLayoutEffect(() => {
    const el = conteiner.current;
    if (!el) return;
    let primeira = true;
    const medir = () => {
      const ativo = el.querySelector<HTMLElement>(seletor);
      if (!ativo || ativo.offsetParent === null) {
        setEstilo({ opacity: 0 });
        return;
      }
      const caixa = el.getBoundingClientRect();
      const alvo = ativo.getBoundingClientRect();
      setEstilo({
        opacity: 1,
        top: alvo.top - caixa.top + el.scrollTop,
        left: alvo.left - caixa.left + el.scrollLeft,
        width: alvo.width,
        height: alvo.height,
        // Na primeira medida o indicador aparece no lugar, sem deslizar de longe
        transitionDuration: primeira ? '0s' : undefined,
      });
      primeira = false;
    };
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    el.querySelectorAll('*').forEach((filho) => observador.observe(filho));
    return () => observador.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencias);

  return estilo;
}
