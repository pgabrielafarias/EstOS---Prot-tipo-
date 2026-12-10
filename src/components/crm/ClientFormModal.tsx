import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Client, ContactPerson, EntityStatus } from '../../types/estos';
import { Modal } from '../ui/Modal';

interface ClientFormModalProps {
  open: boolean;
  onClose: () => void;
  editingClient?: Client | null;
}

export const ClientFormModal: React.FC<ClientFormModalProps> = ({
  open,
  onClose,
  editingClient,
}) => {
  const { saveClient, suppliers } = useEstOS();
  const [razaoSocial, setRazaoSocial] = useState('');
  const [nomeFantasia, setNomeFantasia] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [segmento, setSegmento] = useState('');
  const [endereco, setEndereco] = useState('');
  const [cidadeUf, setCidadeUf] = useState('');
  const [situacao, setSituacao] = useState<EntityStatus>('Ativo');
  const [tambemFornecedorId, setTambemFornecedorId] = useState<string>('');
  const [contatos, setContatos] = useState<ContactPerson[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingClient) {
      setRazaoSocial(editingClient.razaoSocial);
      setNomeFantasia(editingClient.nomeFantasia);
      setCnpj(editingClient.cnpj);
      setSegmento(editingClient.segmento);
      setEndereco(editingClient.endereco);
      setCidadeUf(editingClient.cidadeUf);
      setSituacao(editingClient.situacao);
      setTambemFornecedorId(editingClient.tambemFornecedorId || '');
      setContatos(
        editingClient.contatos.length > 0
          ? editingClient.contatos
          : [{ id: 'c-new', nome: '', cargo: '', email: '', telefone: '', principal: true }]
      );
    } else {
      setRazaoSocial('');
      setNomeFantasia('');
      setCnpj('');
      setSegmento('');
      setEndereco('');
      setCidadeUf('');
      setSituacao('Ativo');
      setTambemFornecedorId('');
      setContatos([{ id: 'c-new-1', nome: '', cargo: '', email: '', telefone: '', principal: true }]);
    }
  }, [open, editingClient]);

  const handleAddContact = () => {
    setContatos((prev) => [
      ...prev,
      { id: `c-${Date.now()}`, nome: '', cargo: '', email: '', telefone: '', principal: false },
    ]);
  };

  const handleContactChange = (idx: number, field: keyof ContactPerson, value: string | boolean) => {
    setContatos((prev) =>
      prev.map((c, i) => {
        if (field === 'principal' && value === true) {
          return { ...c, principal: i === idx };
        }
        return i === idx ? { ...c, [field]: value } : c;
      })
    );
  };

  const handleRemoveContact = (idx: number) => {
    if (contatos.length <= 1) return;
    setContatos((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!razaoSocial.trim() || !cnpj.trim()) {
      setError('Informe ao menos a Razão Social e o CNPJ do cliente.');
      return;
    }
    const cleanContacts = contatos.filter((c) => c.nome.trim() !== '');
    if (cleanContacts.length === 0) {
      setError('Informe ao menos um contato principal.');
      return;
    }
    saveClient({
      id: editingClient?.id,
      razaoSocial: razaoSocial.trim(),
      nomeFantasia: nomeFantasia.trim() || razaoSocial.trim(),
      cnpj: cnpj.trim(),
      segmento: segmento.trim() || 'Geral',
      endereco: endereco.trim(),
      cidadeUf: cidadeUf.trim(),
      situacao,
      tambemFornecedorId: tambemFornecedorId || undefined,
      contatos: cleanContacts,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingClient ? 'Editar Cliente' : 'Novo Cadastro de Cliente'}
      subtitle="Cadastro central compartilhado entre CRM e Jurídico"
      size="xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="client-form"
            className="px-4 py-2 text-sm font-medium text-white bg-[#1B56B5] rounded-md hover:bg-[#164796]"
          >
            {editingClient ? 'Salvar alterações' : 'Cadastrar cliente'}
          </button>
        </>
      }
    >
      <form id="client-form" onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-700">Razão Social *</span>
            <input
              type="text"
              value={razaoSocial}
              onChange={(e) => setRazaoSocial(e.target.value)}
              placeholder="Ex.: Logística Portuária Atlântico Ltda."
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              required
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-700">Nome Fantasia</span>
            <input
              type="text"
              value={nomeFantasia}
              onChange={(e) => setNomeFantasia(e.target.value)}
              placeholder="Ex.: Atlântico Portuária"
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-700">CNPJ *</span>
            <input
              type="text"
              value={cnpj}
              onChange={(e) => setCnpj(e.target.value)}
              placeholder="00.000.000/0001-00"
              className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              required
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-700">Segmento</span>
            <input
              type="text"
              value={segmento}
              onChange={(e) => setSegmento(e.target.value)}
              placeholder="Ex.: Operações Portuárias"
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-700">Endereço</span>
            <input
              type="text"
              value={endereco}
              onChange={(e) => setEndereco(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Cidade / UF</span>
              <input
                type="text"
                value={cidadeUf}
                onChange={(e) => setCidadeUf(e.target.value)}
                placeholder="Santos / SP"
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Situação</span>
              <select
                value={situacao}
                onChange={(e) => setSituacao(e.target.value as EntityStatus)}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              >
                <option value="Ativo">Ativo</option>
                <option value="Em prospecção">Em prospecção</option>
                <option value="Inativo">Inativo</option>
              </select>
            </label>
          </div>
        </div>

        <label className="block">
          <span className="text-xs font-medium text-slate-700">
            Vínculo como Fornecedor (opcional — quando a empresa também fornece para o EstOS)
          </span>
          <select
            value={tambemFornecedorId}
            onChange={(e) => setTambemFornecedorId(e.target.value)}
            className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          >
            <option value="">Não possui perfil de fornecedor vinculado</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.razaoSocial} ({s.cnpj})
              </option>
            ))}
          </select>
        </label>

        <div className="pt-2 border-t border-slate-200">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-900">Contatos do Cliente</h3>
            <button
              type="button"
              onClick={handleAddContact}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B56B5] hover:text-[#164796]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Adicionar contato</span>
            </button>
          </div>
          <div className="space-y-3">
            {contatos.map((c, idx) => (
              <div
                key={c.id}
                className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end p-3 bg-slate-50 border border-slate-200 rounded-md"
              >
                <label className="md:col-span-3 block">
                  <span className="text-[11px] font-medium text-slate-600">Nome *</span>
                  <input
                    type="text"
                    value={c.nome}
                    onChange={(e) => handleContactChange(idx, 'nome', e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded"
                  />
                </label>
                <label className="md:col-span-2 block">
                  <span className="text-[11px] font-medium text-slate-600">Cargo</span>
                  <input
                    type="text"
                    value={c.cargo}
                    onChange={(e) => handleContactChange(idx, 'cargo', e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded"
                  />
                </label>
                <label className="md:col-span-3 block">
                  <span className="text-[11px] font-medium text-slate-600">E-mail</span>
                  <input
                    type="email"
                    value={c.email}
                    onChange={(e) => handleContactChange(idx, 'email', e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded"
                  />
                </label>
                <label className="md:col-span-2 block">
                  <span className="text-[11px] font-medium text-slate-600">Telefone</span>
                  <input
                    type="text"
                    value={c.telefone}
                    onChange={(e) => handleContactChange(idx, 'telefone', e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded"
                  />
                </label>
                <div className="md:col-span-2 flex items-center justify-between gap-2 pb-1">
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="contato-principal"
                      checked={c.principal}
                      onChange={() => handleContactChange(idx, 'principal', true)}
                    />
                    <span>Principal</span>
                  </label>
                  {contatos.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveContact(idx)}
                      className="text-slate-400 hover:text-red-600 p-1"
                      title="Remover contato"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </form>
    </Modal>
  );
};
