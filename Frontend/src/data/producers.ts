import type { Offer } from './marketplace.ts'
import { getShrimpType } from './catalogFilters.ts'
import type { ShrimpTypeFilter } from './catalogFilters.ts'
import { splitOfferLocation } from './offerAttributes.ts'
import { brazilianStates } from '../utils/registration.ts'

export type Producer = {
  id: string
  name: string
  description: string | null
  location: string | null
  businessHours: string | null
  profilePicture?: string | null
  activeOfferCount: number
}
export type ProducerProfile = { producer: Producer; offers: Offer[] }
export type ProducerOfferFilter = 'all' | ShrimpTypeFilter
export type ProducerFilters = { name: string; state: string; city: string }
export type ProducerSort = 'relevant' | 'name-asc' | 'name-desc' | 'offers-desc'
export const emptyProducerFilters: ProducerFilters = { name: '', state: '', city: '' }
export const producersPerPage = 6
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
const collator = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true })

export function producerHref(id: string) { return `/produtores/${encodeURIComponent(id)}` }
export function producerWhatsAppHref(phone: string | null, message?: string) {
  const digits = phone?.replace(/\D/g, '') ?? ''
  const localNumber = digits.startsWith('55') && [12, 13].includes(digits.length) ? digits.slice(2) : digits
  if (!/^[1-9]{2}\d{8,9}$/.test(localNumber)) return null
  const text = message?.trim()
  return `https://wa.me/55${localNumber}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}

export function producerIdFromPath(pathname: string) {
  const match = pathname.match(/^\/produtores\/([^/]+)\/?$/)
  if (!match) return null
  try { const id = decodeURIComponent(match[1]); return /^[a-z0-9_-]{1,36}$/i.test(id) ? id : null }
  catch { return null }
}

export function producerLocation(location: string | null) {
  const raw = location?.trim() ?? ''
  const { city, state } = splitOfferLocation(raw)
  const stateName = brazilianStates.find(item => item.code === state)?.name ?? ''
  return { city, state, label: city && stateName ? `${city}, ${stateName}` : stateName || raw || 'Localização não informada' }
}

export function producerCities(producers: Producer[], state: string) {
  const cities = new Map<string, string>()
  producers.forEach(producer => {
    const location = producerLocation(producer.location)
    if (location.city && (!state || location.state === state)) cities.set(normalize(location.city), location.city)
  })
  return [...cities].map(([value, label]) => ({ value, label })).sort((a, b) => collator.compare(a.label, b.label))
}

export function filterProducers(producers: Producer[], filters: ProducerFilters) {
  const words = normalize(filters.name).split(' ').filter(Boolean)
  return producers.filter(producer => {
    const location = producerLocation(producer.location)
    return words.every(word => normalize(producer.name).includes(word))
      && (!filters.state || location.state === filters.state)
      && (!filters.city || normalize(location.city) === normalize(filters.city))
  })
}

export function sortProducers(producers: Producer[], sort: ProducerSort, query = '') {
  const searched = normalize(query)
  const relevance = (producer: Producer) => searched && normalize(producer.name) === searched ? 2
    : searched && normalize(producer.name).startsWith(searched) ? 1 : 0
  return [...producers].sort((a, b) => {
    if (sort === 'name-asc') return collator.compare(a.name, b.name)
    if (sort === 'name-desc') return collator.compare(b.name, a.name)
    if (sort === 'relevant' && relevance(a) !== relevance(b)) return relevance(b) - relevance(a)
    return b.activeOfferCount - a.activeOfferCount || collator.compare(a.name, b.name)
  })
}

export function filterProducerOffers(offers: Offer[], filter: ProducerOfferFilter) {
  if (filter === 'all') return offers
  return offers.filter(offer => getShrimpType(offer.type) === filter)
}
