import type { Product, Recommendation } from '../types'

export function movingAverage(values: number[], window = 3) {
  if (!values.length) return 0
  return values.slice(-window).reduce((sum, value) => sum + value, 0) / Math.min(window, values.length)
}

export function predictDemand(values: number[]) {
  if (values.length < 2) return { forecast: 0, trend: 0 }
  const average = movingAverage(values)
  const recent = values.slice(-4)
  const trend = (recent[recent.length - 1] - recent[0]) / Math.max(recent.length - 1, 1)
  const seasonality = values.slice(-7).reduce((sum, value, index, list) => {
    if (!index) return sum
    return sum + (value - list[index - 1]) * 0.15
  }, 0)
  return {
    forecast: Math.max(0, Math.round(average + trend * 0.45 + seasonality)),
    trend: trend,
  }
}

export function buildRecommendations(products: Product[]): Recommendation[] {
  const recommendations: Recommendation[] = []
  products.forEach((product) => {
    if (product.stock <= product.reorderLevel) {
      recommendations.push({
        id: `r-${product.id}-restock`,
        productId: product.id,
        productName: product.name,
        type: 'restock',
        title: `Restock ${product.name}`,
        detail: `${product.stock} ${product.unit} left — below reorder level of ${product.reorderLevel}.`,
        priority: product.stock < product.reorderLevel * 0.5 ? 'high' : 'medium',
        action: 'Create purchase order',
      })
    }
    const margin = (product.price - product.cost) / product.price
    if (margin < 0.28) {
      recommendations.push({
        id: `r-${product.id}-price`,
        productId: product.id,
        productName: product.name,
        type: 'price',
        title: `Improve ${product.name} margin`,
        detail: `Current margin is ${Math.round(margin * 100)}%. Review supplier cost or bundle offer.`,
        priority: 'low',
        action: 'Review pricing',
      })
    }
  })
  const slow = products.filter((product) => product.category === 'Grocery' || product.stock > product.reorderLevel * 2)
  slow.slice(0, 2).forEach((product) => {
    recommendations.push({
      id: `r-${product.id}-waste`,
      productId: product.id,
      productName: product.name,
      type: 'waste',
      title: `Run a slow-item offer`,
      detail: `${product.name} is moving slowly this week. A small bundle can reduce waste.`,
      priority: 'medium',
      action: 'Create 10% offer',
    })
  })
  return recommendations
}
