import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, Building2, Users, Phone, Settings,
  BarChart3, LogOut, Zap, PhoneCall
} from 'lucide-react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/listings', icon: Building2, label: 'Listings' },
  { to: '/leads', icon: Users, label: 'Leads Pipeline' },
  { to: '/calls', icon: Phone, label: 'Call Logs' },
  { to: '/agent-config', icon: Settings, label: 'Agent Config' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics' },
];

export default function Layout({ children }) {
  const { broker, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar */}
      <aside style={{
        width: 260, background: 'var(--color-navy)',
        borderRight: '1px solid var(--color-slate-dark)',
        display: 'flex', flexDirection: 'column',
        position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 50,
      }}>
        {/* Logo */}
        <div style={{
          padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem',
          borderBottom: '1px solid var(--color-slate-dark)',
        }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: 'linear-gradient(135deg, var(--color-electric), var(--color-violet))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <PhoneCall size={18} color="white" />
          </div>
          <div>
            <h1 style={{
              fontFamily: 'var(--font-display)', fontSize: '1.1rem',
              fontWeight: 700, color: 'white', lineHeight: 1.2,
            }}>LeadCaller</h1>
            <span style={{
              fontSize: '0.65rem', fontWeight: 600, color: 'var(--color-electric-bright)',
              textTransform: 'uppercase', letterSpacing: '0.1em',
            }}>AI Agent</span>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '1rem 0.75rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: '0.75rem',
                padding: '0.625rem 0.875rem', borderRadius: 8,
                textDecoration: 'none', fontSize: '0.875rem', fontWeight: 500,
                color: isActive ? 'white' : 'var(--color-silver)',
                background: isActive ? 'var(--color-slate-dark)' : 'transparent',
                transition: 'all 0.15s',
              })}
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User section */}
        <div style={{
          padding: '1rem', borderTop: '1px solid var(--color-slate-dark)',
          display: 'flex', alignItems: 'center', gap: '0.75rem',
        }}>
          <div style={{
            width: 34, height: 34, borderRadius: '50%',
            background: 'var(--color-slate-mid)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-electric-bright)',
          }}>
            {broker?.name?.[0]?.toUpperCase() || 'B'}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              fontSize: '0.8rem', fontWeight: 600, color: 'white',
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            }}>{broker?.name}</div>
            <div style={{
              fontSize: '0.7rem', color: 'var(--color-silver)',
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            }}>{broker?.email}</div>
          </div>
          <button onClick={handleLogout} style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--color-silver)', padding: 4,
          }} title="Logout">
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main style={{
        flex: 1, marginLeft: 260, padding: '2rem',
        minHeight: '100vh',
      }}>
        {children}
      </main>
    </div>
  );
}
