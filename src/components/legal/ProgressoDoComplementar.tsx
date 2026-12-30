import React from 'react';
import { ClipboardList } from 'lucide-react';
import { Contract } from '../../types/estos';
import { formatDateTimeBR } from '../../utils/formatters';
import { complementarPendente, progressoDoComplementar } from '../../utils/cadastroComplementar';
import { contratoDeSuprimentos } from '../../utils/validacaoDeMinuta';
import { Botao } from '../ui/Botao';
import { Selo } from '../ui/Selo';

interface ProgressoDoComplementarProps {
  contract: Contract;
  onAbrir: () => void;
  onVerPreCadastro: () => void;
}

// D-119: no registro do contrato de cliente em "Pendente de assinatura", o andamento do cadastro complementar, o que falta
// para o contrato ficar Vigente e a ação que abre a segunda etapa. D-128: também no contrato de Suprimentos.
export const ProgressoDoComplementar: React.FC<ProgressoDoComplementarProps> = ({ contract, onAbrir, onVerPreCadastro }) => {
  const pendente = complementarPendente(contract);
  const { total, feitos, faltando } = progressoDoComplementar(contract);
  const controle = contract.cadastroComplementar;
  const deSuprimentos = contratoDeSuprimentos(contract);
  return (
    <section
      className="bg-card border border-border rounded-3xl shadow-cartao p-5 space-y-3"
      aria-label="Cadastro complementar"
    >
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-sm font-semibold text-foreground">Cadastro complementar</h2>
        <Selo tom={!pendente ? 'bom' : controle?.situacao === 'Rascunho' ? 'marca' : 'atencao'}>
          {!pendente ? 'Concluído' : controle?.situacao === 'Rascunho' ? 'Em preenchimento' : 'Pendente'}
        </Selo>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <Botao variante="contorno" tamanho="pequeno" onClick={onVerPreCadastro}>
            {deSuprimentos ? 'Ver dados do cadastro' : 'Ver dados do pré-cadastro'}
          </Botao>
          <Botao variante={pendente ? 'principal' : 'contorno'} tamanho="pequeno" onClick={onAbrir}>
            <ClipboardList />
            {pendente ? 'Realizar cadastro complementar' : 'Atualizar dados definitivos'}
          </Botao>
        </div>
      </div>
      {pendente ? (
        <>
          <div className="flex items-center gap-3 text-xs">
            <div
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-primary/15"
              role="progressbar"
              aria-label="Progresso do cadastro complementar"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={feitos}
            >
              <div className="h-full rounded-full bg-primary" style={{ width: `${(feitos / total) * 100}%` }} />
            </div>
            <span className="font-medium text-foreground tabular-nums">
              {feitos} de {total} obrigatórios
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Ao concluir o cadastro, o contrato passa a Vigente.</span>{' '}
            {faltando.length > 0
              ? `Falta: ${faltando.map((r) => r.rotulo).join(' · ')}.`
              : deSuprimentos
              ? 'Vigência, renovação e reajuste estão preenchidos; falta conferir e concluir o cadastro complementar.'
              : 'As informações estão preenchidas; falta concluir o cadastro complementar.'}
          </p>
          {controle?.salvoEm && controle.situacao === 'Rascunho' && (
            <p className="text-xs text-muted-foreground">
              Rascunho salvo em {formatDateTimeBR(controle.salvoEm)} por {controle.salvoPor}.
            </p>
          )}
        </>
      ) : (
        <p className="text-xs text-muted-foreground">
          Concluído em {formatDateTimeBR(controle?.concluidoEm)} por {controle?.concluidoPor}. O contrato já pode avançar para
          Vigente.
        </p>
      )}
    </section>
  );
};
