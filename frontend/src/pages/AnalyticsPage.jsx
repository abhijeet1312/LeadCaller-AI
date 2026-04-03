import { useEffect, useState } from 'react';
import api from '../lib/api';
import { formatPrice } from '../lib/utils';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, AreaChart, Area
} from 'recharts';
import { TrendingUp, Users, PhoneCall, Target, Clock, DollarSign } from 'lucide-react';

const COLORS = ['#6c5ce7', '#ff6b6b', '#ffa502', '#70a1ff', '#2ed573', '#ff4757'];

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('30');

  useEffect(() => { loadAnalytics(); }, [period]);

  const loadAnalytics = async () => {
    try {
      const res = await api.get(`/analytics/overview?days=${period}`);
      setData(res.data.analytics);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return (
    <div className="animate-pulse space-y-4">
      <div className="h-8 w-48 bg-bg-card rounded-lg" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <div key={i} className="h-28 bg-bg-card rounded-xl" />)}
      </div>
      <div className="grid lg:grid-cols-2 gap-4">
        {[...Array(4)].map((_, i) => <div key={i} className="h-72 bg-bg-card rounded-xl" />)}
      </div>
    </div>
  );

  if (!data) return <div className="text-center text-text-muted py-12">No analytics data available</div>;

  const kpiCards = [
    { label: 'Total Leads', value: data.total_leads, icon: Users, color: 'text-accent-light', bg: 'bg-accent/10' },
    { label: 'Qualification Rate', value: `${data.qualification_rate}%`, icon: Target, color: 'text-success', bg: 'bg-success/10' },
    { label: 'Conversion Rate', value: `${data.conversion_rate}%`, icon: TrendingUp, color: 'text-hot', bg: 'bg-hot/10' },
    { label: 'Calls Made', value: data.total_calls, icon: PhoneCall, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { label: 'Avg Call Duration', value: `${data.avg_call_duration}s`, icon: Clock, color: 'text-warm', bg: 'bg-warm/10' },
    { label: 'Pipeline Value', value: formatPrice(data.potential_revenue), icon: DollarSign, color: 'text-success', bg: 'bg-success/10' },
  ];

  // Prepare chart data
  const statusData = Object.entries(data.status_breakdown || {})
    .filter(([_, v]) => v > 0)
    .map(([name, value], i) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), value, fill: COLORS[i % COLORS.length] }));

  const sourceData = Object.entries(data.source_breakdown || {})
    .filter(([_, v]) => v > 0)
    .map(([name, value]) => ({
      name: name === '99acres' ? '99acres' : name === 'magicbricks' ? 'MagicBricks' : name.charAt(0).toUpperCase() + name.slice(1),
      value
    }));

  const dailyData = Object.entries(data.daily_leads || {})
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, leads]) => ({
      date: new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      leads,
      calls: data.daily_calls?.[date.split('T')[0]] || data.daily_calls?.[date] || 0
    }));

  const sentimentData = Object.entries(data.sentiment_breakdown || {})
    .filter(([_, v]) => v > 0)
    .map(([name, value], i) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value,
      fill: name === 'positive' ? '#2ed573' : name === 'negative' ? '#ff4757' : '#70a1ff'
    }));

  const peakHoursData = Object.entries(data.peak_hours || {})
    .map(([hour, count]) => ({
      hour: `${hour.padStart(2, '0')}:00`,
      count
    }))
    .sort((a, b) => a.hour.localeCompare(b.hour));

  const tooltipStyle = {
    contentStyle: { background: '#1a1a25', border: '1px solid #2a2a3a', borderRadius: 8, fontSize: 12 },
    labelStyle: { color: '#9090a0' }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-[var(--font-display)] text-2xl font-bold">Analytics</h1>
          <p className="text-text-muted text-sm mt-1">Performance insights and trends</p>
        </div>
        <select value={period} onChange={e => setPeriod(e.target.value)}
          className="px-3 py-2 rounded-lg bg-bg-card border border-border text-sm focus:outline-none focus:border-accent">
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
        </select>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        {kpiCards.map(card => (
          <div key={card.label} className="bg-bg-card border border-border rounded-xl p-4 hover:border-border-light transition-colors">
            <div className={`w-8 h-8 rounded-lg ${card.bg} flex items-center justify-center mb-3`}>
              <card.icon className={`w-4 h-4 ${card.color}`} />
            </div>
            <div className="text-xl font-bold font-[var(--font-display)]">{card.value}</div>
            <div className="text-xs text-text-muted mt-0.5">{card.label}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Leads Over Time */}
        <div className="bg-bg-card border border-border rounded-xl p-5">
          <h3 className="font-[var(--font-display)] font-semibold mb-4">Leads & Calls Over Time</h3>
          {dailyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3a" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#606075' }} />
                <YAxis tick={{ fontSize: 10, fill: '#606075' }} />
                <Tooltip {...tooltipStyle} />
                <Area type="monotone" dataKey="leads" stroke="#6c5ce7" fill="#6c5ce7" fillOpacity={0.15} strokeWidth={2} />
                <Area type="monotone" dataKey="calls" stroke="#2ed573" fill="#2ed573" fillOpacity={0.1} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[250px] flex items-center justify-center text-text-muted text-sm">No data yet</div>
          )}
        </div>

        {/* Lead Status Distribution */}
        <div className="bg-bg-card border border-border rounded-xl p-5">
          <h3 className="font-[var(--font-display)] font-semibold mb-4">Lead Status Distribution</h3>
          {statusData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={statusData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                    {statusData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                  </Pie>
                  <Tooltip {...tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap gap-3 mt-2 justify-center">
                {statusData.map((d, i) => (
                  <div key={d.name} className="flex items-center gap-1.5 text-xs text-text-secondary">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: d.fill }} />
                    {d.name} ({d.value})
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-[250px] flex items-center justify-center text-text-muted text-sm">No data yet</div>
          )}
        </div>

        {/* Lead Sources */}
        <div className="bg-bg-card border border-border rounded-xl p-5">
          <h3 className="font-[var(--font-display)] font-semibold mb-4">Lead Sources</h3>
          {sourceData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={sourceData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3a" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#606075' }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#9090a0' }} width={90} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="value" fill="#6c5ce7" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[250px] flex items-center justify-center text-text-muted text-sm">No data yet</div>
          )}
        </div>

        {/* Call Sentiment */}
        <div className="bg-bg-card border border-border rounded-xl p-5">
          <h3 className="font-[var(--font-display)] font-semibold mb-4">Call Sentiment</h3>
          {sentimentData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={sentimentData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                    {sentimentData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                  </Pie>
                  <Tooltip {...tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap gap-3 mt-2 justify-center">
                {sentimentData.map(d => (
                  <div key={d.name} className="flex items-center gap-1.5 text-xs text-text-secondary">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: d.fill }} />
                    {d.name} ({d.value})
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-[250px] flex items-center justify-center text-text-muted text-sm">No data yet</div>
          )}
        </div>
      </div>

      {/* Peak Hours */}
      {peakHoursData.length > 0 && (
        <div className="bg-bg-card border border-border rounded-xl p-5">
          <h3 className="font-[var(--font-display)] font-semibold mb-4">Peak Lead Hours</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={peakHoursData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3a" />
              <XAxis dataKey="hour" tick={{ fontSize: 10, fill: '#606075' }} />
              <YAxis tick={{ fontSize: 10, fill: '#606075' }} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="count" fill="#a29bfe" radius={[4, 4, 0, 0]} barSize={16} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Top Listings */}
      {data.listing_performance?.length > 0 && (
        <div className="bg-bg-card border border-border rounded-xl p-5">
          <h3 className="font-[var(--font-display)] font-semibold mb-4">Top Performing Listings</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-text-muted text-xs border-b border-border">
                  <th className="text-left pb-3 font-medium">Listing</th>
                  <th className="text-right pb-3 font-medium">Total Leads</th>
                  <th className="text-right pb-3 font-medium">Hot</th>
                  <th className="text-right pb-3 font-medium">Warm</th>
                  <th className="text-right pb-3 font-medium">Quality Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {data.listing_performance.map(lp => (
                  <tr key={lp.id} className="hover:bg-bg-hover/50">
                    <td className="py-3 font-medium">{lp.title}</td>
                    <td className="py-3 text-right text-text-secondary">{lp.total_leads}</td>
                    <td className="py-3 text-right text-hot font-semibold">{lp.hot_leads}</td>
                    <td className="py-3 text-right text-warm font-semibold">{lp.warm_leads}</td>
                    <td className="py-3 text-right">
                      <span className="font-[var(--font-mono)] text-xs">
                        {lp.total_leads > 0 ? Math.round(((lp.hot_leads + lp.warm_leads) / lp.total_leads) * 100) : 0}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
