import { useEffect, useState } from 'react';
import api from '../lib/api';
import { formatPrice, STATUS_CONFIG, timeAgo } from '../lib/utils';
import { Users, PhoneCall, Flame, TrendingUp, Zap, ArrowUpRight, RefreshCw } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [recentLeads, setRecentLeads] = useState([]);
  const [recentCalls, setRecentCalls] = useState([]);
  const [loading, setLoading] = useState(true);

  const [syncing, setSyncing] = useState(false);

  const loadData = async () => {
    try {
      const [sr, lr, cr] = await Promise.all([
        api.get('/leads/stats'),
        api.get('/leads'),
        api.get('/calls?limit=8'),
      ]);
      setStats(sr.data.stats);
      setRecentLeads((lr.data.leads || []).slice(0, 10));
      setRecentCalls(cr.data.calls || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const syncAll = async () => {
    setSyncing(true);
    try {
      const r = await api.post('/calls/sync-all');
      toast.success(`Synced ${r.data.synced} calls, reset ${r.data.reset} stuck leads`);
      loadData();
    } catch (e) {
      toast.error('Sync failed');
    } finally { setSyncing(false); }
  };

  useEffect(() => { loadData(); }, []);

  if (loading) return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-48 bg-bg-card rounded-lg" />
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">{[...Array(6)].map((_, i) => <div key={i} className="h-28 bg-bg-card rounded-xl" />)}</div>
      <div className="grid lg:grid-cols-3 gap-4"><div className="h-80 bg-bg-card rounded-xl" /><div className="lg:col-span-2 h-80 bg-bg-card rounded-xl" /></div>
    </div>
  );

  const cards = [
    { label: 'Total Leads', value: stats?.total || 0, icon: Users, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { label: 'Hot Leads', value: stats?.hot || 0, icon: Flame, color: 'text-hot', bg: 'bg-hot/10' },
    { label: 'Warm Leads', value: stats?.warm || 0, icon: TrendingUp, color: 'text-warm', bg: 'bg-warm/10' },
    { label: "Today's Leads", value: stats?.today || 0, icon: Zap, color: 'text-accent-light', bg: 'bg-accent/10' },
    { label: 'Converted', value: stats?.converted || 0, icon: ArrowUpRight, color: 'text-success', bg: 'bg-success/10' },
    { label: 'Pipeline Value', value: formatPrice(stats?.potential_value || 0), icon: TrendingUp, color: 'text-warm', bg: 'bg-warm/10' },
  ];

  const pieData = [
    { name: 'Hot', value: stats?.hot || 0, color: '#ff6b6b' },
    { name: 'Warm', value: stats?.warm || 0, color: '#ffa502' },
    { name: 'Cold', value: stats?.cold || 0, color: '#70a1ff' },
    { name: 'New', value: stats?.new || 0, color: '#6c5ce7' },
    { name: 'Converted', value: stats?.converted || 0, color: '#2ed573' },
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-[var(--font-display)] text-2xl font-bold">Dashboard</h1>
          <p className="text-text-muted text-sm mt-1">Your lead qualification command center</p>
        </div>
        <button onClick={syncAll} disabled={syncing}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-bg-card border border-border hover:border-border-light text-sm font-medium transition-colors disabled:opacity-50">
          <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
          {syncing ? 'Syncing...' : 'Sync All Calls'}
        </button>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        {cards.map(c => (
          <div key={c.label} className="bg-bg-card border border-border rounded-xl p-4 hover:border-border-light transition-colors">
            <div className={`w-8 h-8 rounded-lg ${c.bg} flex items-center justify-center mb-3`}><c.icon className={`w-4 h-4 ${c.color}`} /></div>
            <div className="text-xl font-bold font-[var(--font-display)]">{typeof c.value === 'number' ? c.value.toLocaleString() : c.value}</div>
            <div className="text-xs text-text-muted mt-0.5">{c.label}</div>
          </div>
        ))}
      </div>
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="bg-bg-card border border-border rounded-xl p-5">
          <h3 className="font-[var(--font-display)] font-semibold mb-4">Lead Funnel</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart><Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value">
                {pieData.map((e, i) => <Cell key={i} fill={e.color} />)}
              </Pie><Tooltip contentStyle={{ background: '#1a1a25', border: '1px solid #2a2a3a', borderRadius: 8, fontSize: 12 }} /></PieChart>
            </ResponsiveContainer>
          ) : <div className="h-[200px] flex items-center justify-center text-text-muted text-sm">No leads yet</div>}
          <div className="flex flex-wrap gap-3 mt-3">{pieData.map(d => (
            <div key={d.name} className="flex items-center gap-1.5 text-xs text-text-secondary"><div className="w-2 h-2 rounded-full" style={{ background: d.color }} />{d.name} ({d.value})</div>
          ))}</div>
        </div>
        <div className="lg:col-span-2 bg-bg-card border border-border rounded-xl p-5">
          <h3 className="font-[var(--font-display)] font-semibold mb-4">Recent Leads</h3>
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {recentLeads.length > 0 ? recentLeads.map(lead => {
              const sc = STATUS_CONFIG[lead.status] || STATUS_CONFIG.new;
              return (
                <div key={lead.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-bg-hover transition-colors">
                  <div className={`w-2 h-2 rounded-full ${sc.dot}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm truncate">{lead.name}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${sc.color}`}>{sc.label}</span>
                    </div>
                    <p className="text-xs text-text-muted truncate">{lead.listings?.title || 'No listing'} • {lead.phone}</p>
                  </div>
                  <div className="text-right">
                    {lead.qualification_score > 0 && <div className="text-sm font-bold font-[var(--font-mono)]">{lead.qualification_score}%</div>}
                    <div className="text-[10px] text-text-muted">{timeAgo(lead.created_at)}</div>
                  </div>
                </div>
              );
            }) : <div className="text-center text-text-muted text-sm py-8">No leads yet. Add listings and start importing leads!</div>}
          </div>
        </div>
      </div>
      <div className="bg-bg-card border border-border rounded-xl p-5">
        <h3 className="font-[var(--font-display)] font-semibold mb-4">Recent Calls</h3>
        {recentCalls.length > 0 ? (
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="text-text-muted text-xs border-b border-border">
              <th className="text-left pb-3 font-medium">Lead</th><th className="text-left pb-3 font-medium">Listing</th>
              <th className="text-left pb-3 font-medium">Status</th><th className="text-left pb-3 font-medium">Duration</th><th className="text-left pb-3 font-medium">Time</th>
            </tr></thead>
            <tbody className="divide-y divide-border/50">{recentCalls.map(c => (
              <tr key={c.id} className="hover:bg-bg-hover/50">
                <td className="py-3">{c.leads?.name || '—'}</td>
                <td className="py-3 text-text-secondary">{c.listings?.title || '—'}</td>
                <td className="py-3"><span className={`text-xs px-2 py-0.5 rounded-full ${c.status==='completed'?'bg-success/20 text-success':c.status==='failed'?'bg-danger/20 text-danger':'bg-blue-500/20 text-blue-400'}`}>{c.status}</span></td>
                <td className="py-3 font-[var(--font-mono)] text-xs">{c.duration_seconds ? `${c.duration_seconds}s` : '—'}</td>
                <td className="py-3 text-text-muted text-xs">{timeAgo(c.started_at)}</td>
              </tr>
            ))}</tbody>
          </table></div>
        ) : <div className="text-center text-text-muted text-sm py-8">No calls yet. Add leads and trigger your first AI call!</div>}
      </div>
    </div>
  );
}
