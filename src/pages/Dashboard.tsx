import { ArrowDownRight, ArrowUpRight, BadgeIndianRupee, PackageX, ShoppingBag, TriangleAlert } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { products, sales } from '../data/seed'
import type { Sale } from '../types'

function StatCard({ title, value, change, icon: Icon, tone }: {
  title: string; value: string; change: string; icon: typeof ShoppingBag; tone: string
}) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}><Icon size={20} /></div>
      <div className="stat-copy"><span>{title}</span><strong>{value}</strong></div>
      <div className={`change ${change.startsWith('+') ? 'positive' : 'negative'}`}>
        {change.startsWith('+') ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{change}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const lowStock = products.filter((product) => product.stock <= product.reorderLevel)
  const totalRevenue = sales.reduce((sum: number, sale: Sale) => sum + sale.revenue, 0)
  const totalProfit = sales.reduce((sum: number, sale: Sale) => sum + sale.profit, 0)

  return (
    <div className="page">
      <header className="page-header">
        <div><p className="eyebrow">Thursday, 18 December</p><h1>Business Pulse</h1></div>
        <button className="secondary-button">Today <span>⌄</span></button>
      </header>

      <section className="stats-grid">
        <StatCard title="Daily Sales" value="222 units" change="+8.4%" icon={ShoppingBag} tone="blue" />
        <StatCard title="Revenue" value={`₹${totalRevenue.toLocaleString('en-IN')}`} change="+12.2%" icon={BadgeIndianRupee} tone="green" />
        <StatCard title="Profit" value={`₹${totalProfit.toLocaleString('en-IN')}`} change="+9.8%" icon={TriangleAlert} tone="purple" />
        <StatCard title="Low Stock" value={`${lowStock.length} items`} change="-2" icon={PackageX} tone="orange" />
      </section>

      <section className="dashboard-grid">
        <div className="card chart-card">
          <div className="card-header"><div><h2>Revenue & Profit</h2><p>Last 7 days performance</p></div><span className="status-badge">Healthy</span></div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sales}>
                <defs>
                  <linearGradient id="revenue" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25}/><stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12 }} tickFormatter={(v) => `₹${v/1000}k`} />
                <Tooltip formatter={(value) => [`₹${Number(value).toLocaleString('en-IN')}`, '']} />
                <Area type="monotone" dataKey="revenue" stroke="#4f46e5" strokeWidth={3} fill="url(#revenue)" />
                <Area type="monotone" dataKey="profit" stroke="#22c55e" strokeWidth={2} fill="none" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card alert-card">
          <div className="card-header"><div><h2>Store Alerts</h2><p>Needs your attention</p></div></div>
          {lowStock.map((product) => (
            <div className="alert-row" key={product.id}>
              <div className="alert-icon"><TriangleAlert size={17} /></div>
              <div><strong>{product.name}</strong><span>Only {product.stock} {product.unit} left</span></div>
              <span className="priority">Urgent</span>
            </div>
          ))}
          <div className="alert-row">
            <div className="alert-icon waste"><PackageX size={17} /></div>
            <div><strong>Near-expiry items</strong><span>2 products expire this week</span></div>
            <span className="priority medium">Review</span>
          </div>
        </div>
      </section>

      <section className="card top-products">
        <div className="card-header"><div><h2>Top-selling products</h2><p>Ranked by units sold today</p></div></div>
        <div className="product-list">
          {['Fresh Milk 1L', 'Fresh Tomatoes', 'Digestive Biscuits', 'Banana Robusta'].map((name, index) => {
            const product = products.find((item) => item.name === name)!
            return <div className="product-row" key={name}><span className="rank">{index + 1}</span><div className="product-dot">{name.charAt(0)}</div><div className="product-name"><strong>{name}</strong><span>{product.category}</span></div><strong>{[42, 38, 35, 31][index]} sold</strong></div>
          })}
        </div>
      </section>
    </div>
  )
}
