import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { automationApi } from '../../api/automation';
import { procurementApi } from '../../api/procurement';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { Alert } from '../../components/ui/Alert';
import { getErrorMessage } from '../../utils/helpers';

export function AutomationSettings() {
  const qc = useQueryClient();
  const [settings, setSettings] = useState({});
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const { data: settingsData, isLoading } = useQuery({
    queryKey: ['automation-settings'],
    queryFn: () => automationApi.getSettings(),
  });

  const { data: vendorData } = useQuery({
    queryKey: ['vendors'],
    queryFn: () => procurementApi.getVendors(),
  });

  useEffect(() => {
    if (settingsData?.data?.data) {
      const map = {};
      settingsData.data.data.forEach((s) => {
        map[s.key] = s.value;
      });
      setSettings(map);
    }
  }, [settingsData]);

  const updateMutation = useMutation({
    mutationFn: (data) => automationApi.updateSettings(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['automation-settings'] });
      setSuccess('Settings saved successfully');
      setError('');
      setTimeout(() => setSuccess(''), 3000);
    },
    onError: (err) => setError(getErrorMessage(err)),
  });

  const vendors = (vendorData?.data?.data || []).map((v) => ({
    value: v.id,
    label: v.name,
  }));

  const handleToggle = (key) => {
    setSettings((p) => ({
      ...p,
      [key]: p[key] === 'true' ? 'false' : 'true',
    }));
  };

  const handleSave = () => {
    updateMutation.mutate(settings);
  };

  if (isLoading) return (
    <div className="flex items-center justify-center h-48">
      <p className="text-sm text-gray-400">Loading settings...</p>
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Automation Settings
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Configure automated workflows for inventory and orders
        </p>
      </div>

      {success && <Alert type="success" message={success} />}
      {error && (
        <Alert type="error" message={error} onClose={() => setError('')} />
      )}

      <Card>
        <CardHeader
          title="Purchase Order Automation"
          subtitle="Automatically create draft POs when stock is low"
        />
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
            <div>
              <p className="text-sm font-medium text-gray-800">
                Auto-create PO on low stock
              </p>
              <p className="text-xs text-gray-500 mt-0.5">
                When any product hits its reorder level, a draft PO is created automatically
              </p>
            </div>
            <button
              onClick={() => handleToggle('auto_po_on_low_stock')}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                settings.auto_po_on_low_stock === 'true' ? 'bg-blue-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  settings.auto_po_on_low_stock === 'true' ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className={settings.auto_po_on_low_stock !== 'true' ? 'opacity-40 pointer-events-none' : ''}>
            <Select
              label="Default Vendor for Auto PO"
              name="vendor"
              value={settings.auto_po_default_vendor_id || ''}
              onChange={(e) =>
                setSettings((p) => ({
                  ...p,
                  auto_po_default_vendor_id: e.target.value,
                }))
              }
              options={vendors}
              placeholder="Select default vendor..."
            />
            <p className="text-xs text-gray-400 mt-1">
              All auto-generated POs will be raised for this vendor
            </p>
          </div>

          <div className={settings.auto_po_on_low_stock !== 'true' ? 'opacity-40 pointer-events-none' : ''}>
            <label className="text-sm font-medium text-gray-700">
              Order Quantity Multiplier
            </label>
            <div className="flex items-center gap-3 mt-2">
              {[1, 2, 3, 5].map((n) => (
                <button
                  key={n}
                  onClick={() =>
                    setSettings((p) => ({
                      ...p,
                      auto_po_quantity_multiplier: String(n),
                    }))
                  }
                  className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                    settings.auto_po_quantity_multiplier === String(n)
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-gray-700 border-gray-300'
                  }`}
                >
                  {n}x
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Auto PO quantity = reorder level × {settings.auto_po_quantity_multiplier || 2}
            </p>
          </div>

          <div className={settings.auto_po_on_low_stock !== 'true' ? 'opacity-40 pointer-events-none' : ''}>
            <label className="text-sm font-medium text-gray-700">
              Notify Roles
            </label>
            <div className="flex gap-2 mt-2 flex-wrap">
              {['ADMIN', 'INV_MANAGER', 'PROC_MANAGER'].map((role) => {
                const roles = (settings.auto_po_notify_roles || '').split(',').filter(Boolean);
                const active = roles.includes(role);
                return (
                  <button
                    key={role}
                    onClick={() => {
                      const current = (settings.auto_po_notify_roles || '').split(',').filter(Boolean);
                      const updated = active ? current.filter((r) => r !== role) : [...current, role];
                      setSettings((p) => ({
                        ...p,
                        auto_po_notify_roles: updated.join(','),
                      }));
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-blue-100 text-blue-700 border-blue-300'
                        : 'bg-white text-gray-600 border-gray-300'
                    }`}
                  >
                    {active ? '✓ ' : ''}
                    {role.replace('_', ' ')}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      {settings.auto_po_on_low_stock === 'true' && (
        <Card>
          <CardHeader title="Automation Preview" />
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm">
            <p className="font-medium text-blue-800 mb-2">
              When any product hits reorder level:
            </p>
            <ol className="list-decimal list-inside space-y-1 text-blue-700">
              <li>
                Draft PO created automatically for{' '}
                <strong>
                  {vendors.find((v) => v.value === settings.auto_po_default_vendor_id)?.label || 'selected vendor'}
                </strong>
              </li>
              <li>
                Quantity = reorder level × {settings.auto_po_quantity_multiplier || 2}
              </li>
              <li>
                Notification sent to {settings.auto_po_notify_roles || 'ADMIN,INV_MANAGER'}
              </li>
              <li>Manager reviews and approves/rejects manually</li>
            </ol>
          </div>
        </Card>
      )}

      <div className="flex justify-end">
        <Button loading={updateMutation.isPending} onClick={handleSave} size="lg">
          Save Settings
        </Button>
      </div>
    </div>
  );
}
