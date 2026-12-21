import { BadgeIndianRupee, CheckCircle2, ShoppingCart, Trash2 } from 'lucide-react'
import { products } from '../data/seed'
import { buildRecommendations } from '../lib/analytics'

export default function Pricing() {
  const recommendations = buildRecommendations(products)
  return (
    <div className="page">
      <header className="page-header"><div><p className="eyebrow">Smart Operations</p><h1>Pricing & Smart Actions</h1></div><button className="secondary-button">This week <span>⌄</span></button></header>
      <section className="action-summary"><div className="card summary-item"><div className="stat-icon orange"><ShoppingCart size={18}/></div><div><span>Restock actions</span><strong>{recommendations.filter((r) => r.type === 'restock').length}</strong></div></div><div className="card summary-item"><div className="stat-icon purple"><BadgeIndianRupee size={18}/></div><div><span>Pricing reviews</span><strong>{recommendations.filter((r) => r.type === 'price').length}</strong></div></div><div className="card summary-item"><div className="stat-icon green"><Trash2 size={18}/></div><div><span>Waste prevention</span><strong>{recommendations.filter((r) => r.type === 'waste').length}</strong></div></div></section>
      <div className="card recommendations"><div className="card-header"><div><h2>Recommended actions</h2><p>Prioritized by expected business impact</p></div></div>{recommendations.map((item) => <div className="recommendation" key={item.id}><div className={`recommendation-icon ${item.type}`}>{item.type === 'restock' ? <ShoppingCart size={18}/> : item.type === 'price' ? <BadgeIndianRupee size={18}/> : <Trash2 size={18}/>}</div><div className="recommendation-copy"><div><strong>{item.title}</strong><span className={`priority ${item.priority}`}>{item.priority}</span></div><p>{item.detail}</p></div><button className="action-button">{item.action}<CheckCircle2 size={15}/></button></div>)}</div>
    </div>
  )
}
