export type FreshProduct = {
  id: string
  sellerId: string
  category: string
  name: string
  variety: string | null
  originCountry: string
  location: string
  quantityKg: number
  unit: string
  pricePerKg: number
  currency: string
  quality: string | null
  caliber: string | null
  packaging: string | null
  readyDate: string | null
  storage: string | null
  transportNote: string | null
  documents: string | null
  status: string
  photos: string[]
  sellerName?: string
}

export type FreshCatalog = {
  success: boolean
  message?: string
  items: FreshProduct[]
  total: number
  page: number
  pages: number
  countries: { name: string; count: number }[]
  categories: { id: string; count: number }[]
}

export const FRESH_CATEGORIES = ['fruit', 'vegetable', 'berry', 'nut', 'melon', 'greens'] as const

export const COUNTRY_FLAGS: Record<string, string> = {
  Узбекистан: '🇺🇿',
  Казахстан: '🇰🇿',
  Кыргызстан: '🇰🇬',
  Таджикистан: '🇹🇯',
  Туркменистан: '🇹🇲',
  Россия: '🇷🇺',
  Китай: '🇨🇳',
  Турция: '🇹🇷',
  Иран: '🇮🇷',
  Азербайджан: '🇦🇿',
  Грузия: '🇬🇪',
  Армения: '🇦🇲',
}
