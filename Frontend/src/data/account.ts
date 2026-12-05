import type { ManagedOffer, OfferStatus } from '../services/account.ts'

type ManagedOfferState = OfferStatus | 'SCHEDULED' | 'DISABLED'

export const offerStatusNames: Record<ManagedOfferState, string> = {
  ACTIVE: 'Ativa', INACTIVE: 'Pausada', EXPIRED: 'Expirada', SOLD_OUT: 'Vendida', CANCELLED: 'Cancelada', DRAFT: 'Rascunho',
  SCHEDULED: 'Agendada', DISABLED: 'Desativada pela administração',
}
const availabilityCalendar = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
})
export const localDateString = (offsetDays = 0, now = new Date()) => {
  const [month, day, year] = availabilityCalendar.format(now).split('/').map(Number)
  return new Date(Date.UTC(year, month - 1, day + offsetDays)).toISOString().slice(0, 10)
}
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

export function managedOfferState(offer: ManagedOffer, today = localDateString()): ManagedOfferState {
  if (offer.adminDisabled) return 'DISABLED'
  if ((offer.status === 'ACTIVE' || offer.status === 'INACTIVE') && offer.endDate.slice(0, 10) < today) return 'EXPIRED'
  if (offer.status === 'ACTIVE' && offer.startDate.slice(0, 10) > today) return 'SCHEDULED'
  return offer.status
}

export function isPublishedOffer(offer: ManagedOffer, today = localDateString()) {
  return managedOfferState(offer, today) === 'ACTIVE'
}

export function canPauseOffer(state: ManagedOfferState) {
  return state === 'ACTIVE' || state === 'SCHEDULED'
}

export function managedOfferTab(offer: ManagedOffer, today = localDateString()): Exclude<ManagedOfferTab, 'ALL'> {
  const state = managedOfferState(offer, today)
  return state === 'EXPIRED' || state === 'SOLD_OUT' || state === 'CANCELLED' ? 'CLOSED' : state
}

export type ManagedOfferTab = 'ALL' | 'ACTIVE' | 'SCHEDULED' | 'INACTIVE' | 'DISABLED' | 'DRAFT' | 'CLOSED'
export type ManagedOfferSort = 'recent' | 'oldest' | 'price-asc' | 'quantity-desc'
export function selectManagedOffers(offers: ManagedOffer[], query: string, tab: ManagedOfferTab, sort: ManagedOfferSort, today = localDateString()) {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  const matching = offers.filter(offer => (tab === 'ALL' || managedOfferTab(offer, today) === tab)
    && words.every(word => normalize(`${offer.title} ${offer.location} ${offer.id} ${offer.type ?? ''}`).includes(word)))
  return matching.sort((a, b) => {
    if (sort === 'price-asc') return a.price - b.price || a.id.localeCompare(b.id)
    if (sort === 'quantity-desc') return b.weight - a.weight || a.id.localeCompare(b.id)
    const dates = Date.parse(b.updatedAt ?? b.createdAt) - Date.parse(a.updatedAt ?? a.createdAt)
    return (sort === 'oldest' ? -dates : dates) || a.id.localeCompare(b.id)
  })
}
