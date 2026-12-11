import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { forecastApi } from '../../api/ai';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { formatCurrency } from '../../utils/helpers';
import {
  AreaChart, Area, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, ReferenceLine
} from 'recharts';

const PERIOD_OPTIONS = [
  { value: 7, label: '7 days' },
  { value: 14, label: '14 days' },
  { value: 30, label: '30 days' },
  { value: 60, label: '60 days' },
  { value: 90, label: '90 days' },
];


const flag = {
  ON_TRACK: 'bg-green-100 text-green-700', AT_RISK: 'bg-yellow-100 text-yellow-700',
  OVER: 'bg-red-100 text-red-700', NO_DATA: 'bg-gray-100 text-gray-600',
  CRITICAL: 'bg-red-100 text-red-700', LOW: 'bg-yellow-100 text-yellow-700',
  OK: 'bg-green-100 text-green-700', NO_DEMAND: 'bg-gray-100 text-gray-600',
};

export function ForecastDashboard() {
  const [revPeriods, setRevPeriods] = useState(30);
  const [demandPeriods, setDemandPeriods] = useState(30);
  const [leadTime, setLeadTime] = useState(7);

  const { data: burnData } = useQuery({
  queryKey: ['budget-burn'], queryFn: () => forecastApi.getBudgetBurn(),
});
const { data: coverData } = useQuery({
  queryKey: ['stock-cover', leadTime], queryFn: () => forecastApi.getStockCover(leadTime),
});
const burns = burnData?.data?.budgets || [];
const cover = coverData?.data?.products || [];
  const { data: revData, isLoading: revLoading, refetch: refetchRev } = useQuery({
    queryKey: ['revenue-forecast', revPeriods],
    queryFn: () => forecastApi.getRevenueForecast(revPeriods),
  });

  const { data: analyticsData, isLoading: analyticsLoading } = useQuery({
    queryKey: ['inventory-analytics'],
    queryFn: () => forecastApi.getInventoryAnalytics(),
  });

  const { data: demandData, isLoading: demandLoading } = useQuery({
    queryKey: ['demand-forecast', demandPeriods],
    queryFn: () => forecastApi.getDemandForecast(null, demandPeriods),
  });

  const normalizePayload = (payload) => {
    if (!payload) return {};
    if (Array.isArray(payload)) return payload;
    if (payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data)) {
      return payload.data;
    }
    if (payload.result && typeof payload.result === 'object') return payload.result;
    return payload;
  };

  const asArray = (value) => Array.isArray(value) ? value : [];

  const revForecast = normalizePayload(revData?.data);
  const analytics = normalizePayload(analyticsData?.data);
  const demand = normalizePayload(demandData?.data);

  const demandSeries = asArray(demand?.forecast || demand?.data || demand?.series);

  const revChartData = [
    ...asArray(revForecast?.historical).map(h => ({
      date: h.date ?? h.ds ?? h.timestamp ?? h.day,
      actual: parseFloat(h.actual ?? h.revenue ?? h.value ?? 0),
      type: 'historical',
    })),
    ...asArray(revForecast?.forecast).map(f => ({
      date: f.ds ?? f.date ?? f.timestamp ?? f.day,
      forecast: parseFloat(f.yhat ?? f.forecast ?? f.value ?? f.amount ?? 0),
      upper: parseFloat(f.yhat_upper ?? f.upper ?? f.upper_bound ?? 0),
      lower: parseFloat(f.yhat_lower ?? f.lower ?? f.lower_bound ?? 0),
      type: 'forecast',
    })),
  ];

  const normalizedDemandData = demandSeries.map(item => ({
    ds: item.ds ?? item.date ?? item.timestamp ?? item.day,
    yhat: parseFloat(item.yhat ?? item.forecast ?? item.value ?? item.amount ?? 0),
    yhat_upper: parseFloat(item.yhat_upper ?? item.upper ?? item.upper_bound ?? 0),
    yhat_lower: parseFloat(item.yhat_lower ?? item.lower ?? item.lower_bound ?? 0),
  }));

  return (
    <div className="flex flex-col gap-6">
      <nav className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white p-1 shadow-sm">
        <NavLink
          to="/ai/forecast"
          className={({ isActive }) => `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${isActive ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}
        >
          Forecasting
        </NavLink>
        <NavLink
          to="/ai/chat"
          className={({ isActive }) => `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${isActive ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}
        >
          ERP Assistant
        </NavLink>
      </nav>

      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          AI Forecasting
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Powered by Prophet — demand and revenue predictions
        </p>
      </div>

      {/* inventory analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-xs font-medium text-gray-500 uppercase
            tracking-wider">
            Total Stock Value
          </p>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {analyticsLoading ? '...'
              : formatCurrency(analytics?.total_value || 0)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-xs font-medium text-gray-500 uppercase
            tracking-wider">
            Total Products
          </p>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {analyticsLoading ? '...' : analytics?.total_products || 0}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-xs font-medium text-gray-500 uppercase
            tracking-wider">
            Categories
          </p>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {analyticsLoading ? '...'
              : analytics?.categories?.length || 0}
          </p>
        </div>
      </div>

      {/* category breakdown */}
      {analytics?.categories?.length > 0 && (
        <Card>
          <CardHeader title="Stock Value by Category" />
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={analytics.categories}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="category" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }}
                tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
              <Tooltip
                formatter={(v) => formatCurrency(v)}
                labelStyle={{ fontSize: 11 }}
              />
              <Bar dataKey="total_value" fill="#3b82f6"
                radius={[4,4,0,0]} name="Stock Value" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* revenue forecast */}
      <Card>
        <CardHeader
          title="Revenue Forecast"
          subtitle={revForecast?.message}
          action={
            <div className="flex items-center gap-2">
              <select
                value={revPeriods}
                onChange={e => setRevPeriods(Number(e.target.value))}
                className="text-sm border border-gray-300 rounded-lg
                  px-3 py-1.5 focus:outline-none focus:ring-2
                  focus:ring-blue-500"
              >
                {PERIOD_OPTIONS.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          }
        />

        {revLoading ? (
          <div className="flex items-center justify-center h-48">
            <p className="text-sm text-gray-400">
              Running Prophet model...
            </p>
          </div>
        ) : (
          <>
            {revForecast?.message?.includes('placeholder') && (
              <div className="mb-4 px-4 py-3 bg-yellow-50 border
                border-yellow-200 rounded-lg text-sm text-yellow-700">
                Add delivered sales orders to generate real forecasts.
                Showing placeholder data.
              </div>
            )}
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={revChartData}>
                <defs>
                  <linearGradient id="actualGrad" x1="0" y1="0"
                    x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981"
                      stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981"
                      stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="forecastGrad" x1="0" y1="0"
                    x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6"
                      stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#3b82f6"
                      stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }}
                  interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 11 }}
                  tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Legend />
                <Area type="monotone" dataKey="actual"
                  stroke="#10b981" fill="url(#actualGrad)"
                  strokeWidth={2} name="Actual Revenue"
                  connectNulls={false} />
                <Area type="monotone" dataKey="forecast"
                  stroke="#3b82f6" fill="url(#forecastGrad)"
                  strokeWidth={2} strokeDasharray="5 5"
                  name="Forecasted Revenue" connectNulls={false} />
                <Area type="monotone" dataKey="upper"
                  stroke="#93c5fd" fill="none"
                  strokeWidth={1} strokeDasharray="3 3"
                  name="Upper Bound" connectNulls={false} />
              </AreaChart>
            </ResponsiveContainer>
          </>
        )}
      </Card>

      {/* demand forecast */}
      <Card>
        <CardHeader
          title="Product Demand Forecast"
          subtitle="Aggregate demand across all products"
          action={
            <select
              value={demandPeriods}
              onChange={e => setDemandPeriods(Number(e.target.value))}
              className="text-sm border border-gray-300 rounded-lg
                px-3 py-1.5 focus:outline-none focus:ring-2
                focus:ring-blue-500"
            >
              {PERIOD_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          }
        />

        {demandLoading ? (
          <div className="flex items-center justify-center h-48">
            <p className="text-sm text-gray-400">
              Running demand model...
            </p>
          </div>
        ) : demand?.error ? (
          <div className="flex items-center justify-center h-48">
            <p className="text-sm text-gray-400">{demand.error}</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={normalizedDemandData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="ds" tick={{ fontSize: 10 }}
                interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="yhat"
                stroke="#8b5cf6" strokeWidth={2}
                dot={false} name="Forecasted Demand" />
              <Line type="monotone" dataKey="yhat_upper"
                stroke="#c4b5fd" strokeWidth={1}
                strokeDasharray="3 3" dot={false}
                name="Upper Bound" />
              <Line type="monotone" dataKey="yhat_lower"
                stroke="#c4b5fd" strokeWidth={1}
                strokeDasharray="3 3" dot={false}
                name="Lower Bound" />
            </LineChart>
          </ResponsiveContainer>
        )}
      </Card>
      <Card>
  <CardHeader title="Budget Burn" subtitle="Projected spend at period end, from the current daily rate" />
  {burns.length === 0 ? (
    <p className="text-sm text-gray-400 py-6 text-center">No active budgets</p>
  ) : burns.map(b => {
    const used = b.allocated > 0 ? ((b.spent + b.committed) / b.allocated) * 100 : 0;
    const proj = b.allocated > 0 ? (b.projected_at_period_end / b.allocated) * 100 : 0;
    return (
      <div key={b.budget_id} className="py-3 border-b border-gray-100 last:border-0">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-gray-800">
            {b.name} <span className="text-xs text-gray-400">· {b.category}</span>
          </p>
          <span className={`text-xs px-2 py-0.5 rounded-full ${flag[b.forecast_status]}`}>
            {b.forecast_status.replace('_', ' ')}
          </span>
        </div>
        <div className="relative w-full bg-gray-100 rounded-full h-2 mt-2">
          <div className="absolute h-2 rounded-full bg-blue-200" style={{ width: `${Math.min(proj, 100)}%` }} />
          <div className="absolute h-2 rounded-full bg-blue-600" style={{ width: `${Math.min(used, 100)}%` }} />
        </div>
        <p className="text-xs text-gray-500 mt-1">
          {formatCurrency(b.spent)} spent + {formatCurrency(b.committed)} committed of {formatCurrency(b.allocated)}
          {' · '}≈ {formatCurrency(b.avg_daily_spend)}/day · projected {formatCurrency(b.projected_at_period_end)}
          {b.run_out_date && <span className="text-yellow-700"> · runs out about {b.run_out_date}</span>}
        </p>
      </div>
    );
  })}
</Card>

<Card>
  <CardHeader title="Stock Cover" subtitle="Days of stock left at recent demand"
    action={
      <select value={leadTime} onChange={e => setLeadTime(Number(e.target.value))}
        className="text-sm border border-gray-300 rounded-lg px-3 py-1.5">
        {[3, 7, 14, 21, 30].map(d => <option key={d} value={d}>Lead time {d}d</option>)}
      </select>
    } />
  <div className="overflow-x-auto">
    <table className="w-full text-sm">
      <thead><tr className="border-b border-gray-200">
        {['Product', 'Stock', 'Demand/day', 'Days left', 'Reorder by', 'Suggest', ''].map(h => (
          <th key={h} className="text-left text-xs text-gray-500 font-medium py-2 pr-3">{h}</th>
        ))}
      </tr></thead>
      <tbody>
        {cover.map(p => (
          <tr key={p.product} className="border-b border-gray-100">
            <td className="py-2 pr-3 font-medium text-gray-800">{p.product}</td>
            <td className="py-2 pr-3">{p.stock}</td>
            <td className="py-2 pr-3">{p.avg_daily_demand}</td>
            <td className="py-2 pr-3">{p.days_cover ?? '—'}</td>
            <td className="py-2 pr-3">{p.reorder_by ?? '—'}</td>
            <td className="py-2 pr-3">{p.suggested_order_qty || '—'}</td>
            <td className="py-2">
              <span className={`text-xs px-2 py-0.5 rounded-full ${flag[p.status]}`}>
                {p.status.replace('_', ' ')}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
</Card>
    </div>
  );
}