import { useState, type ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  BarChart3, Boxes, ChevronLeft, ChevronRight, LogOut, Moon, PackageSearch,
  Sun, TrendingUp, Users, WalletCards,
} from 'lucide-react'

const navItems = [
  { to: '/', label: 'Business Pulse', icon: BarChart3 },
  { to: '/inventory', label: 'Inventory', icon: Boxes },
  { to: '/demand', label: 'Demand Prediction', icon: TrendingUp },
  { to: '/customers', label: 'Customer Connect', icon: Users },
  { to: '/pricing', label: 'Pricing & Actions', icon: WalletCards },
]

export function Layout({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)
  const [dark, setDark] = useState(false)
  const navigate = useNavigate()

  const toggleTheme = () => {
    setDark((value) => !value)
    document.documentElement.classList.toggle('dark')
  }

  return (
    <div className={`app-shell ${collapsed ? 'collapsed' : ''}`}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><PackageSearch size={22} /></div>
          {!collapsed && <div><strong>SmartRetail</strong><span>Business Suite</span></div>}
        </div>
        <nav>
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Icon size={19} />
              {!collapsed && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button className="icon-button" onClick={toggleTheme} title="Toggle theme">
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button className="icon-button" onClick={() => navigate('/login')} title="Log out">
            <LogOut size={18} />
          </button>
          <button className="collapse-button" onClick={() => setCollapsed((value) => !value)}>
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  )
}
