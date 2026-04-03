import { useEffect, useState } from 'react';
import api from '../lib/api';
import { formatPrice } from '../lib/utils';
import { Plus, Pencil, Trash2, X, Building2, MapPin, IndianRupee, Maximize2, ToggleLeft, ToggleRight } from 'lucide-react';
import toast from 'react-hot-toast';

const PROPERTY_TYPES = ['1BHK','2BHK','3BHK','4BHK','Villa','Plot','Commercial','Penthouse'];
const AMENITY_OPTIONS = ['Parking','Gym','Pool','Garden','Security','Lift','Power Backup','Club House','Play Area','Balcony'];

export default function ListingsPage() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(df());

  function df() { return { title:'', property_type:'2BHK', location:'', city:'', price:'', area_sqft:'', amenities:[], description:'' }; }

  useEffect(() => { load(); }, []);

  const load = async () => {
    try { const r = await api.get('/listings'); setListings(r.data.listings||[]); }
    catch(e) { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  const submit = async (e) => {
    e.preventDefault();
    try {
      const p = { ...form, price: parseInt(form.price), area_sqft: form.area_sqft ? parseInt(form.area_sqft) : null };
      if (editing) { await api.put(`/listings/${editing}`, p); toast.success('Updated'); }
      else { await api.post('/listings', p); toast.success('Created'); }
      setShowForm(false); setEditing(null); setForm(df()); load();
    } catch(e) { toast.error(e.response?.data?.error || 'Failed'); }
  };

  const edit = (l) => {
    setForm({ title:l.title, property_type:l.property_type, location:l.location, city:l.city, price:l.price.toString(), area_sqft:l.area_sqft?.toString()||'', amenities:l.amenities||[], description:l.description||'' });
    setEditing(l.id); setShowForm(true);
  };

  const del = async (id) => {
    if (!confirm('Delete this listing?')) return;
    try { await api.delete(`/listings/${id}`); toast.success('Deleted'); load(); }
    catch(e) { toast.error('Failed'); }
  };

  const toggle = async (l) => {
    try { await api.put(`/listings/${l.id}`, { is_active: !l.is_active }); load(); }
    catch(e) { toast.error('Failed'); }
  };

  const toggleAmenity = (a) => setForm(p => ({ ...p, amenities: p.amenities.includes(a) ? p.amenities.filter(x=>x!==a) : [...p.amenities, a] }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="font-[var(--font-display)] text-2xl font-bold">Listings</h1><p className="text-text-muted text-sm mt-1">Manage your property listings</p></div>
        <button onClick={() => { setForm(df()); setEditing(null); setShowForm(true); }} className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-accent hover:bg-accent/80 text-white text-sm font-medium transition-colors"><Plus className="w-4 h-4" /> Add Listing</button>
      </div>
      {loading ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{[...Array(3)].map((_,i)=><div key={i} className="h-56 bg-bg-card rounded-xl animate-pulse" />)}</div>
      ) : listings.length > 0 ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {listings.map(l => (
            <div key={l.id} className={`bg-bg-card border rounded-xl p-5 transition-all hover:border-border-light ${l.is_active ? 'border-border' : 'border-border opacity-60'}`}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2 py-0.5 rounded-md bg-accent/15 text-accent-light font-medium">{l.property_type}</span>
                  {!l.is_active && <span className="text-xs px-2 py-0.5 rounded-md bg-danger/15 text-danger font-medium">Inactive</span>}
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={()=>toggle(l)} className="p-1.5 rounded-md hover:bg-bg-hover text-text-muted">{l.is_active ? <ToggleRight className="w-4 h-4 text-success" /> : <ToggleLeft className="w-4 h-4" />}</button>
                  <button onClick={()=>edit(l)} className="p-1.5 rounded-md hover:bg-bg-hover text-text-muted"><Pencil className="w-3.5 h-3.5" /></button>
                  <button onClick={()=>del(l.id)} className="p-1.5 rounded-md hover:bg-bg-hover text-text-muted hover:text-danger"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <h3 className="font-[var(--font-display)] font-semibold text-lg mb-2">{l.title}</h3>
              <div className="space-y-1.5 text-sm text-text-secondary">
                <div className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5" />{l.location}, {l.city}</div>
                <div className="flex items-center gap-2"><IndianRupee className="w-3.5 h-3.5" />{formatPrice(l.price)}</div>
                {l.area_sqft && <div className="flex items-center gap-2"><Maximize2 className="w-3.5 h-3.5" />{l.area_sqft} sqft</div>}
              </div>
              {l.amenities?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {l.amenities.slice(0,4).map(a=><span key={a} className="text-[10px] px-2 py-0.5 rounded-full bg-bg-hover text-text-muted">{a}</span>)}
                  {l.amenities.length > 4 && <span className="text-[10px] px-2 py-0.5 rounded-full bg-bg-hover text-text-muted">+{l.amenities.length-4}</span>}
                </div>
              )}
              <div className="mt-4 pt-3 border-t border-border text-xs text-text-muted">{l.leads?.[0]?.count||0} leads</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-bg-card border border-border rounded-xl p-12 text-center">
          <Building2 className="w-12 h-12 text-text-muted mx-auto mb-4" />
          <h3 className="font-[var(--font-display)] font-semibold text-lg mb-2">No listings yet</h3>
          <p className="text-text-muted text-sm mb-4">Add your first property listing to start qualifying leads</p>
          <button onClick={()=>setShowForm(true)} className="px-4 py-2 rounded-lg bg-accent hover:bg-accent/80 text-white text-sm font-medium">Add Your First Listing</button>
        </div>
      )}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-bg-secondary border border-border rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <h3 className="font-[var(--font-display)] font-semibold text-lg">{editing ? 'Edit' : 'New'} Listing</h3>
              <button onClick={()=>{setShowForm(false);setEditing(null);}} className="p-1.5 rounded-md hover:bg-bg-hover"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={submit} className="p-5 space-y-4">
              <Inp label="Title" value={form.title} onChange={v=>setForm(p=>({...p,title:v}))} placeholder="e.g. Premium 2BHK in Andheri West" required />
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-text-secondary mb-1.5">Type</label>
                  <select value={form.property_type} onChange={e=>setForm(p=>({...p,property_type:e.target.value}))} className="w-full px-3 py-2.5 rounded-lg bg-bg-card border border-border text-sm focus:outline-none focus:border-accent">
                    {PROPERTY_TYPES.map(t=><option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <Inp label="Price (₹)" value={form.price} onChange={v=>setForm(p=>({...p,price:v}))} type="number" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Inp label="Location" value={form.location} onChange={v=>setForm(p=>({...p,location:v}))} placeholder="Andheri West" required />
                <Inp label="City" value={form.city} onChange={v=>setForm(p=>({...p,city:v}))} placeholder="Mumbai" required />
              </div>
              <Inp label="Area (sqft)" value={form.area_sqft} onChange={v=>setForm(p=>({...p,area_sqft:v}))} type="number" />
              <div><label className="block text-xs font-medium text-text-secondary mb-2">Amenities</label>
                <div className="flex flex-wrap gap-2">
                  {AMENITY_OPTIONS.map(a=>(
                    <button key={a} type="button" onClick={()=>toggleAmenity(a)} className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${form.amenities.includes(a)?'bg-accent/15 border-accent/30 text-accent-light':'border-border text-text-muted hover:border-border-light'}`}>{a}</button>
                  ))}
                </div>
              </div>
              <div><label className="block text-xs font-medium text-text-secondary mb-1.5">Description</label>
                <textarea value={form.description} onChange={e=>setForm(p=>({...p,description:e.target.value}))} rows={3} className="w-full px-3 py-2.5 rounded-lg bg-bg-card border border-border text-sm focus:outline-none focus:border-accent resize-none" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={()=>{setShowForm(false);setEditing(null);}} className="flex-1 py-2.5 rounded-lg border border-border text-sm font-medium hover:bg-bg-hover">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 rounded-lg bg-accent hover:bg-accent/80 text-white text-sm font-medium">{editing ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function Inp({ label, value, onChange, type='text', placeholder, required }) {
  return (<div><label className="block text-xs font-medium text-text-secondary mb-1.5">{label}</label>
    <input type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} required={required}
      className="w-full px-3 py-2.5 rounded-lg bg-bg-card border border-border text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 transition-colors" /></div>);
}
