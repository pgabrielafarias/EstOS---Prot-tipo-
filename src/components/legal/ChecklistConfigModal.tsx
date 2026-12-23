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
          className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded-xl hover:bg-primary/90"
        >
          Concluir configuração
        </button>
      }
    >
      <div className="space-y-5">
        {/* Form add/edit */}
        <form
          onSubmit={handleSave}
          className="p-4 bg-muted/50 border border-border rounded-lg space-y-3"
        >
          <div className="text-xs font-semibold text-foreground">
            {editingId ? 'Editar item do checklist' : 'Cadastrar novo item de verificação'}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <label className="md:col-span-6 block">
              <span className="text-xs font-medium text-muted-foreground">Descrição da verificação *</span>
              <input
                type="text"
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Ex.: Verificar devolução de equipamentos em comodato"
                className="mt-1 w-full px-3 py-1.5 text-sm bg-card border border-input rounded-lg"
                required
              />
            </label>
            <label className="md:col-span-3 block">
              <span className="text-xs font-medium text-muted-foreground">Área sugerida</span>
              <select
                value={departamento}
                onChange={(e) => setDepartamento(e.target.value as ObligationDepartment)}
                className="mt-1 w-full px-2.5 py-1.5 text-sm bg-card border border-input rounded-lg"
              >
                <option value="Jurídico">Jurídico</option>
                <option value="Financeiro">Financeiro</option>
                <option value="Engenharia">Engenharia</option>
                <option value="Operações">Operações</option>
                <option value="Comercial">Comercial</option>
                <option value="Suprimentos">Suprimentos</option>
                <option value="Controladoria">Controladoria</option>
              </select>
            </label>
            <div className="md:col-span-3 flex items-center gap-3 pb-1.5">
              <label className="inline-flex items-center gap-1.5 text-xs text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={obrigatorio}
                  onChange={(e) => setObrigatorio(e.target.checked)}
                />
                <span>Obrigatório</span>
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs text-foreground cursor-pointer">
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
                className="px-3 py-1.5 text-xs font-medium text-muted-foreground bg-card border border-input rounded-lg"
              >
                Cancelar edição
              </button>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-primary-foreground bg-primary rounded-lg hover:bg-primary/90"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{editingId ? 'Salvar item' : 'Adicionar ao checklist'}</span>
            </button>
          </div>
        </form>

        {/* List */}
        <div className="border border-border rounded-lg overflow-hidden">
          <table className="tabela w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                <th className="py-2.5 px-3">Verificação</th>
                <th className="py-2.5 px-3">Área</th>
                <th className="py-2.5 px-3">Regra</th>
                <th className="py-2.5 px-3">Estado</th>
                <th className="py-2.5 px-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {checklistTemplate.map((item) => (
                <tr key={item.id} className={!item.ativo ? 'bg-muted/50 opacity-60' : ''}>
                  <td className="py-2.5 px-3 font-medium text-foreground">{item.descricao}</td>
                  <td className="py-2.5 px-3 text-xs text-muted-foreground">{item.departamentoSugerido}</td>
                  <td className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() =>
                        saveChecklistTemplateItem({ ...item, obrigatorio: !item.obrigatorio })
                      }
                      className={`text-xs font-medium px-2 py-0.5 rounded-lg border ${
                        item.obrigatorio
                          ? 'bg-atencao-suave text-atencao-forte border-atencao/30'
                          : 'bg-muted text-muted-foreground border-border'
                      }`}
                    >
                      {item.obrigatorio ? 'Obrigatório' : 'Opcional'}
                    </button>
                  </td>
                  <td className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => saveChecklistTemplateItem({ ...item, ativo: !item.ativo })}
                      className={`text-xs font-medium px-2 py-0.5 rounded-lg border ${
                        item.ativo
                          ? 'bg-bom-suave text-bom-forte border-bom/25'
                          : 'bg-muted text-muted-foreground border-border'
                      }`}
                    >
                      {item.ativo ? 'Ativo' : 'Desativado'}
                    </button>
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="text-muted-foreground hover:text-primary p-1"
                      title="Editar"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteChecklistTemplateItem(item.id)}
                      className="text-muted-foreground/70 hover:text-urgente p-1 ml-1"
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
