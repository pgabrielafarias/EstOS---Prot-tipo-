import React, { useState } from 'react';
import { Pencil, Truck, Users } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { formatCurrency, formatDateBR, formatDateTimeBR } from '../../utils/formatters';
import { SituacaoDoContrato } from '../legal/SituacaoDoContrato';
import { StatusBadge } from '../ui/StatusBadge';
import { Botao } from '../ui/Botao';
import { Cabecalho } from '../layout/Cabecalho';
import { SupplierFormModal } from './SupplierFormModal';
import { LinkDoContrato } from '../legal/LinkDoContrato';

export const SupplierDetailView: React.FC<{ supplierId: string }> = ({ supplierId }) => {
  const { suppliers, contracts, navigateTo, openClient, podeOperarSuprimentos } = useEstOS();
  const supplier = suppliers.find((s) => s.id === supplierId);
  const [editOpen, setEditOpen] = useState(false);

  if (!supplier) {
    return (
      <div className="bg-card border border-border rounded-3xl shadow-cartao p-8 text-center">
        <p className="text-sm text-muted-foreground">Fornecedor não encontrado.</p>
        <button
          type="button"
          onClick={() => navigateTo('crm-fornecedores')}
          className="mt-3 text-sm font-medium text-primary hover:underline"
        >
          Voltar para lista de fornecedores
        </button>
      </div>
    );
  }

  const supplierContracts = contracts.filter((c) => c.fornecedorId === supplier.id);

  return (
    <div className="entrada-em-cascata space-y-6">
      <Cabecalho
        voltar={{
          rotulo: 'Fornecedores',
          aoVoltar: () => navigateTo('crm-fornecedores'),
        }}
        titulo={supplier.razaoSocial}
        aoLadoDoTitulo={<StatusBadge status={supplier.situacao} />}
        descricao={
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>{supplier.nomeFantasia}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{supplier.cnpj}</span>
            <span aria-hidden="true">·</span>
            <span>{supplier.categoria}</span>
            {supplier.tambemClienteId && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => openClient(supplier.tambemClienteId!)}
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  <Users className="size-3.5" />
                  <span>Abrir perfil como Cliente</span>
                </button>
              </>
            )}
          </div>
        }
        acoes={
          <Botao variante="contorno" onClick={() => setEditOpen(true)}>
            <Pencil />
            <span>Editar cadastro</span>
          </Botao>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-card border border-border rounded-3xl shadow-cartao p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Truck className="w-4 h-4 text-muted-foreground" />
            <h2>Dados cadastrais</h2>
          </div>
          <dl className="space-y-2.5 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">Razão social</dt>
              <dd className="font-medium text-foreground">{supplier.razaoSocial}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">CNPJ</dt>
              <dd className="font-mono text-xs text-foreground">{supplier.cnpj}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Categoria</dt>
              <dd className="text-foreground">{supplier.categoria}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Endereço</dt>
              <dd className="text-foreground">
                {supplier.endereco || '—'} {supplier.cidadeUf ? `— ${supplier.cidadeUf}` : ''}
              </dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-2 bg-card border border-border rounded-3xl shadow-cartao p-5">
          <h2 className="text-sm font-semibold text-foreground mb-3">Contatos</h2>
          <div className="overflow-x-auto">
            <table className="tabela w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                  <th className="pb-2 pr-3">Nome</th>
                  <th className="pb-2 pr-3">Cargo</th>
                  <th className="pb-2 pr-3">E-mail</th>
                  <th className="pb-2 pr-3">Telefone</th>
                  <th className="pb-2">Tipo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {supplier.contatos.map((ct) => (
                  <tr key={ct.id}>
                    <td className="py-2.5 pr-3 font-medium text-foreground">{ct.nome}</td>
                    <td className="py-2.5 pr-3 text-muted-foreground">{ct.cargo || '—'}</td>
                    <td className="py-2.5 pr-3 text-muted-foreground text-xs">{ct.email || '—'}</td>
                    <td className="py-2.5 pr-3 text-muted-foreground text-xs tabular-nums whitespace-nowrap">
                      {ct.telefone || '—'}
                    </td>
                    <td className="py-2.5 text-xs text-muted-foreground">
                      {ct.principal ? 'Principal' : 'Secundário'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Contratos do fornecedor */}
      <section className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Contratos vinculados</h2>
            <p className="text-xs text-muted-foreground">
              Contratos cadastrados pelo Jurídico{podeOperarSuprimentos ? ' ou por Suprimentos' : ''} para este fornecedor
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              podeOperarSuprimentos
                ? navigateTo('suprimentos-contratos')
                : navigateTo('juridico-contratos', { contractsTab: 'Fornecedor' })
            }
            className="text-xs font-medium text-primary hover:underline"
          >
            {podeOperarSuprimentos ? 'Ir para Contratos de Fornecedores' : 'Ir para Gestão de Contratos (Fornecedores)'}
          </button>
        </div>
        {supplierContracts.length === 0 ? (
          <div className="p-6 text-center text-sm text-muted-foreground">
            Nenhum contrato registrado para este fornecedor.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="tabela w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                  <th className="py-2.5 px-4">Número</th>
                  <th className="py-2.5 px-4">Objeto</th>
                  <th className="py-2.5 px-4 text-right">Valor</th>
                  <th className="py-2.5 px-4">Vigência</th>
                  <th className="py-2.5 px-4">Situação</th>
                  <th className="py-2.5 px-4 text-right">Registro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {supplierContracts.map((ct) => (
                  <tr key={ct.id} className="hover:bg-muted/30">
                    <td className="py-2.5 px-4 font-mono text-xs font-medium text-primary">
                      <LinkDoContrato contratoId={ct.id} className="hover:underline">
                        {ct.numero}
                      </LinkDoContrato>
                    </td>
                    <td className="py-2.5 px-4 font-medium text-foreground">{ct.titulo}</td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">
                      {formatCurrency(ct.valorTotal)}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                      {formatDateBR(ct.dataInicio)} a {formatDateBR(ct.dataTermino)}
                    </td>
                    <td className="py-2.5 px-4">
                      <SituacaoDoContrato contrato={ct} />
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <LinkDoContrato
                        contratoId={ct.id}
                        comIcone
                        ocultarSemAcesso
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        <span>Abrir contrato</span>
                      </LinkDoContrato>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="bg-card border border-border rounded-3xl shadow-cartao p-5">
        <h2 className="text-sm font-semibold text-foreground mb-3">Histórico do fornecedor</h2>
        <div className="divide-y divide-border/60">
          {supplier.historico.map((h) => (
            <div key={h.id} className="py-2.5 flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <div>
                <span className="font-medium text-foreground">{h.acao}</span>
                {h.detalhe && <span className="text-muted-foreground"> — {h.detalhe}</span>}
              </div>
              <div className="text-xs text-muted-foreground tabular-nums">
                {h.usuario} · {formatDateTimeBR(h.data)}
              </div>
            </div>
          ))}
        </div>
      </section>

      <SupplierFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editingSupplier={supplier}
      />
    </div>
  );
};
