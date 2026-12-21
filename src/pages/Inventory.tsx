import { useMemo, useState } from 'react'
import { AlertCircle, Plus, Search, Trash2, Upload } from 'lucide-react'
import { products as seedProducts } from '../data/seed'
import type { Product } from '../types'

export default function Inventory() {
  const [products, setProducts] = useState<Product[]>(seedProducts)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const filtered = useMemo(() => products.filter((p) => `${p.name} ${p.category} ${p.sku}`.toLowerCase().includes(search.toLowerCase())), [products, search])

  const addProduct = (form: FormData) => {
    const name = String(form.get('name') || '')
    if (!name) return
    setProducts((items) => [...items, {
      id: `p${Date.now()}`, name, sku: String(form.get('sku') || 'NEW-001'),
      category: String(form.get('category') || 'Grocery'), price: Number(form.get('price') || 0),
      cost: Number(form.get('cost') || 0), stock: Number(form.get('stock') || 0),
      reorderLevel: Number(form.get('reorder') || 10), expiryDate: '2027-01-31', unit: 'units',
    }])
    setShowForm(false)
  }

  const importCsv = async (file?: File) => {
    if (!file) return
    const text = await file.text()
    const [header, ...rows] = text.trim().split(/\r?\n/)
    const keys = header.split(',').map((key) => key.trim())
    const imported = rows.filter(Boolean).map((row, index) => {
      const values = row.split(',').map((value) => value.trim())
      const data = Object.fromEntries(keys.map((key, keyIndex) => [key, values[keyIndex] || '']))
      return {
        id: `import-${Date.now()}-${index}`,
        name: data.name,
        sku: data.sku,
        category: data.category || 'Grocery',
        price: Number(data.price || 0),
        cost: Number(data.cost || 0),
        stock: Number(data.stock || 0),
        reorderLevel: Number(data.reorder_level || 10),
        expiryDate: data.expiry_date || '2027-01-31',
        unit: data.unit || 'units',
      } satisfies Product
    }).filter((product) => product.name)
    setProducts((items) => [...items, ...imported])
  }

  return (
    <div className="page">
      <header className="page-header"><div><p className="eyebrow">Stock Control</p><h1>Inventory</h1></div><div style={{ display: 'flex', gap: 8 }}><label className="secondary-button"><Upload size={17}/> Import CSV<input type="file" accept=".csv,text/csv" hidden onChange={(event) => void importCsv(event.target.files?.[0])}/></label><button className="primary-button" onClick={() => setShowForm(true)}><Plus size={17}/> Add product</button></div></header>
      <div className="toolbar"><div className="search-box"><Search size={17}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products..." /></div><button className="secondary-button">All categories <span>⌄</span></button></div>
      {showForm && <form className="card product-form" onSubmit={(e) => { e.preventDefault(); addProduct(new FormData(e.currentTarget)) }}>
        <input name="name" required placeholder="Product name" /><input name="sku" placeholder="SKU" /><select name="category"><option>Grocery</option><option>Dairy</option><option>Vegetables</option><option>Fruits</option><option>Snacks</option></select>
        <input name="price" type="number" placeholder="Selling price" /><input name="cost" type="number" placeholder="Cost price" /><input name="stock" type="number" placeholder="Stock" /><input name="reorder" type="number" placeholder="Reorder level" />
        <button className="primary-button" type="submit">Save product</button><button className="secondary-button" type="button" onClick={() => setShowForm(false)}>Cancel</button>
      </form>}
      {filtered.length === 0 ? <div className="empty-state">No products match your search.</div> : <div className="card table-card"><table><thead><tr><th>Product</th><th>Category</th><th>Stock</th><th>Price</th><th>Status</th><th></th></tr></thead><tbody>{filtered.map((product) => {
        const low = product.stock <= product.reorderLevel
        return <tr key={product.id}><td><strong>{product.name}</strong><span className="muted">{product.sku}</span></td><td>{product.category}</td><td><strong>{product.stock}</strong> <span className="muted">{product.unit}</span></td><td>₹{product.price}</td><td>{low ? <span className="status danger"><AlertCircle size={13}/> Low stock</span> : <span className="status success">In stock</span>}</td><td><button className="delete-button" onClick={() => setProducts((items) => items.filter((item) => item.id !== product.id))} title="Delete"><Trash2 size={16}/></button></td></tr>
      })}</tbody></table></div>}
    </div>
  )
}
