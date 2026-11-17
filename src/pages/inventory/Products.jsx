import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { inventoryApi } from '../../api/inventory';
import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/Card';
import { Table } from '../../components/ui/Table';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Badge } from '../../components/ui/Badge';
import { Alert } from '../../components/ui/Alert';
import { formatCurrency, getErrorMessage } from '../../utils/helpers';

const CATEGORIES = {
  PRODUCT: ['Raw Material', 'Finished Goods', 'Packaging', 'Consumables', 'Equipment', 'Other'],
  SERVICE: ['Logistics', 'Maintenance', 'Consulting', 'Installation', 'Software', 'Other'],
};

const UOM = {
  PRODUCT: ['units', 'kg', 'litre', 'box', 'pack'],
  SERVICE: ['hours', 'days', 'job', 'month'],
};

export function Products() {
  const { role } = useAuth();
  const qc = useQueryClient();
  const canEdit = ['ADMIN', 'INV_MANAGER'].includes(role);

  const [showCreate, setShowCreate] = useState(false);
  const [showStock, setShowStock] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    itemType: 'PRODUCT',
    sku: '',
    name: '',
    category: '',
    unitPrice: '',
    unitOfMeasure: 'units',
    hsnCode: '',
    gstRate: 18,
    description: '',
  });

  const [stockForm, setStockForm] = useState({
    locationId: '', changeQty: '', reason: 'purchase_order',
  });

  const currentCategoryOptions = CATEGORIES[form.itemType] || [];
  const currentUomOptions = UOM[form.itemType] || [];

  const { data, isLoading } = useQuery({
    queryKey: ['products'],
    queryFn: () => inventoryApi.getProducts(),
  });

  const createMutation = useMutation({
    mutationFn: (data) => inventoryApi.createProduct(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['products'] });
      setShowCreate(false);
      setForm({
        itemType: 'PRODUCT',
        sku: '',
        name: '',
        category: '',
        unitPrice: '',
        unitOfMeasure: 'units',
        hsnCode: '',
        gstRate: 18,
        description: '',
      });
    },
    onError: (err) => setError(getErrorMessage(err)),
  });

  const stockMutation = useMutation({
    mutationFn: ({ id, data }) => inventoryApi.updateStock(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['products'] });
      setShowStock(false);
      setStockForm({ locationId: '', changeQty: '', reason: 'purchase_order' });
    },
    onError: (err) => setError(getErrorMessage(err)),
  });

  const products = data?.data?.data || [];

  const columns = [
    { key: 'sku', label: 'SKU' },
    { key: 'name', label: 'Product Name' },
    { key: 'category', label: 'Category' },
    {
      key: 'itemType',
      label: 'Type',
      render: (row) => (
        <Badge
          status={row.itemType === 'SERVICE' ? 'SUBMITTED' : 'ACTIVE'}
          text={row.itemType === 'SERVICE' ? 'Service' : 'Product'}
        />
      ),
    },
    {
      key: 'unitPrice',
      label: 'Unit Price',
      render: (row) => formatCurrency(row.unitPrice),
    },
    { key: 'unitOfMeasure', label: 'UOM' },
    {
      key: 'active',
      label: 'Status',
      render: (row) => (
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full
          ${row.active
            ? 'bg-green-100 text-green-700'
            : 'bg-red-100 text-red-700'
          }`}>
          {row.active ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    ...(canEdit ? [{
      key: 'actions',
      label: '',
      render: (row) => (
        row.itemType !== 'SERVICE' && (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setSelectedProduct(row);
              setShowStock(true);
              setError('');
            }}
          >
            Update Stock
          </Button>
        )
      ),
    }] : []),
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Products</h1>
          <p className="text-sm text-gray-500 mt-1">
            {products.length} products in catalogue
          </p>
        </div>
        {canEdit && (
          <Button onClick={() => { setShowCreate(true); setError(''); }}>
            + Add Product
          </Button>
        )}
      </div>

      <Card padding={false}>
        <div className="p-6">
          <Table
            columns={columns}
            data={products}
            loading={isLoading}
            emptyText="No products yet — add your first product"
          />
        </div>
      </Card>

      <Modal
        isOpen={showCreate}
        onClose={() => { setShowCreate(false); setError(''); }}
        title={form.itemType === 'SERVICE' ? 'Add New Service' : 'Add New Product'}
        footer={
          <>
            <Button variant="secondary"
              onClick={() => { setShowCreate(false); setError(''); }}>
              Cancel
            </Button>
            <Button
              loading={createMutation.isPending}
              onClick={() => createMutation.mutate({
                ...form,
                unitPrice: parseFloat(form.unitPrice),
                gstRate: Number(form.gstRate),
                category: form.category || currentCategoryOptions[0],
                unitOfMeasure: form.unitOfMeasure || currentUomOptions[0],
              })}
            >
              {form.itemType === 'SERVICE' ? 'Create Service' : 'Create Product'}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          {error && <Alert type="error" message={error} />}

          <div className="flex gap-2">
            {['PRODUCT', 'SERVICE'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setForm((p) => ({
                  ...p,
                  itemType: t,
                  category: '',
                  unitOfMeasure: UOM[t][0],
                }))}
                className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors
                  ${form.itemType === t
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-gray-700 border-gray-300'}`}
              >
                {t === 'PRODUCT' ? 'Product' : 'Service'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label={form.itemType === 'SERVICE' ? 'Service Code (optional)' : 'SKU (optional)'}
              name="sku"
              value={form.sku}
              placeholder="Auto-generated if blank"
              onChange={e => setForm(p => ({ ...p, sku: e.target.value }))}
            />
            <Select
              label="Unit of Measure"
              name="unitOfMeasure"
              value={form.unitOfMeasure}
              options={currentUomOptions.map(u => ({ value: u, label: u }))}
              onChange={e => setForm(p => ({ ...p, unitOfMeasure: e.target.value }))}
              placeholder="Select unit"
            />
          </div>

          <Input
            label="Product Name"
            name="name"
            value={form.name}
            required
            onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
          />

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Category"
              name="category"
              value={form.category}
              options={currentCategoryOptions.map(c => ({ value: c, label: c }))}
              onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
              placeholder="Select category"
            />
            <Input
              label="Unit Price (₹)"
              name="unitPrice"
              type="number"
              value={form.unitPrice}
              required
              onChange={e => setForm(p => ({ ...p, unitPrice: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label={form.itemType === 'SERVICE' ? 'SAC Code' : 'HSN Code'}
              name="hsnCode"
              value={form.hsnCode}
              onChange={e => setForm(p => ({ ...p, hsnCode: e.target.value }))}
            />
            <Select
              label="GST Rate"
              name="gstRate"
              value={form.gstRate}
              options={[0, 5, 12, 18, 28].map(r => ({ value: r, label: `${r}%` }))}
              onChange={e => setForm(p => ({ ...p, gstRate: Number(e.target.value) }))}
              placeholder="Select GST"
            />
          </div>

          <Input
            label="Description"
            name="description"
            value={form.description}
            onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
          />
        </div>
      </Modal>

      <Modal
        isOpen={showStock}
        onClose={() => { setShowStock(false); setError(''); }}
        title={`Update Stock — ${selectedProduct?.name}`}
        footer={
          <>
            <Button variant="secondary"
              onClick={() => { setShowStock(false); setError(''); }}>
              Cancel
            </Button>
            <Button
              loading={stockMutation.isPending}
              onClick={() => stockMutation.mutate({
                id: selectedProduct.id,
                data: {
                  locationId: parseInt(stockForm.locationId),
                  changeQty: parseInt(stockForm.changeQty),
                  reason: stockForm.reason,
                },
              })}
            >
              Update Stock
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          {error && <Alert type="error" message={error} />}
          <Input
            label="Location ID"
            name="locationId"
            type="number"
            value={stockForm.locationId}
            onChange={e => setStockForm(p => ({ ...p, locationId: e.target.value }))}
            placeholder="Warehouse location ID"
            required
          />
          <Input
            label="Quantity Change"
            name="changeQty"
            type="number"
            value={stockForm.changeQty}
            onChange={e => setStockForm(p => ({ ...p, changeQty: e.target.value }))}
            placeholder="Positive = stock in, negative = stock out"
            required
          />
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">
              Reason <span className="text-red-500">*</span>
            </label>
            <select
              value={stockForm.reason}
              onChange={e => setStockForm(p => ({ ...p, reason: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {['purchase_order', 'sale', 'adjustment', 'transfer', 'return']
                .map(r => (
                  <option key={r} value={r}>
                    {r.replace('_', ' ').toUpperCase()}
                  </option>
                ))}
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
}