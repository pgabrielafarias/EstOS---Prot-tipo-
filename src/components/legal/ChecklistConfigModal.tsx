import React, { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { ClosureChecklistTemplateItem, ObligationDepartment } from '../../types/estos';
import { Modal } from '../ui/Modal';

interface ChecklistConfigModalProps {
  open: boolean;
  onClose: () => void;
}

export const ChecklistConfigModal: React.FC<ChecklistConfigModalProps> = ({ open, onClose }) => {
  const { checklistTemplate, saveChecklistTemplateItem, deleteChecklistTemplateItem } = useEstOS();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [descricao, setDescricao] = useState('');
  const [obrigatorio, setObrigatorio] = useState(true);
  const [ativo, setAtivo] = useState(true);
  const [departamento, setDepartamento] = useState<ObligationDepartment>('Jurídico');

  const startEdit = (item: ClosureChecklistTemplateItem) => {
    setEditingId(item.id);
    setDescricao(item.descricao);
    setObrigatorio(item.obrigatorio);
    setAtivo(item.ativo);
    setDepartamento(item.departamentoSugerido);
  };

  const resetForm = () => {
    setEditingId(null);
    setDescricao('');
    setObrigatorio(true);
    setAtivo(true);
    setDepartamento('Jurídico');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!descricao.trim()) return;
    saveChecklistTemplateItem({
      id: editingId || undefined,
      descricao: descricao.trim(),
      obrigatorio,
      ativo,
      departamentoSugerido: departamento,
    });
    resetForm();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Configurar Checklist Parametrizável de Encerramento"
      subtitle="Definição pelo Jurídico dos itens obrigatórios, opcionais e ativos para novos encerramentos"
      size="xl"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-white bg-[#1B56B5] rounded-md hover:bg-[#164796]"
        >
          Concluir configuração
        </button>
      }
    >
      <div className="space-y-5">
        {/* Form add/edit */}
        <form
          onSubmit={handleSave}
          className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-3"
        >
          <div className="text-xs font-semibold text-slate-700">
            {editingId ? 'Editar item do checklist' : 'Cadastrar novo item de verificação'}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <label className="md:col-span-6 block">
              <span className="text-[11px] font-medium text-slate-600">Descrição da verificação *</span>
              <input
                type="text"
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Ex.: Verificar devolução de equipamentos em comodato"
                className="mt-1 w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded"
                required
              />
            </label>
            <label className="md:col-span-3 block">
              <span className="text-[11px] font-medium text-slate-600">Área sugerida</span>
              <select
                value={departamento}
                onChange={(e) => setDepartamento(e.target.value as ObligationDepartment)}
                className="mt-1 w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded"
              >
                <option value="Jurídico">Jurídico</option>
                <option value="Financeiro">Financeiro</option>
                <option value="Engenharia">Engenharia</option>
                <option value="Operações">Operações</option>
                <option value="Comercial">Comercial</option>
              </select>
            </label>
            <div className="md:col-span-3 flex items-center gap-3 pb-1.5">
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={obrigatorio}
                  onChange={(e) => setObrigatorio(e.target.checked)}
                />
                <span>Obrigatório</span>
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ativo}
                  onChange={(e) => setAtivo(e.target.checked)}
                />
                <span>Ativo</span>
              </label>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-300 rounded"
              >
                Cancelar edição
              </button>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#1B56B5] rounded hover:bg-[#164796]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{editingId ? 'Salvar item' : 'Adicionar ao checklist'}</span>
            </button>
          </div>
        </form>

        {/* List */}
        <div className="border border-slate-200 rounded-md overflow-hidden">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-3">Verificação</th>
                <th className="py-2.5 px-3">Área</th>
                <th className="py-2.5 px-3">Regra</th>
                <th className="py-2.5 px-3">Estado</th>
                <th className="py-2.5 px-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {checklistTemplate.map((item) => (
                <tr key={item.id} className={!item.ativo ? 'bg-slate-50 opacity-60' : ''}>
                  <td className="py-2.5 px-3 font-medium text-slate-900">{item.descricao}</td>
                  <td className="py-2.5 px-3 text-xs text-slate-600">{item.departamentoSugerido}</td>
                  <td className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() =>
                        saveChecklistTemplateItem({ ...item, obrigatorio: !item.obrigatorio })
                      }
                      className={`text-xs font-medium px-2 py-0.5 rounded border ${
                        item.obrigatorio
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {item.obrigatorio ? 'Obrigatório' : 'Opcional'}
                    </button>
                  </td>
                  <td className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => saveChecklistTemplateItem({ ...item, ativo: !item.ativo })}
                      className={`text-xs font-medium px-2 py-0.5 rounded border ${
                        item.ativo
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}
                    >
                      {item.ativo ? 'Ativo' : 'Desativado'}
                    </button>
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="text-slate-500 hover:text-[#1B56B5] p-1"
                      title="Editar"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteChecklistTemplateItem(item.id)}
                      className="text-slate-400 hover:text-red-600 p-1 ml-1"
                      title="Excluir"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Modal>
  );
};
