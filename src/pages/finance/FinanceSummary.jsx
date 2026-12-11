import { useQuery, useMutation } from '@tanstack/react-query';
import { financeApi } from '../../api/finance';
import { useAuth } from '../../hooks/useAuth';
import { Card, CardHeader } from '../../components/ui/Card';
import { StatCard } from '../../components/ui/StatCard';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { formatCurrency } from '../../utils/helpers';
import { useState } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend
} from 'recharts';

export function FinanceSummary() {
  const { role } = useAuth();
  const canManage = ['ADMIN', 'FIN_MANAGER'].includes(role);
  const [projError, setProjError] = useState('');
  const [projSuccess, setProjSuccess] = useState('');
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));

  const { data: summaryData, isLoading } = useQuery({
    queryKey: ['finance-summary', month],
    queryFn: () => financeApi.getSummary(month),
  });

  const { data: projData } = useQuery({
    queryKey: ['projections'],
    queryFn: () => financeApi.getProjections(),
  });

  const calcMutation = useMutation({
    mutationFn: () => financeApi.calculateProjection(3),
    onSuccess: () => setProjSuccess('Projection calculated successfully'),
    onError: () => setProjError('Failed to calculate projection'),
  });

  const fin = summaryData?.data?.data;
  const projections = projData?.data?.data || [];

  const chartData = projections.map(p => ({
    date: p.projectionDate,
    projected: parseFloat(p.projectedAmount || 0),
    actual: parseFloat(p.actualAmount || 0),
  }));

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-400 text-sm">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Finance Summary
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            P&L overview and revenue projections
          </p>
        </div>
        <input
          type="month"
          value={month}
          onChange={e => setMonth(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
        />
      </div>

      {/* stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          label="Revenue"
          value={formatCurrency(fin?.totalRevenue || 0)}
          color="green"
        />
        <StatCard
          label="Purchases"
          value={formatCurrency(fin?.totalPurchases || 0)}
          color="red"
        />
        <StatCard
          label="Gross Profit"
          value={formatCurrency(fin?.grossProfit || 0)}
          color={(fin?.grossProfit || 0) >= 0 ? 'green' : 'red'}
        />
        <StatCard
          label="GST Payable"
          value={formatCurrency(fin?.gstPayable || 0)}
          color="blue"
          sub={`Output ${formatCurrency(fin?.gstOutput || 0)} · Input ${formatCurrency(fin?.gstInput || 0)}`}
        />
        <StatCard
          label="TDS Deducted"
          value={formatCurrency(fin?.tdsDeducted || 0)}
          color="purple"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* budget summary */}
        <Card>
          <CardHeader title="Budget Overview" />
          <div className="flex flex-col gap-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Allocated</span>
              <span className="font-medium">
                {formatCurrency(fin?.budgetAllocated || 0)}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Spent</span>
              <span className="font-medium text-red-600">
                {formatCurrency(fin?.budgetSpent || 0)}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Committed</span>
              <span className="font-medium text-yellow-600">
                {formatCurrency(fin?.budgetCommitted || 0)}
              </span>
            </div>
            <div className="flex justify-between text-sm border-t
              border-gray-100 pt-3">
              <span className="text-gray-500">Remaining</span>
              <span className={`font-semibold
                ${(fin?.budgetAllocated || 0) - (fin?.budgetSpent || 0) - (fin?.budgetCommitted || 0) < 0
                  ? 'text-red-600' : 'text-green-600'}`}>
                {formatCurrency(
                  (fin?.budgetAllocated || 0) -
                  (fin?.budgetSpent || 0) -
                  (fin?.budgetCommitted || 0)
                )}
              </span>
            </div>
            {/* utilization bar */}
            {fin?.budgetAllocated > 0 && (
              <div className="mt-2">
                <div className="flex justify-between text-xs
                  text-gray-400 mb-1">
                  <span>Utilization</span>
                  <span>
                    {Math.round(
                      ((Number(fin.budgetSpent) + Number(fin.budgetCommitted || 0)) /
                        Number(fin.budgetAllocated)) * 100
                    )}%
                  </span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all"
                    style={{
                      width: `${Math.min(
                        ((Number(fin.budgetSpent) + Number(fin.budgetCommitted || 0)) /
                          Number(fin.budgetAllocated)) * 100,
                        100
                      )}%`
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* revenue projection chart */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Revenue Projections"
            action={canManage && (
              <Button
                size="sm"
                loading={calcMutation.isPending}
                onClick={() => calcMutation.mutate()}
              >
                Calculate
              </Button>
            )}
          />
          {projError && (
            <Alert type="error" message={projError}
              onClose={() => setProjError('')} />
          )}
          {projSuccess && (
            <Alert type="success" message={projSuccess}
              onClose={() => setProjSuccess('')} />
          )}
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }}
                  tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                <Tooltip
                  formatter={(v) => formatCurrency(v)}
                  labelStyle={{ fontSize: 11 }}
                />
                <Legend />
                <Line type="monotone" dataKey="projected"
                  stroke="#3b82f6" strokeWidth={2}
                  dot={false} name="Projected" />
                <Line type="monotone" dataKey="actual"
                  stroke="#10b981" strokeWidth={2}
                  dot={false} name="Actual" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-48">
              <p className="text-sm text-gray-400">
                No projections yet — click Calculate to generate
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}