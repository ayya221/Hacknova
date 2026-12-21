import { BrainCircuit, CalendarDays, PackageCheck, TrendingUp } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { products, weeklyDemand } from '../data/seed'
import { predictDemand } from '../lib/analytics'

export default function Demand() {
  return (
    <div className="page">
      <header className="page-header"><div><p className="eyebrow">7-day outlook</p><h1>Demand Prediction</h1></div><span className="status-badge"><BrainCircuit size={14}/> Smart forecast</span></header>
      <div className="forecast-grid">
        {products.slice(0, 6).map((product) => {
          const result = predictDemand(weeklyDemand[product.id] || [])
          const chart = (weeklyDemand[product.id] || []).map((value, index) => ({ day: `D${index + 1}`, demand: value }))
          return <div className="card forecast-card" key={product.id}>
            <div className="forecast-head"><div><h3>{product.name}</h3><span>{product.category}</span></div><div className={`trend ${result.trend >= 0 ? 'up' : 'down'}`}><TrendingUp size={14}/>{result.trend >= 0 ? '+' : ''}{result.trend.toFixed(1)}%</div></div>
            <div className="forecast-metric"><strong>{result.forecast}</strong><span>units expected tomorrow</span></div>
            <div className="mini-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chart}><defs><linearGradient id={`grad-${product.id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#6366f1" stopOpacity={0.28}/><stop offset="95%" stopColor="#6366f1" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="day" hide/><YAxis hide/><Tooltip/><Area type="monotone" dataKey="demand" stroke="#6366f1" fill={`url(#grad-${product.id})`}/></AreaChart></ResponsiveContainer></div>
            <div className="forecast-foot"><span><CalendarDays size={14}/> 7-day trend</span><span><PackageCheck size={14}/> High confidence</span></div>
          </div>
        })}
      </div>
    </div>
  )
}
