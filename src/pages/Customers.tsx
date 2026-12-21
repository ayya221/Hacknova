import { Gift, Mail, MessageCircle, Search, Users } from 'lucide-react'
import { customers } from '../data/seed'

export default function Customers() {
  return (
    <div className="page">
      <header className="page-header"><div><p className="eyebrow">Retention CRM</p><h1>Customer Connect</h1></div><button className="primary-button"><Gift size={17}/> Create offer</button></header>
      <section className="customer-summary">
        <div className="card summary-item"><div className="stat-icon green"><Users size={19}/></div><div><span>Regular customers</span><strong>{customers.filter((c) => c.segment === 'Regular').length}</strong></div></div>
        <div className="card summary-item"><div className="stat-icon orange"><Users size={19}/></div><div><span>At risk</span><strong>{customers.filter((c) => c.segment === 'At risk').length}</strong></div></div>
        <div className="card summary-item"><div className="stat-icon blue"><Users size={19}/></div><div><span>New this month</span><strong>{customers.filter((c) => c.segment === 'New').length}</strong></div></div>
      </section>
      <div className="customer-grid">
        <div className="card table-card"><div className="card-header"><div><h2>Customer directory</h2><p>Buying patterns and recency</p></div><div className="search-box compact"><Search size={15}/><input placeholder="Search"/></div></div><table><thead><tr><th>Customer</th><th>Spent</th><th>Visits</th><th>Segment</th><th></th></tr></thead><tbody>{customers.map((customer) => <tr key={customer.id}><td><strong>{customer.name}</strong><span className="muted">{customer.phone}</span></td><td>₹{customer.totalSpent.toLocaleString('en-IN')}</td><td>{customer.visits}</td><td><span className={`segment ${customer.segment === 'At risk' ? 'risk' : customer.segment.toLowerCase()}`}>{customer.segment}</span></td><td><button className="icon-action" title="Send WhatsApp"><MessageCircle size={16}/></button></td></tr>)}</tbody></table></div>
        <div className="card retention-card"><div className="card-header"><div><h2>Retention ideas</h2><p>Recommended offers</p></div></div><div className="offer-row"><div className="offer-icon"><Mail size={17}/></div><div><strong>Win-back inactive shoppers</strong><span>Send 10% off on favorite categories</span></div><button>Send</button></div><div className="offer-row"><div className="offer-icon"><Gift size={17}/></div><div><strong>Reward regulars</strong><span>Free bread with ₹500 grocery spend</span></div><button>Send</button></div><div className="offer-row"><div className="offer-icon"><Gift size={17}/></div><div><strong>Welcome new buyers</strong><span>₹50 credit on next visit</span></div><button>Send</button></div></div>
      </div>
    </div>
  )
}
