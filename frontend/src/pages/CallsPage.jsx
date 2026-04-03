import { useEffect, useState } from 'react';
import api from '../lib/api';
import { formatDuration, timeAgo } from '../lib/utils';
import { PhoneCall, X, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';

export default function CallsPage() {
  const [calls, setCalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sel, setSel] = useState(null);
  const [syncing, setSyncing] = useState(null);

  useEffect(() => { load(); }, []);
  const load = async () => { try { const r = await api.get('/calls'); setCalls(r.data.calls||[]); } catch(e){} finally { setLoading(false); } };

  const open = async (c) => { try { const r = await api.get(`/calls/${c.id}`); setSel(r.data.call); } catch(e) { setSel(c); } };

  const sync = async (e, c) => {
    e.stopPropagation();
    setSyncing(c.id);
    try {
      const r = await api.post(`/calls/${c.id}/sync`);
      setSel(r.data.call);
      setCalls(prev => prev.map(x => x.id === c.id ? { ...x, ...r.data.call } : x));
      toast.success('Call results synced!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Sync failed');
    } finally { setSyncing(null); }
  };

  if (loading) return <div className="animate-pulse space-y-4"><div className="h-8 w-48 bg-bg-card rounded-lg" /><div className="h-96 bg-bg-card rounded-xl" /></div>;

  return (
    <div className="space-y-5">
      <div><h1 className="font-[var(--font-display)] text-2xl font-bold">Call Logs</h1><p className="text-text-muted text-sm mt-1">{calls.length} total calls</p></div>
      {calls.length > 0 ? (
        <div className="space-y-2">{calls.map(c=>(
          <div key={c.id} onClick={()=>open(c)} className="bg-bg-card border border-border rounded-xl p-4 hover:border-border-light cursor-pointer">
            <div className="flex items-center gap-4">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${c.status==='completed'?'bg-success/10':c.status==='failed'?'bg-danger/10':'bg-blue-500/10'}`}>
                <PhoneCall className={`w-5 h-5 ${c.status==='completed'?'text-success':c.status==='failed'?'text-danger':'text-blue-400'}`} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm">{c.leads?.name||'Unknown'}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${c.status==='completed'?'bg-success/20 text-success':c.status==='failed'?'bg-danger/20 text-danger':'bg-blue-500/20 text-blue-400'}`}>{c.status}</span>
                  {c.sentiment && <span className={`text-[10px] px-2 py-0.5 rounded-full ${c.sentiment==='positive'?'bg-success/10 text-success':c.sentiment==='negative'?'bg-danger/10 text-danger':'bg-bg-hover text-text-muted'}`}>{c.sentiment}</span>}
                </div>
                <p className="text-xs text-text-muted mt-0.5">{c.listings?.title||'No listing'} • {c.leads?.phone||''}</p>
                {c.summary && <p className="text-xs text-text-secondary mt-1 line-clamp-1">{c.summary}</p>}
              </div>
              <div className="text-right flex-shrink-0 flex items-center gap-2">
                <div>
                  <div className="font-[var(--font-mono)] text-xs text-text-secondary">{formatDuration(c.duration_seconds)}</div>
                  <div className="text-[10px] text-text-muted mt-0.5">{timeAgo(c.started_at)}</div>
                </div>
                <button onClick={(e) => sync(e, c)} disabled={syncing === c.id}
                  className="p-1.5 rounded-md hover:bg-bg-hover text-text-muted hover:text-text-primary transition-colors" title="Sync results from Bolna">
                  <RefreshCw className={`w-3.5 h-3.5 ${syncing === c.id ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>
          </div>
        ))}</div>
      ) : (
        <div className="bg-bg-card border border-border rounded-xl p-12 text-center">
          <PhoneCall className="w-12 h-12 text-text-muted mx-auto mb-4" />
          <h3 className="font-[var(--font-display)] font-semibold text-lg mb-2">No calls yet</h3>
          <p className="text-text-muted text-sm">Go to Lead Pipeline and trigger your first AI call!</p>
        </div>
      )}
      {sel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={()=>setSel(null)}>
          <div className="bg-bg-secondary border border-border rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto" onClick={e=>e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-border sticky top-0 bg-bg-secondary z-10">
              <div><h3 className="font-[var(--font-display)] font-semibold text-lg">Call Details</h3><p className="text-xs text-text-muted mt-0.5">{sel.leads?.name} • {sel.listings?.title||''}</p></div>
              <button onClick={()=>setSel(null)} className="p-1.5 rounded-md hover:bg-bg-hover"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <MC label="Status" value={sel.status} /><MC label="Duration" value={formatDuration(sel.duration_seconds)} />
                <MC label="Sentiment" value={sel.sentiment||'—'} /><MC label="Type" value={sel.call_type||'qualification'} />
              </div>
              {sel.qualification_answers && Object.keys(sel.qualification_answers).length>0 && (
                <div><h4 className="font-[var(--font-display)] font-semibold text-sm mb-3">Qualification Data</h4>
                  <div className="bg-bg-card border border-border rounded-xl p-4 space-y-2">
                    {Object.entries(sel.qualification_answers).map(([k,v])=><div key={k} className="flex justify-between text-sm"><span className="text-text-muted capitalize">{k.replace(/_/g,' ')}</span><span className="font-medium">{String(v)}</span></div>)}
                  </div>
                </div>
              )}
              {sel.summary && <div><h4 className="font-[var(--font-display)] font-semibold text-sm mb-3">Summary</h4><div className="bg-bg-card border border-border rounded-xl p-4"><p className="text-sm text-text-secondary leading-relaxed">{sel.summary}</p></div></div>}
              {sel.transcript && <div><h4 className="font-[var(--font-display)] font-semibold text-sm mb-3">Transcript</h4><div className="bg-bg-card border border-border rounded-xl p-4 max-h-[300px] overflow-y-auto"><pre className="text-xs text-text-secondary whitespace-pre-wrap font-[var(--font-mono)] leading-relaxed">{sel.transcript}</pre></div></div>}
              {sel.recording_url && <div><h4 className="font-[var(--font-display)] font-semibold text-sm mb-3">Recording</h4><audio controls className="w-full" src={sel.recording_url} /></div>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MC({ label, value }) {
  return (<div className="bg-bg-card border border-border rounded-lg p-3"><div className="text-[10px] text-text-muted uppercase tracking-wide">{label}</div><div className="text-sm font-medium mt-0.5 capitalize">{value}</div></div>);
}
