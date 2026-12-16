import React, { useState } from 'react';
import { Search, Trash2, UserPlus, X } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Client, SignatarioIndicado } from '../../types/estos';
import { cpfIncompleto, formatarCpf, signatarioDoContato } from '../../utils/signatarios';
import { TabelaDeSignatarios } from '../ui/TabelaDeSignatarios';

// Seção "Signatários do cliente" do formulário da proposta: o Comercial indica, entre os contatos
// do cliente da proposta, quem assina o contrato. Contato novo entra na base do próprio cliente.

interface SignatariosDaPropostaProps {
  cliente: Client | undefined;
  signatarios: SignatarioIndicado[];
  onChange: (lista: SignatarioIndicado[]) => void;
  aviso?: string;
}

const CONTATO_VAZIO = { nome: '', cpf: '', cargo: '', email: '', telefone: '' };

const campo = 'mt-1 w-full px-2.5 py-1.5 text-sm bg-card border border-input rounded-lg';

export const SignatariosDaProposta: React.FC<SignatariosDaPropostaProps> = ({
  cliente,
  signatarios,
  onChange,
  aviso,
}) => {
  const { addClientContact } = useEstOS();
  const [busca, setBusca] = useState('');
  const [listaAberta, setListaAberta] = useState(false);
  const [novoAberto, setNovoAberto] = useState(false);
  const [novo, setNovo] = useState(CONTATO_VAZIO);
  const [erroNovo, setErroNovo] = useState('');

  const selecionados = new Set(signatarios.map((s) => s.contatoId));
  const disponiveis = (cliente?.contatos || []).filter((c) => !selecionados.has(c.id));
  const termo = busca.trim().toLowerCase();
  const encontrados = termo
    ? disponiveis.filter((c) =>
        [c.nome, c.cargo, c.email, c.cpf || ''].some((v) => v.toLowerCase().includes(termo))
      )
    : disponiveis;

  const adicionar = (contatoId: string) => {
    const contato = cliente?.contatos.find((c) => c.id === contatoId);
    if (!contato || selecionados.has(contatoId)) return;
    onChange([...signatarios, signatarioDoContato(contato)]);
    setBusca('');
    setListaAberta(false);
  };

  const substituir = (indice: number, contatoId: string) => {
    const contato = cliente?.contatos.find((c) => c.id === contatoId);
    if (!contato) return;
    onChange(signatarios.map((s, i) => (i === indice ? signatarioDoContato(contato) : s)));
  };

  const remover = (indice: number) => onChange(signatarios.filter((_, i) => i !== indice));

  const fecharNovo = () => {
    setNovoAberto(false);
    setNovo(CONTATO_VAZIO);
    setErroNovo('');
  };

  const salvarNovo = () => {
    if (!cliente) return;
    if (!novo.nome.trim()) {
      setErroNovo('Informe o nome do contato.');
      return;
    }
    if (cpfIncompleto(novo.cpf)) {
      setErroNovo('CPF incompleto: informe os 11 dígitos ou deixe em branco.');
      return;
    }
    const resultado = addClientContact(cliente.id, novo);
    if (!resultado.ok) {
      setErroNovo(resultado.motivo || 'Não foi possível cadastrar o contato.');
      return;
    }
    fecharNovo();
  };

  // Enter nos campos do contato novo não envia o formulário da proposta
  const segurarEnter = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      salvarNovo();
    }
  };

  return (
    <section className="space-y-3">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground border-b border-border pb-1.5">
        Signatários do cliente
      </h3>
      <p className="text-xs text-muted-foreground">
        {cliente
          ? `Representantes de ${cliente.razaoSocial} que assinam o contrato, escolhidos entre os contatos do cliente. Seguem ao Jurídico com a proposta aprovada, para conferência.`
          : 'Selecione o cliente da proposta para indicar os signatários.'}
      </p>
      {aviso && (
        <div className="p-2.5 text-xs text-atencao-forte bg-atencao-suave border border-atencao/25 rounded-lg">{aviso}</div>
      )}

      {cliente && (
        <div className="flex flex-wrap items-start gap-2">
          <div className="relative flex-1 min-w-[16rem]">
            <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value);
                setListaAberta(true);
              }}
              onFocus={() => setListaAberta(true)}
              onClick={() => setListaAberta(true)}
              onBlur={() => setListaAberta(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (encontrados.length === 1) adicionar(encontrados[0].id);
                }
                // Esc com a lista aberta fecha só a lista, não a janela da proposta
                if (e.key === 'Escape' && listaAberta) {
                  e.stopPropagation();
                  setListaAberta(false);
                }
              }}
              placeholder={
                disponiveis.length > 0
                  ? 'Buscar contato do cliente por nome, cargo, e-mail ou CPF...'
                  : 'Todos os contatos do cliente já foram selecionados'
              }
              aria-label="Selecionar contato como signatário"
              className="w-full pl-8 pr-3 h-10 text-sm bg-card border border-input rounded-xl"
            />
            {listaAberta && disponiveis.length > 0 && (
              <ul className="absolute z-20 mt-1 w-full max-h-56 overflow-y-auto bg-card border border-border rounded-xl shadow-cartao-alta py-1">
                {encontrados.length === 0 ? (
                  <li className="px-3 py-2 text-xs text-muted-foreground">Nenhum contato encontrado.</li>
                ) : (
                  encontrados.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        // mousedown: seleciona antes de o campo perder o foco
                        onMouseDown={(e) => {
                          e.preventDefault();
                          adicionar(c.id);
                        }}
                        className="w-full text-left px-3 py-1.5 hover:bg-muted"
                      >
                        <div className="text-sm text-foreground">{c.nome}</div>
                        <div className="text-xs text-muted-foreground">
                          {[c.cargo, c.email, c.cpf].filter(Boolean).join(' · ') || 'Sem dados complementares'}
                        </div>
                      </button>
                    </li>
                  ))
                )}
              </ul>
            )}
          </div>
          <button
            type="button"
            onClick={() => (novoAberto ? fecharNovo() : setNovoAberto(true))}
            className="inline-flex items-center gap-1.5 h-10 px-3 text-xs font-medium text-primary bg-card border border-border rounded-xl hover:bg-muted"
          >
            <UserPlus className="w-4 h-4" />
            <span>Cadastrar novo contato</span>
          </button>
        </div>
      )}

      {cliente && novoAberto && (
        <div className="p-3 bg-muted/50 border border-border rounded-lg space-y-2.5" onKeyDown={segurarEnter}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground">
              Novo contato de {cliente.razaoSocial}
            </span>
            <button
              type="button"
              onClick={fecharNovo}
              className="text-muted-foreground hover:text-foreground p-1"
              title="Fechar sem cadastrar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
            <label className="md:col-span-3 block">
              <span className="text-xs font-medium text-muted-foreground">Nome *</span>
              <input
                type="text"
                value={novo.nome}
                onChange={(e) => setNovo({ ...novo, nome: e.target.value })}
                className={campo}
              />
            </label>
            <label className="md:col-span-2 block">
              <span className="text-xs font-medium text-muted-foreground">CPF</span>
              <input
                type="text"
                inputMode="numeric"
                value={novo.cpf}
                onChange={(e) => setNovo({ ...novo, cpf: formatarCpf(e.target.value) })}
                placeholder="000.000.000-00"
                className={`${campo} font-mono`}
              />
            </label>
            <label className="md:col-span-2 block">
              <span className="text-xs font-medium text-muted-foreground">Cargo</span>
              <input
                type="text"
                value={novo.cargo}
                onChange={(e) => setNovo({ ...novo, cargo: e.target.value })}
                className={campo}
              />
            </label>
            <label className="md:col-span-3 block">
              <span className="text-xs font-medium text-muted-foreground">E-mail</span>
              <input
                type="email"
                value={novo.email}
                onChange={(e) => setNovo({ ...novo, email: e.target.value })}
                className={campo}
              />
            </label>
            <label className="md:col-span-2 block">
              <span className="text-xs font-medium text-muted-foreground">Telefone</span>
              <input
                type="text"
                value={novo.telefone}
                onChange={(e) => setNovo({ ...novo, telefone: e.target.value })}
                className={campo}
              />
            </label>
          </div>
          {erroNovo && <div className="text-xs text-urgente-forte">{erroNovo}</div>}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              O contato entra no cadastro do cliente e fica disponível para esta e para as próximas propostas.
            </span>
            <button
              type="button"
              onClick={salvarNovo}
              className="h-8 px-3 text-xs font-semibold text-primary-foreground bg-primary rounded-lg hover:brightness-110"
            >
              Salvar contato no cliente
            </button>
          </div>
        </div>
      )}

      {signatarios.length === 0 ? (
        cliente && (
          <div className="p-3 text-xs text-muted-foreground bg-muted/30 border border-dashed border-border rounded-lg">
            Nenhum signatário indicado.
          </div>
        )
      ) : (
        <TabelaDeSignatarios
          signatarios={signatarios}
          acoes={(s, i) => (
            <>
              {disponiveis.length > 0 && (
                <select
                  value=""
                  onChange={(e) => substituir(i, e.target.value)}
                  className="h-7 px-1.5 text-xs bg-card border border-input rounded-md"
                  aria-label={`Substituir ${s.nome}`}
                >
                  <option value="">Substituir por…</option>
                  {disponiveis.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={() => remover(i)}
                className="text-muted-foreground/70 hover:text-urgente p-1"
                title={`Remover ${s.nome}`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        />
      )}
    </section>
  );
};
