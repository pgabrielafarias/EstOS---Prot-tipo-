import React, { createContext, useContext, useEffect, useState } from 'react';

// Estado da moldura do estOS: o tema claro ou escuro (botão do cabeçalho, como no
// estOS-base). A escolha vale para o sistema inteiro e fica guardada no navegador;
// o `index.html` já aplica o tema guardado antes de desenhar a página.
const CHAVE = 'estos-tema';

export type Tema = 'claro' | 'escuro';

interface MolduraState {
  tema: Tema;
  alternarTema: () => void;
}

const MolduraContext = createContext<MolduraState>({ tema: 'claro', alternarTema: () => {} });

export const MolduraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [tema, setTema] = useState<Tema>(() =>
    document.documentElement.classList.contains('dark') ? 'escuro' : 'claro'
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', tema === 'escuro');
    try {
      localStorage.setItem(CHAVE, tema);
    } catch {
      /* sem armazenamento: segue só na sessão */
    }
  }, [tema]);

  return (
    <MolduraContext.Provider
      value={{ tema, alternarTema: () => setTema((t) => (t === 'escuro' ? 'claro' : 'escuro')) }}
    >
      {children}
    </MolduraContext.Provider>
  );
};

export const useMoldura = () => useContext(MolduraContext);
