import React from 'react';
import { Archive, FolderOpen } from 'lucide-react';
import { Cabecalho } from '../layout/Cabecalho';
import { EstadoVazio } from '../ui/EstadoVazio';

// Jurídico › Processos (Ativos e Encerrados). Nesta etapa só a área de acesso: os processos
// judiciais e administrativos ainda não têm campos, fluxos nem regras definidos no projeto,
// por isso a tela não lista, não cadastra e não traz dados de exemplo.
const AREAS = {
  ativos: {
    titulo: 'Processos ativos',
    descricao: 'Acompanhamento de processos judiciais e administrativos em andamento',
    vazio: 'Nenhum processo ativo',
    icone: FolderOpen,
  },
  encerrados: {
    titulo: 'Processos encerrados',
    descricao: 'Consulta e histórico de processos judiciais e administrativos finalizados',
    vazio: 'Nenhum processo encerrado',
    icone: Archive,
  },
} as const;

export const ProcessosView: React.FC<{ area: keyof typeof AREAS }> = ({ area }) => {
  const a = AREAS[area];
  return (
    <div className="entrada-em-cascata space-y-6">
      <Cabecalho titulo={a.titulo} descricao={a.descricao} />
      <EstadoVazio
        icone={a.icone}
        titulo={a.vazio}
        descricao="O cadastro e o acompanhamento de processos ainda não foram especificados no protótipo."
      />
    </div>
  );
};
