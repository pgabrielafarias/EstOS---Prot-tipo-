import React from 'react';
import { Lock } from 'lucide-react';
import { Cabecalho } from '../layout/Cabecalho';
import { EstadoVazio } from './EstadoVazio';

// Tela de outro departamento: o cabeçalho continua e o conteúdo dá lugar ao aviso (D-120; D-123 usa também em Suprimentos).
export const AcessoRestrito: React.FC<{ tela: string; area: string; descricao: string; acao?: React.ReactNode }> = ({
  tela,
  area,
  descricao,
  acao,
}) => (
  <div className="entrada-em-cascata space-y-6">
    <Cabecalho titulo={tela} descricao={`Área do departamento ${area}`} />
    <EstadoVazio
      icone={Lock}
      titulo={`Acesso restrito ${area === 'Jurídico' ? 'ao' : 'a'} ${area}`}
      descricao={descricao}
      acao={acao}
    />
  </div>
);
