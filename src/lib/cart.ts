import { makeId } from './id'
import type { OrderItem, PizzaSize, PizzaSizePricing, Product, ProductVariant } from '../types'

export function pizzaUnitPrice(pricing: PizzaSizePricing, size: PizzaSize, border: boolean): number {
  return pricing[size] + (border ? pricing.borda : 0)
}

export function buildPizzaItem(
  flavors: Product[],
  size: PizzaSize,
  border: boolean,
  pricing: PizzaSizePricing,
  quantity: number,
  notes?: string,
): OrderItem {
  const unitPrice = pizzaUnitPrice(pricing, size, border)
  const names = flavors.map((f) => f.name)
  return {
    id: makeId('item'),
    productId: flavors.length === 1 ? flavors[0].id : null,
    name: names.length > 1 ? `Meio a meio: ${names.join(' / ')}` : names[0],
    category: flavors[0].category,
    pricingType: 'pizza',
    size,
    border,
    flavors: names,
    unitPrice,
    quantity,
    notes,
    lineTotal: unitPrice * quantity,
  }
}

export function buildFixedItem(product: Product, quantity: number, notes?: string): OrderItem {
  const unitPrice = product.price ?? 0
  return {
    id: makeId('item'),
    productId: product.id,
    name: product.name,
    category: product.category,
    pricingType: 'fixed',
    unitPrice,
    quantity,
    notes,
    lineTotal: unitPrice * quantity,
  }
}

export function buildVariantItem(
  product: Product,
  variant: ProductVariant,
  quantity: number,
  notes?: string,
): OrderItem {
  return {
    id: makeId('item'),
    productId: product.id,
    name: product.name,
    category: product.category,
    pricingType: 'variant',
    variantLabel: variant.label,
    unitPrice: variant.price,
    quantity,
    notes,
    lineTotal: variant.price * quantity,
  }
}

/**
 * Rebuilds a past order line with today's prices. Returns null when the item
 * can no longer be sold (removed, inactive or sold out), so the caller can skip it.
 */
export function repriceItem(item: OrderItem, products: Product[], pricing: PizzaSizePricing): OrderItem | null {
  const sellable = (p?: Product): p is Product => !!p && p.active && !p.soldOut
  let unitPrice: number

  if (item.pricingType === 'pizza') {
    const flavorNames = item.flavors ?? [item.name]
    const allAvailable = flavorNames.every((name) => sellable(products.find((p) => p.name === name)))
    if (!allAvailable || !item.size) return null
    unitPrice = pizzaUnitPrice(pricing, item.size, !!item.border)
  } else {
    const product = products.find((p) => p.id === item.productId)
    if (!sellable(product)) return null
    if (item.pricingType === 'variant') {
      const variant = product.variants?.find((v) => v.label === item.variantLabel)
      if (!variant) return null
      unitPrice = variant.price
    } else {
      unitPrice = product.price ?? 0
    }
  }

  return { ...item, id: makeId('item'), unitPrice, lineTotal: unitPrice * item.quantity }
}
