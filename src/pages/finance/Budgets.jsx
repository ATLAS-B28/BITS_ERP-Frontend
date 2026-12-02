import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { financeApi } from '../../api/finance';
import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/Card';
import { Table } from '../../components/ui/Table';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Badge } from '../../components/ui/Badge';
import { Alert } from '../../components/ui/Alert';
import { formatCurrency, formatDate, getErrorMessage } from '../../utils/helpers';

const MODULES = ['INVENTORY', 'PROCUREMENT', 'SALES', 'FINANCE', 'HR']
  .map(m => ({ value: m, label: m }));

const emptyForm = {
  name: '', module: 'PROCUREMENT', categoryId: '',
  allocatedAmount: '', periodStart: '', periodEnd: '',
};

export function Budgets() {
  const { role } = useAuth();
  const qc = useQueryClient();
  const canCreate = ['ADMIN', 'FIN_MANAGER', 'FIN_EMPLOYEE'].includes(role);
  const canManage = ['ADMIN', 'FIN_MANAGER'].includes(role);

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [adjusting, setAdjusting] = useState(null);
  const [adj, setAdj] = useState({ allocatedAmount: '', reason: '' });
  const [error, setError] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['budgets'],
    queryFn: () => financeApi.getBudgets(),
  });

  const { data: catData } = useQuery({
    queryKey: ['categories', form.module],
    queryFn: () => financeApi.getCategories(form.module),
    enabled: showCreate,
  });

  const categories = (catData?.data?.data || []).map(c => ({ value: c.id, label: c.name }));
  const budgets = data?.data?.data || [];

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['budgets'] });
    qc.invalidateQueries({ queryKey: ['budgets-available'] });
  };

  const createMutation = useMutation({
    mutationFn: (payload) => financeApi.createBudget(payload),
    onSuccess: () => { refresh(); setShowCreate(false); setForm(emptyForm); setError(''); },
    onError: (err) => setError(getErrorMessage(err)),
  });

  const actionMutation = useMutation({
    mutationFn: ({ id, action }) =>
      action === 'approve' ? financeApi.approveBudget(id) : financeApi.closeBudget(id),
    onSuccess: () => { refresh(); setError(''); },
    onError: (err) => setError(getErrorMessage(err)),
  });

  const adjustMutation = useMutation({
    mutationFn: ({ id, data }) => financeApi.adjustBudget(id, data),
    onSuccess: () => { refresh(); setAdjusting(null); setError(''); },
    onError: (err) => setError(getErrorMessage(err)),
  });

  const handleCreate = () => {
    if (!form.name || !form.allocatedAmount || !form.periodStart || !form.periodEnd) {
      setError('Name, amount and both dates are required');
      return;
    }
    createMutation.mutate({
      name: form.name,
      module: form.module,
      categoryId: form.categoryId ? Number(form.categoryId) : null,
      allocatedAmount: parseFloat(form.allocatedAmount),
      periodStart: form.periodStart,
      periodEnd: form.periodEnd,
    });
  };

  const columns = [
    { key: 'name', label: 'Budget',
      render: r => <span className="font-medium text-gray-800">{r.name}</span> },
    { key: 'module', label: 'Module' },
    { key: 'categoryName', label: 'Category',
      render: r => r.categoryName || <span className="text-gray-400">Whole module</span> },
    { key: 'allocatedAmount', label: 'Allocated', render: r => formatCurrency(r.allocatedAmount) },
    { key: 'spentAmount', label: 'Spent',
      render: r => <span className="text-red-600">{formatCurrency(r.spentAmount)}</span> },
    { key: 'committedAmount', label: 'Committed',
      render: r => <span className="text-yellow-600">{formatCurrency(r.committedAmount)}</span> },
    { key: 'availableAmount', label: 'Available',
      render: r => {
        const avail = Number(r.allocatedAmount) - Number(r.spentAmount) - Number(r.committedAmount || 0);
        return (
          <span className={`font-medium ${avail < 0 ? 'text-red-600' : 'text-green-600'}`}>
            {formatCurrency(avail)}
          </span>
        );
      } },
    { key: 'usage', label: 'Used',
      render: r => {
        const pct = r.allocatedAmount > 0
          ? Math.round(((Number(r.spentAmount) + Number(r.committedAmount)) / r.allocatedAmount) * 100)
          : 0;
        return (
          <div className="flex items-center gap-2">
            <div className="w-20 bg-gray-100 rounded-full h-1.5">
              <div className={`h-1.5 rounded-full ${pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-yellow-500' : 'bg-green-500'}`}
                style={{ width: `${Math.min(pct, 100)}%` }} />
            </div>
            <span className="text-xs text-gray-500">{pct}%</span>
          </div>
        );
      } },
    { key: 'period', label: 'Period',
      render: r => <span className="text-xs text-gray-500">
        {formatDate(r.periodStart)} → {formatDate(r.periodEnd)}</span> },
    { key: 'status', label: 'Status', render: r => <Badge status={r.status} text={r.status} /> },
    { key: 'actions', label: '',
      render: r => canManage && (
        <div className="flex gap-2">
          {r.status === 'DRAFT' && (
            <>
              <Button size="sm" variant="success"
                onClick={() => actionMutation.mutate({ id: r.id, action: 'approve' })}>Approve</Button>
              <Button size="sm" variant="danger"
                onClick={() => actionMutation.mutate({ id: r.id, action: 'close' })}>Reject</Button>
            </>
          )}
          {(r.status === 'ACTIVE' || r.status === 'EXCEEDED') && (
            <>
              <Button size="sm" variant="secondary"
                onClick={() => { setAdjusting(r); setAdj({ allocatedAmount: r.allocatedAmount, reason: '' }); }}>
                Adjust</Button>
              <Button size="sm" variant="ghost"
                onClick={() => actionMutation.mutate({ id: r.id, action: 'close' })}>Close</Button>
            </>
          )}
        </div>
      ) },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Budgets</h1>
          <p className="text-sm text-gray-500 mt-1">
            Committed = submitted and approved POs not yet received.
          </p>
        </div>
        {canCreate && (
          <Button onClick={() => { setShowCreate(true); setError(''); }}>+ Create Budget</Button>
        )}
      </div>

      {error && !showCreate && !adjusting && (
        <Alert type="error" message={error} onClose={() => setError('')} />
      )}

      <Card padding={false}>
        <div className="p-6">
          <Table columns={columns} data={budgets} loading={isLoading}
            emptyText="No budgets yet" />
        </div>
      </Card>

      {/* create */}
      <Modal isOpen={showCreate}
        onClose={() => { setShowCreate(false); setError(''); }}
        title="Create Budget"
        footer={<>
          <Button variant="secondary" onClick={() => { setShowCreate(false); setError(''); }}>Cancel</Button>
          <Button loading={createMutation.isPending} onClick={handleCreate}>Create (as draft)</Button>
        </>}>
        <div className="flex flex-col gap-4">
          {error && <Alert type="error" message={error} />}
          <Input label="Budget Name" value={form.name} required
            onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Module" value={form.module} options={MODULES}
              onChange={e => setForm(p => ({ ...p, module: e.target.value, categoryId: '' }))} />
            <Select label="Category (blank = whole module)" value={form.categoryId}
              options={categories} placeholder="Whole module"
              onChange={e => setForm(p => ({ ...p, categoryId: e.target.value }))} />
          </div>
          <Input label="Allocated Amount (₹)" type="number" value={form.allocatedAmount} required
            onChange={e => setForm(p => ({ ...p, allocatedAmount: e.target.value }))} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Period Start" type="date" value={form.periodStart} required
              onChange={e => setForm(p => ({ ...p, periodStart: e.target.value }))} />
            <Input label="Period End" type="date" value={form.periodEnd} required
              min={form.periodStart}
              onChange={e => setForm(p => ({ ...p, periodEnd: e.target.value }))} />
          </div>
        </div>
      </Modal>

      {/* adjust */}
      <Modal isOpen={!!adjusting} onClose={() => { setAdjusting(null); setError(''); }}
        title={`Adjust — ${adjusting?.name}`}
        footer={<>
          <Button variant="secondary" onClick={() => { setAdjusting(null); setError(''); }}>Cancel</Button>
          <Button loading={adjustMutation.isPending}
            disabled={!adj.reason.trim() || !adj.allocatedAmount}
            onClick={() => adjustMutation.mutate({ id: adjusting.id, data: {
              allocatedAmount: parseFloat(adj.allocatedAmount), reason: adj.reason,
            } })}>Save</Button>
        </>}>
        <div className="flex flex-col gap-3">
          {error && <Alert type="error" message={error} />}
          <p className="text-sm text-gray-500">
            Spent {formatCurrency(adjusting?.spentAmount)} · Committed {formatCurrency(adjusting?.committedAmount)}
          </p>
          <Input label="New Allocated Amount (₹)" type="number" value={adj.allocatedAmount}
            onChange={e => setAdj(p => ({ ...p, allocatedAmount: e.target.value }))} />
          <textarea rows={3} placeholder="Reason for change (required)" value={adj.reason}
            onChange={e => setAdj(p => ({ ...p, reason: e.target.value }))}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
        </div>
      </Modal>
    </div>
  );
}