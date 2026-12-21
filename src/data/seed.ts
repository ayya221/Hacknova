import type { Customer, Product, Sale } from '../types'

export const products: Product[] = [
  { id: 'p1', name: 'Fresh Milk 1L', sku: 'DAI-001', category: 'Dairy', price: 68, cost: 52, stock: 8, reorderLevel: 20, expiryDate: '2026-12-21', unit: 'packs' },
  { id: 'p2', name: 'Farm Eggs', sku: 'DAI-002', category: 'Dairy', price: 84, cost: 68, stock: 26, reorderLevel: 18, expiryDate: '2027-01-08', unit: 'trays' },
  { id: 'p3', name: 'Whole Wheat Bread', sku: 'BAK-001', category: 'Bakery', price: 45, cost: 31, stock: 12, reorderLevel: 16, expiryDate: '2026-12-20', unit: 'packs' },
  { id: 'p4', name: 'Fresh Tomatoes', sku: 'VEG-001', category: 'Vegetables', price: 38, cost: 24, stock: 31, reorderLevel: 12, expiryDate: '2026-12-24', unit: 'kg' },
  { id: 'p5', name: 'Banana Robusta', sku: 'FRU-001', category: 'Fruits', price: 62, cost: 43, stock: 18, reorderLevel: 15, expiryDate: '2026-12-22', unit: 'dozen' },
  { id: 'p6', name: 'Digestive Biscuits', sku: 'SNA-001', category: 'Snacks', price: 30, cost: 19, stock: 54, reorderLevel: 24, expiryDate: '2027-03-10', unit: 'packs' },
  { id: 'p7', name: 'Basmati Rice 5kg', sku: 'GRO-001', category: 'Grocery', price: 520, cost: 420, stock: 9, reorderLevel: 10, expiryDate: '2027-08-14', unit: 'bags' },
  { id: 'p8', name: 'Coca Cola 750ml', sku: 'BEV-001', category: 'Beverages', price: 42, cost: 31, stock: 3, reorderLevel: 20, expiryDate: '2027-02-18', unit: 'bottles' },
]

export const customers: Customer[] = [
  { id: 'c1', name: 'Priya Sharma', phone: '+91 98401 22451', totalSpent: 12480, visits: 28, lastVisit: '2026-12-18', favoriteCategory: 'Dairy', segment: 'Regular' },
  { id: 'c2', name: 'Rahul Nair', phone: '+91 99876 11243', totalSpent: 8640, visits: 19, lastVisit: '2026-12-17', favoriteCategory: 'Snacks', segment: 'Regular' },
  { id: 'c3', name: 'Meera Iyer', phone: '+91 93442 77120', totalSpent: 4210, visits: 9, lastVisit: '2026-11-22', favoriteCategory: 'Vegetables', segment: 'At risk' },
  { id: 'c4', name: 'Arjun Das', phone: '+91 90031 65421', totalSpent: 2860, visits: 6, lastVisit: '2026-12-02', favoriteCategory: 'Beverages', segment: 'At risk' },
  { id: 'c5', name: 'Sneha Kapoor', phone: '+91 88761 33309', totalSpent: 960, visits: 2, lastVisit: '2026-12-16', favoriteCategory: 'Grocery', segment: 'New' },
]

export const sales: Sale[] = [
  { date: 'Dec 12', revenue: 18420, profit: 4620, units: 164 },
  { date: 'Dec 13', revenue: 19840, profit: 4880, units: 176 },
  { date: 'Dec 14', revenue: 17620, profit: 4210, units: 158 },
  { date: 'Dec 15', revenue: 22450, profit: 5320, units: 191 },
  { date: 'Dec 16', revenue: 21180, profit: 5010, units: 183 },
  { date: 'Dec 17', revenue: 23910, profit: 5780, units: 204 },
  { date: 'Dec 18', revenue: 26340, profit: 6380, units: 222 },
]

export const weeklyDemand: Record<string, number[]> = {
  p1: [38, 42, 40, 48, 46, 52, 56],
  p2: [18, 20, 19, 24, 22, 25, 27],
  p3: [22, 20, 24, 26, 21, 28, 30],
  p4: [28, 31, 27, 34, 36, 39, 42],
  p5: [16, 18, 17, 20, 21, 24, 23],
  p6: [31, 33, 35, 38, 40, 44, 47],
  p7: [8, 9, 7, 10, 12, 11, 13],
  p8: [24, 26, 25, 32, 35, 41, 44],
}
