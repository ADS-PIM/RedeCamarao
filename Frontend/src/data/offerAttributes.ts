import { brazilianStates } from '../utils/registration.ts'
import type { SizeFilter } from './products.ts'

const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

export function splitOfferLocation(location: string) {
  const value = location.trim()
  const codeMatch = /(?:^|[\s,/–—-])([a-z]{2})$/i.exec(value)
  const code = codeMatch?.[1].toUpperCase()
  if (codeMatch && code && brazilianStates.some(state => state.code === code)) {
    return { city: value.slice(0, codeMatch.index).replace(/[\s,/–—-]+$/, ''), state: code }
  }

  const nameMatch = /(?:^|[,/–—-])\s*([^,/–—-]+)$/.exec(value)
  if (nameMatch) {
    const name = normalize(nameMatch[1])
    const state = brazilianStates.find(item => normalize(item.name) === name)
    if (state) return { city: value.slice(0, nameMatch.index).trim(), state: state.code }
  }
  return { city: value, state: null }
}

export function getOfferState(location: string) {
  return splitOfferLocation(location).state
}

export function getOfferSize(size: string): SizeFilter | null {
  const value = normalize(size)
  if (value.includes('extra') || value.includes('jumbo') || value === 'gg') return 'extra-large'
  if (/\b(pequen[oa]|small)\b/.test(value) || value === 'p') return 'small'
  if (/\b(medi[oa]|medium)\b/.test(value) || value === 'm') return 'medium'
  if (/\b(grande|large)\b/.test(value) || value === 'g') return 'large'
  return null
}
