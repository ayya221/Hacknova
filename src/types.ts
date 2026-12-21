export type Product = {
  id: string
  name: string
  sku: string
  category: string
  price: number
  cost: number
  stock: number
  reorderLevel: number
  expiryDate: string
  unit: string
}

export type Customer = {
  id: string
  name: string
  phone: string
  totalSpent: number
  visits: number
  lastVisit: string
  favoriteCategory: string
  segment: 'Regular' | 'At risk' | 'New'
}

export type Sale = {
  date: string
  revenue: number
  profit: number
  units: number
}

export type Recommendation = {
  id: string
  productId: string
  productName: string
  type: 'restock' | 'price' | 'waste'
  title: string
  detail: string
  priority: 'high' | 'medium' | 'low'
  action: string
}
