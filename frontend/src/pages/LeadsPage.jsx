import { useEffect, useState } from 'react';
import api from '../lib/api';
import { formatPrice, STATUS_CONFIG, SOURCE_CONFIG, timeAgo } from '../lib/utils';
import { Plus, Search, Phone, X, PhoneCall, User, MapPin, IndianRupee, Clock } from 'lucide-react';
import toast from 'react-hot-toast';

const STATUSES = ['new','calling','hot','warm','cold','converted','lost'];
const SOURCES = ['99acres','magicbricks','housing','manual','website','referral'];

export default function LeadsPage() {
  const [leads, setLeads] = useState([]);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('board');
  const [showForm, setShowForm] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);
  const [leadCalls, setLeadCalls] = useState([]);
  const [filters, setFilters] = useState({ status:'', listing_id:'', search:'' });
  const [form, setForm] = useState({ name:'', phone:'', email:'', listing_id:'', source:'manual' });
  const [callingLead, setCallingLead] = useState(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [lr, li] = await Promise.all([api.get('/leads'), api.get('/listings')]);
      setLeads(lr.data.leads||[]); setListings(li.data.listings||[]);
    } catch(e) { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  const addLead = async (e) => {
    e.preventDefault();
    try { await api.post('/leads', form); toast.success('Lead added!'); setShowForm(false); setForm({ name:'',phone:'',email:'',listing_id:'',source:'manual' }); loadData(); }
    catch(e) { toast.error(e.response?.data?.error||'Failed'); }
  };

  const handleCall = async (id) => {
    setCallingLead(id);
    try { await api.post('/calls/initiate', { lead_id: id }); toast.success('AI agent is calling the lead!'); loadData(); }
    catch(e) { toast.error(e.response?.data?.error||'Failed to call'); }
    finally { setCallingLead(null); }
  };

  const changeStatus = async (id, s) => {
    try { await api.put(`/leads/${id}/status`, { status: s }); loadData(); }
    catch(e) { toast.error('Failed'); }
  };

  const openDetail = async (lead) => {
    setSelectedLead(lead);
    try { const r = await api.get(`/leads/${lead.id}`); setSelectedLead(r.data.lead); setLeadCalls(r.data.calls||[]); }
    catch(e) { console.error(e); }
  };

  const fl = leads.filter(l => {
    if (filters.status && l.status !== filters.status) return false;
    if (filters.listing_id && l.listing_id !== filters.listing_id) return false;
    if (filters.search) { const s=filters.search.toLowerCase(); if(!l.name.toLowerCase().includes(s)&&!l.phone.includes(s)) return false; }
    return true;
  });

  const cols = ['new','hot','warm','cold','converted'];

  if (loading) return <div className="animate-pulse space-y-4"><div className="h-8 w-48 bg-bg-card rounded-lg" /><div className="h-96 bg-bg-card rounded-xl" /></div>;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div><h1 className="font-[var(--font-display)] text-2xl font-bold">Lead Pipeline</h1><p className="text-text-muted text-sm mt-1">{leads.length} total leads</p></div>
        <div className="flex items-center gap-2">
          <div className="flex bg-bg-card border border-border rounded-lg p-0.5">
            {['board','list'].map(v=><button key={v} onClick={()=>setView(v)} className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${view===v?'bg-accent/15 text-accent-light':'text-text-muted hover:text-text-primary'}`}>{v==='board'?'Board':'List'}</button>)}
          </div>
          <button onClick={()=>setShowForm(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-accent hover:bg-accent/80 text-white text-sm font-medium"><Plus className="w-4 h-4" /> Add Lead</button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <input placeholder="Search leads..." value={filters.search} onChange={e=>setFilters(p=>({...p,search:e.target.value}))} className="w-full pl-9 pr-3 py-2 rounded-lg bg-bg-card border border-border text-sm focus:outline-none focus:border-accent" />
        </div>
        <select value={filters.listing_id} onChange={e=>setFilters(p=>({...p,listing_id:e.target.value}))} className="px-3 py-2 rounded-lg bg-bg-card border border-border text-sm text-text-secondary">
          <option value="">All Listings</option>
          {listings.map(l=><option key={l.id} value={l.id}>{l.title}</option>)}
        </select>
      </div>

      {view === 'board' ? (
        <div className="flex gap-3 overflow-x-auto pb-4">
          {cols.map(status => {
            const sc = STATUS_CONFIG[status]; const cl = fl.filter(l=>l.status===status);
            return (
              <div key={status} className="min-w-[260px] flex-1">
                <div className="flex items-center gap-2 mb-3 px-1">
                  <div className={`w-2 h-2 rounded-full ${sc.dot}`} /><span className="text-sm font-semibold">{sc.label}</span>
                  <span className="text-xs text-text-muted bg-bg-card px-2 py-0.5 rounded-full">{cl.length}</span>
                </div>
                <div className="space-y-2">
                  {cl.map(lead => (
                    <div key={lead.id} onClick={()=>openDetail(lead)} className="bg-bg-card border border-border rounded-xl p-3.5 cursor-pointer hover:border-border-light transition-all group">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium text-sm">{lead.name}</h4>
                        {lead.qualification_score > 0 && <span className={`text-xs font-bold font-[var(--font-mono)] ${lead.qualification_score>=70?'text-hot':lead.qualification_score>=40?'text-warm':'text-cold'}`}>{lead.qualification_score}%</span>}
                      </div>
                      <p className="text-xs text-text-muted mb-2">{lead.listings?.title||'No listing'}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-text-muted">{timeAgo(lead.created_at)}</span>
                        <button onClick={e=>{e.stopPropagation();handleCall(lead.id);}} disabled={callingLead===lead.id} className="p-1.5 rounded-md bg-success/10 text-success hover:bg-success/20 opacity-0 group-hover:opacity-100 disabled:opacity-50"><Phone className="w-3 h-3" /></button>
                      </div>
                    </div>
                  ))}
                  {cl.length===0 && <div className="text-center py-8 text-text-muted text-xs border border-dashed border-border rounded-xl">No leads</div>}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-bg-card border border-border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead><tr className="text-text-muted text-xs border-b border-border bg-bg-secondary/50">
              <th className="text-left p-3 font-medium">Name</th><th className="text-left p-3 font-medium">Phone</th><th className="text-left p-3 font-medium">Listing</th>
              <th className="text-left p-3 font-medium">Status</th><th className="text-left p-3 font-medium">Score</th><th className="text-left p-3 font-medium">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-border/50">
              {fl.map(lead => { const sc=STATUS_CONFIG[lead.status]; return (
                <tr key={lead.id} className="hover:bg-bg-hover/50 cursor-pointer" onClick={()=>openDetail(lead)}>
                  <td className="p-3 font-medium">{lead.name}</td>
                  <td className="p-3 text-text-secondary font-[var(--font-mono)] text-xs">{lead.phone}</td>
                  <td className="p-3 text-text-secondary text-xs">{lead.listings?.title||'—'}</td>
                  <td className="p-3"><select value={lead.status} onClick={e=>e.stopPropagation()} onChange={e=>changeStatus(lead.id,e.target.value)} className={`text-xs px-2 py-1 rounded-full border-0 cursor-pointer ${sc.color}`} style={{background:'transparent'}}>{STATUSES.map(s=><option key={s} value={s}>{STATUS_CONFIG[s].label}</option>)}</select></td>
                  <td className="p-3">{lead.qualification_score>0?<span className={`font-bold font-[var(--font-mono)] text-xs ${lead.qualification_score>=70?'text-hot':lead.qualification_score>=40?'text-warm':'text-cold'}`}>{lead.qualification_score}%</span>:<span className="text-text-muted">—</span>}</td>
                  <td className="p-3"><button onClick={e=>{e.stopPropagation();handleCall(lead.id);}} disabled={callingLead===lead.id} className="p-2 rounded-lg bg-success/10 text-success hover:bg-success/20 disabled:opacity-50"><PhoneCall className="w-3.5 h-3.5" /></button></td>
                </tr>
              );})}
            </tbody>
          </table>
          {fl.length===0 && <div className="text-center py-12 text-text-muted text-sm">No leads found</div>}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-bg-secondary border border-border rounded-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-border"><h3 className="font-[var(--font-display)] font-semibold text-lg">Add New Lead</h3><button onClick={()=>setShowForm(false)} className="p-1.5 rounded-md hover:bg-bg-hover"><X className="w-4 h-4" /></button></div>
            <form onSubmit={addLead} className="p-5 space-y-4">
              <Inp label="Name" value={form.name} onChange={v=>setForm(p=>({...p,name:v}))} required />
              <Inp label="Phone" value={form.phone} onChange={v=>setForm(p=>({...p,phone:v}))} type="tel" required />
              <Inp label="Email" value={form.email} onChange={v=>setForm(p=>({...p,email:v}))} type="email" />
              <div><label className="block text-xs font-medium text-text-secondary mb-1.5">Listing</label><select value={form.listing_id} onChange={e=>setForm(p=>({...p,listing_id:e.target.value}))} className="w-full px-3 py-2.5 rounded-lg bg-bg-card border border-border text-sm"><option value="">Select listing</option>{listings.map(l=><option key={l.id} value={l.id}>{l.title} — {formatPrice(l.price)}</option>)}</select></div>
              <div><label className="block text-xs font-medium text-text-secondary mb-1.5">Source</label><select value={form.source} onChange={e=>setForm(p=>({...p,source:e.target.value}))} className="w-full px-3 py-2.5 rounded-lg bg-bg-card border border-border text-sm">{SOURCES.map(s=><option key={s} value={s}>{SOURCE_CONFIG[s]?.label||s}</option>)}</select></div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={()=>setShowForm(false)} className="flex-1 py-2.5 rounded-lg border border-border text-sm font-medium hover:bg-bg-hover">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 rounded-lg bg-accent hover:bg-accent/80 text-white text-sm font-medium">Add Lead</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedLead && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60" onClick={()=>setSelectedLead(null)}>
          <div className="w-full max-w-md bg-bg-secondary border-l border-border h-full overflow-y-auto" onClick={e=>e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-border sticky top-0 bg-bg-secondary z-10"><h3 className="font-[var(--font-display)] font-semibold text-lg">{selectedLead.name}</h3><button onClick={()=>setSelectedLead(null)} className="p-1.5 rounded-md hover:bg-bg-hover"><X className="w-4 h-4" /></button></div>
            <div className="p-5 space-y-5">
              <div className="space-y-3">
                <IR icon={Phone} label="Phone" value={selectedLead.phone} />
                <IR icon={User} label="Email" value={selectedLead.email||'—'} />
                <IR icon={MapPin} label="Location" value={selectedLead.preferred_location||'—'} />
                <IR icon={IndianRupee} label="Budget" value={selectedLead.budget_min||selectedLead.budget_max ? `${formatPrice(selectedLead.budget_min)} - ${formatPrice(selectedLead.budget_max)}` : '—'} />
                <IR icon={Clock} label="Timeline" value={selectedLead.timeline||'—'} />
              </div>
              {selectedLead.qualification_score > 0 && (
                <div className="bg-bg-card border border-border rounded-xl p-4">
                  <div className="text-xs text-text-muted mb-2">Qualification Score</div>
                  <div className="flex items-center gap-3">
                    <div className={`text-3xl font-bold font-[var(--font-display)] ${selectedLead.qualification_score>=70?'text-hot':selectedLead.qualification_score>=40?'text-warm':'text-cold'}`}>{selectedLead.qualification_score}%</div>
                    <div className="flex-1 h-2 bg-bg-hover rounded-full overflow-hidden"><div className={`h-full rounded-full ${selectedLead.qualification_score>=70?'bg-hot':selectedLead.qualification_score>=40?'bg-warm':'bg-cold'}`} style={{width:`${selectedLead.qualification_score}%`}} /></div>
                  </div>
                </div>
              )}
              {selectedLead.notes && <div className="bg-bg-card border border-border rounded-xl p-4"><div className="text-xs text-text-muted mb-2">Notes</div><p className="text-sm text-text-secondary">{selectedLead.notes}</p></div>}
              <div>
                <h4 className="font-[var(--font-display)] font-semibold mb-3">Call History</h4>
                {leadCalls.length > 0 ? <div className="space-y-2">{leadCalls.map(c=>(
                  <div key={c.id} className="bg-bg-card border border-border rounded-xl p-3.5">
                    <div className="flex items-center justify-between mb-2"><span className={`text-xs px-2 py-0.5 rounded-full ${c.status==='completed'?'bg-success/20 text-success':'bg-danger/20 text-danger'}`}>{c.status}</span><span className="text-xs text-text-muted">{timeAgo(c.started_at)}</span></div>
                    {c.summary && <p className="text-xs text-text-secondary mb-2">{c.summary}</p>}
                    {c.duration_seconds>0 && <span className="text-[10px] text-text-muted font-[var(--font-mono)]">Duration: {c.duration_seconds}s</span>}
                  </div>
                ))}</div> : <div className="text-center py-6 text-text-muted text-xs border border-dashed border-border rounded-xl">No calls yet</div>}
              </div>
              <button onClick={()=>handleCall(selectedLead.id)} disabled={callingLead===selectedLead.id} className="w-full flex items-center justify-center gap-2 py-3 rounded-lg bg-success/15 text-success hover:bg-success/25 font-medium text-sm disabled:opacity-50"><PhoneCall className="w-4 h-4" />{callingLead===selectedLead.id?'Calling...':'Call with AI Agent'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Inp({ label, value, onChange, type='text', required }) {
  return (<div><label className="block text-xs font-medium text-text-secondary mb-1.5">{label}</label><input type={type} value={value} onChange={e=>onChange(e.target.value)} required={required} className="w-full px-3 py-2.5 rounded-lg bg-bg-card border border-border text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30" /></div>);
}
function IR({ icon: Icon, label, value }) {
  return (<div className="flex items-center gap-3"><Icon className="w-4 h-4 text-text-muted flex-shrink-0" /><div><div className="text-[10px] text-text-muted uppercase tracking-wide">{label}</div><div className="text-sm">{value}</div></div></div>);
}
