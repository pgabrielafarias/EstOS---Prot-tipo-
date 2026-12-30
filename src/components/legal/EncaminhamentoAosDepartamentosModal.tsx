import React, { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { ObligationDepartment } from '../../types/estos';
import {
  ErrosDaComunicacao,
  identificacaoDoContrato,
  instrumentoParaEncaminhar,
} from '../../utils/encaminhamentoAosDepartamentos';
import { DEPARTAMENTOS_DO_ESTOS } from '../../utils/pendenciasDoContrato';
import { Botao } from '../ui/Botao';
import { Modal } from '../ui/Modal';
import { Dados } from './BlocosDaDemanda';

// D-130: formulário único de encaminhamento das informações aos departamentos, para termo aditivo e apostilamento. Fica na
// moldura do EstOS e abre pelo contexto: sozinho, depois da assinatura do termo ou do cadastro das alterações, ou pelo
// botão do instrumento enquanto o envio estiver pendente.
export const EncaminhamentoAosDepartamentosModal: React.FC = () => {
  const {
    contracts,
    adjustments,
    instrumentoEmEncaminhamento: alvo,
    fecharEncaminhamentoAosDepartamentos,
    enviarEncaminhamentoAosDepartamentos,
  } = useEstOS();
  const [descricao, setDescricao] = useState('');
  const [departamentos, setDepartamentos] = useState<ObligationDepartment[]>([]);
  const [erros, setErros] = useState<ErrosDaComunicacao>({});

  useEffect(() => {
    setDescricao('');
    setDepartamentos([]);
    setErros({});
  }, [alvo?.id]);

  const contrato = alvo ? contracts.find((c) => c.id === alvo.contratoId) : undefined;
  const instrumento = alvo && contrato ? instrumentoParaEncaminhar(contrato, alvo, adjustments) : undefined;
  if (!alvo || !contrato || !instrumento) return null;
  const identificacao = identificacaoDoContrato(contrato);

  const alternar = (d: ObligationDepartment) => {
    // Na ordem da lista, seja qual for a ordem dos cliques
    setDepartamentos((atual) =>
      DEPARTAMENTOS_DO_ESTOS.filter((x) => (x === d ? !atual.includes(d) : atual.includes(x)))
    );
    setErros((atual) => ({ ...atual, departamentos: undefined }));
  };

  return (
    <Modal
      open
      onClose={fecharEncaminhamentoAosDepartamentos}
      title="Encaminhamento de informações aos departamentos"
      subtitle={`${identificacao.numeroDoContrato} · ${instrumento.instrumento}`}
      size="lg"
      footer={
        <>
          <Botao variante="contorno" onClick={fecharEncaminhamentoAosDepartamentos}>
            Fechar sem enviar
          </Botao>
          <Botao variante="principal" onClick={() => setErros(enviarEncaminhamentoAosDepartamentos({ descricao, departamentos }) ?? {})}>
            <Send />
            Enviar encaminhamento
          </Botao>
        </>
      }
    >
      <div className="space-y-5 text-xs">
        <p className="text-muted-foreground">
          {alvo.forma === 'Apostilamento'
            ? 'As alterações já estão no contrato. O apostilamento continua em Atualização pendente até o envio, que o conclui.'
            : 'O termo aditivo continua Assinado. O envio é obrigatório e fica pendente no contrato até ser feito.'}
        </p>
        <section aria-label="Identificação" className="rounded-2xl border border-border bg-muted/40 p-4">
          <Dados
            itens={[
              [identificacao.tipoParte === 'Cliente' ? 'Cliente' : 'Fornecedor', identificacao.parte],
              ['Identificação do contrato', identificacao.tituloDoContrato],
              ['Número do contrato', <span className="font-mono">{identificacao.numeroDoContrato}</span>],
              ['Tipo de formalização', `${alvo.forma} · ${instrumento.instrumento}`],
            ]}
          />
          {instrumento.alteracoes && (
            <p className="mt-3 border-t border-border pt-3 break-words text-muted-foreground">
              Alterações aplicadas ao contrato: {instrumento.alteracoes}
            </p>
          )}
        </section>
        <label className="block">
          <span className="font-medium text-foreground">Descrição das alterações e informações aos departamentos *</span>
          <textarea
            value={descricao}
            onChange={(e) => {
              setDescricao(e.target.value);
              setErros((atual) => ({ ...atual, descricao: undefined }));
            }}
            rows={8}
            aria-invalid={Boolean(erros.descricao)}
            aria-describedby={erros.descricao ? 'erro-da-descricao' : undefined}
            className={`mt-1 w-full resize-y rounded-xl border bg-card px-3 py-2 text-sm leading-relaxed ${
              erros.descricao ? 'border-urgente' : 'border-input'
            }`}
          />
          {erros.descricao && (
            <span id="erro-da-descricao" className="mt-1 block text-urgente-forte" role="alert">
              {erros.descricao}
            </span>
          )}
        </label>
        <fieldset aria-describedby={erros.departamentos ? 'erro-dos-departamentos' : undefined}>
          <legend className="font-medium text-foreground">
            Departamentos destinatários *
            {departamentos.length > 0 && (
              <span className="font-normal text-muted-foreground">
                {' '}
                · {departamentos.length} {departamentos.length === 1 ? 'selecionado' : 'selecionados'}
              </span>
            )}
          </legend>
          <div className="mt-2 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:grid-cols-3">
            {DEPARTAMENTOS_DO_ESTOS.map((d) => {
              const marcado = departamentos.includes(d);
              return (
                <label
                  key={d}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 transition focus-within:ring-4 focus-within:ring-primary/25 ${
                    marcado
                      ? 'border-primary bg-primary/5 font-medium text-foreground'
                      : `bg-card text-foreground hover:border-primary/50 ${erros.departamentos ? 'border-urgente' : 'border-border'}`
                  }`}
                >
                  <input type="checkbox" checked={marcado} onChange={() => alternar(d)} className="accent-primary" />
                  {d}
                </label>
              );
            })}
          </div>
          {erros.departamentos && (
            <p id="erro-dos-departamentos" className="mt-1.5 text-urgente-forte" role="alert">
              {erros.departamentos}
            </p>
          )}
        </fieldset>
        {erros.geral && (
          <div className="rounded-xl border border-urgente/30 bg-urgente-suave p-3 text-urgente-forte" role="alert">
            {erros.geral}
          </div>
        )}
      </div>
    </Modal>
  );
};
