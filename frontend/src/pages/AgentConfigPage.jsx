import { useEffect, useState } from 'react';
import api from '../lib/api';
import { Settings, Plus, Trash2, Save, Bot, Clock, MessageCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AgentConfigPage() {
  const [listings, setListings] = useState([]);
  const [selListing, setSelListing] = useState(null);
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newQ, setNewQ] = useState('');

  useEffect(() => { load(); }, []);

  const load = async () => {
    try { const r = await api.get('/listings'); setListings(r.data.listings||[]); if(r.data.listings?.length>0) sel(r.data.listings[0]); }
    catch(e){} finally { setLoading(false); }
  };

  const sel = async (l) => {
    setSelListing(l);
    try { const r = await api.get(`/agent-config/${l.id}`); setConfig(r.data.config); }
    catch(e) { setConfig(null); }
  };

  const save = async () => {
    if(!selListing||!config) return; setSaving(true);
    try { await api.put(`/agent-config/${selListing.id}`, config); toast.success('Saved!'); }
    catch(e) { toast.error('Failed'); }
    finally { setSaving(false); }
  };

  const addQ = () => { if(!newQ.trim()) return; setConfig(p=>({...p,custom_questions:[...(p.custom_questions||[]),newQ.trim()]})); setNewQ(''); };
  const rmQ = (i) => setConfig(p=>({...p,custom_questions:p.custom_questions.filter((_,x)=>x!==i)}));

  if (loading) return <div className="animate-pulse space-y-4"><div className="h-8 w-48 bg-bg-card rounded-lg" /><div className="h-96 bg-bg-card rounded-xl" /></div>;

  return (
    <div className="space-y-5">
      <div><h1 className="font-[var(--font-display)] text-2xl font-bold">Agent Configuration</h1><p className="text-text-muted text-sm mt-1">Customize your AI voice agent per listing</p></div>
      {listings.length===0 ? (
        <div className="bg-bg-card border border-border rounded-xl p-12 text-center"><Settings className="w-12 h-12 text-text-muted mx-auto mb-4" /><h3 className="font-[var(--font-display)] font-semibold text-lg mb-2">No listings to configure</h3><p className="text-text-muted text-sm">Create a listing first.</p></div>
      ) : (
        <div className="grid lg:grid-cols-4 gap-5">
          <div className="space-y-2">
            <h3 className="text-xs font-medium text-text-muted uppercase tracking-wide px-1 mb-3">Select Listing</h3>
            {listings.map(l=>(
              <button key={l.id} onClick={()=>sel(l)} className={`w-full text-left p-3 rounded-xl border transition-all text-sm ${selListing?.id===l.id?'bg-accent/10 border-accent/30 text-accent-light':'bg-bg-card border-border hover:border-border-light'}`}>
                <div className="font-medium">{l.title}</div><div className="text-xs text-text-muted mt-0.5">{l.property_type} • {l.location}</div>
              </button>
            ))}
          </div>
          {config ? (
            <div className="lg:col-span-3 space-y-5">
              <div className="bg-bg-card border border-border rounded-xl p-5">
                <div className="flex items-center gap-2 mb-4"><Bot className="w-4 h-4 text-accent-light" /><h3 className="font-[var(--font-display)] font-semibold">Agent Persona</h3></div>
                <div className="grid sm:grid-cols-3 gap-4">
                  <div><label className="block text-xs font-medium text-text-secondary mb-1.5">Agent Name</label><input value={config.agent_name||''} onChange={e=>setConfig(p=>({...p,agent_name:e.target.value}))} className="w-full px-3 py-2.5 rounded-lg bg-bg-secondary border border-border text-sm focus:outline-none focus:border-accent" /></div>
                  <div><label className="block text-xs font-medium text-text-secondary mb-1.5">Tone</label><select value={config.agent_tone||'professional'} onChange={e=>setConfig(p=>({...p,agent_tone:e.target.value}))} className="w-full px-3 py-2.5 rounded-lg bg-bg-secondary border border-border text-sm focus:outline-none focus:border-accent"><option value="professional">Professional</option><option value="friendly">Friendly</option><option value="casual">Casual</option></select></div>
                  <div><label className="block text-xs font-medium text-text-secondary mb-1.5">Language</label><select value={config.language||'english'} onChange={e=>setConfig(p=>({...p,language:e.target.value}))} className="w-full px-3 py-2.5 rounded-lg bg-bg-secondary border border-border text-sm focus:outline-none focus:border-accent"><option value="english">English</option><option value="hindi">Hindi</option><option value="hinglish">Hinglish</option></select></div>
                </div>
                <div className="mt-4"><label className="block text-xs font-medium text-text-secondary mb-1.5">Custom Intro</label><textarea value={config.custom_intro||''} onChange={e=>setConfig(p=>({...p,custom_intro:e.target.value}))} placeholder="e.g. Mention 10% festive discount..." rows={2} className="w-full px-3 py-2.5 rounded-lg bg-bg-secondary border border-border text-sm focus:outline-none focus:border-accent resize-none" /></div>
              </div>
              <div className="bg-bg-card border border-border rounded-xl p-5">
                <div className="flex items-center gap-2 mb-4"><Clock className="w-4 h-4 text-accent-light" /><h3 className="font-[var(--font-display)] font-semibold">Call Settings</h3></div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div><label className="block text-xs font-medium text-text-secondary mb-1.5">Start Time</label><input type="time" value={config.working_hours_start||'09:00'} onChange={e=>setConfig(p=>({...p,working_hours_start:e.target.value}))} className="w-full px-3 py-2.5 rounded-lg bg-bg-secondary border border-border text-sm focus:outline-none focus:border-accent" /></div>
                  <div><label className="block text-xs font-medium text-text-secondary mb-1.5">End Time</label><input type="time" value={config.working_hours_end||'21:00'} onChange={e=>setConfig(p=>({...p,working_hours_end:e.target.value}))} className="w-full px-3 py-2.5 rounded-lg bg-bg-secondary border border-border text-sm focus:outline-none focus:border-accent" /></div>
                  <div><label className="block text-xs font-medium text-text-secondary mb-1.5">Max Duration (sec)</label><input type="number" value={config.max_call_duration_seconds||180} onChange={e=>setConfig(p=>({...p,max_call_duration_seconds:parseInt(e.target.value)}))} className="w-full px-3 py-2.5 rounded-lg bg-bg-secondary border border-border text-sm focus:outline-none focus:border-accent" /></div>
                  <div><label className="block text-xs font-medium text-text-secondary mb-1.5">Follow-up (days)</label><input type="number" value={config.follow_up_days||3} onChange={e=>setConfig(p=>({...p,follow_up_days:parseInt(e.target.value)}))} className="w-full px-3 py-2.5 rounded-lg bg-bg-secondary border border-border text-sm focus:outline-none focus:border-accent" /></div>
                </div>
              </div>
              <div className="bg-bg-card border border-border rounded-xl p-5">
                <div className="flex items-center gap-2 mb-4"><MessageCircle className="w-4 h-4 text-accent-light" /><h3 className="font-[var(--font-display)] font-semibold">Custom Questions</h3></div>
                <p className="text-xs text-text-muted mb-4">Added in addition to default questions (budget, timeline, location, loan, site visit).</p>
                {config.custom_questions?.length>0 && <div className="space-y-2 mb-4">{config.custom_questions.map((q,i)=>(
                  <div key={i} className="flex items-center gap-2 bg-bg-secondary border border-border rounded-lg p-3">
                    <span className="text-xs font-bold text-text-muted font-[var(--font-mono)] w-6">{i+1}.</span><span className="flex-1 text-sm">{q}</span>
                    <button onClick={()=>rmQ(i)} className="p-1 rounded hover:bg-bg-hover text-text-muted hover:text-danger"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                ))}</div>}
                <div className="flex gap-2">
                  <input value={newQ} onChange={e=>setNewQ(e.target.value)} onKeyDown={e=>e.key==='Enter'&&(e.preventDefault(),addQ())} placeholder="e.g. Furnished or unfurnished?" className="flex-1 px-3 py-2.5 rounded-lg bg-bg-secondary border border-border text-sm focus:outline-none focus:border-accent" />
                  <button onClick={addQ} className="px-4 py-2.5 rounded-lg border border-border hover:bg-bg-hover text-sm font-medium"><Plus className="w-4 h-4" /></button>
                </div>
              </div>
              <button onClick={save} disabled={saving} className="flex items-center gap-2 px-6 py-3 rounded-lg bg-accent hover:bg-accent/80 text-white font-medium text-sm disabled:opacity-50"><Save className="w-4 h-4" />{saving?'Saving...':'Save Configuration'}</button>
            </div>
          ) : <div className="lg:col-span-3 bg-bg-card border border-border rounded-xl p-12 text-center"><p className="text-text-muted">Select a listing to configure</p></div>}
        </div>
      )}
    </div>
  );
}
