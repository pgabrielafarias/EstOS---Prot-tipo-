import React from 'react';

// O logo do PRODUTO (e não o do grupo), em branco, sobre o azul do menu; e o brasão
// sozinho, para o menu recolhido. Arquivos oficiais copiados do estOS-base
// (`public/logo-estos-branco.svg` e `public/brasao-estos-branco.png`).

export const LogoEstos: React.FC<{ className?: string }> = ({ className = 'w-48' }) => (
  <img src="/logo-estos-branco.svg" alt="estOS" width={1909} height={534} className={`block h-auto ${className}`} />
);

export const BrasaoEstos: React.FC<{ className?: string }> = ({ className = 'h-8 w-auto' }) => (
  <img src="/brasao-estos-branco.png" alt="estOS" width={798} height={649} className={`block ${className}`} />
);
