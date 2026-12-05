import assert from 'node:assert/strict'
import { test } from 'node:test'
import { canPauseOffer, isPublishedOffer, localDateString, managedOfferState, selectManagedOffers } from '../src/data/account.ts'
import type { ManagedOffer } from '../src/services/account.ts'
import { filterOffers, type Offer } from '../src/data/marketplace.ts'
import { editorPayload, initialEditorValues, offerSaveResult, validateEditor } from '../src/data/offerEditor.ts'
import { emptyProductFilters, filterProductOffers } from '../src/data/products.ts'

const gray: Offer = {
  id: 'gray', title: 'Camarão branco no anúncio', description: 'Lote de camarão branco', type: 'Camarão cinza',
  location: 'Fortaleza, CE', size: 'Grande (15–18 cm)', price: 30, weight: 600,
  minimumQuantity: 1, maximumQuantity: 25, startDate: '2026-12-05', endDate: '2026-12-12',
}
const white: Offer = { ...gray, id: 'white', title: 'Lote fresco', description: 'Pronto para venda', type: 'Camarão branco', location: 'Natal - RN' }

test('a busca do marketplace e do catálogo usa o tipo cadastrado, inclusive com termos adicionais', () => {
  const offers = [gray, white, { ...gray, id: 'old', type: null }]
  for (const query of ['camarão branco', 'camrão branco', 'branco', 'Camarão branco, grande']) {
    assert.deepEqual(filterOffers(offers, query, null), [white])
    assert.deepEqual(filterProductOffers(offers, query, emptyProductFilters), [white])
  }
  assert.deepEqual(filterOffers(offers, 'camarao cinza Fortaleza', null), [gray])
  assert.deepEqual(filterProductOffers(offers, '', { ...emptyProductFilters, types: ['white'] }), [white])
})

test('distingue o nome Rio Branco do tipo de camarão', () => {
  const inAcre = { ...gray, location: 'Rio Branco, Acre' }
  assert.deepEqual(filterProductOffers([inAcre, white], 'Rio Branco', emptyProductFilters), [inAcre])
  assert.deepEqual(filterProductOffers([inAcre, white], 'camarão branco Rio Branco', emptyProductFilters), [])
})

test('filtra cidade e estado de forma independente, inclusive com nomes de estado por extenso', () => {
  const inMinas = { ...gray, id: 'mg', location: 'Fortaleza de Minas – Minas Gerais' }
  const offers = [gray, white, inMinas]
  assert.deepEqual(filterProductOffers(offers, '', { ...emptyProductFilters, city: 'Fortaleza' }), [gray, inMinas])
  assert.deepEqual(filterProductOffers(offers, '', { ...emptyProductFilters, city: 'Ceará' }), [])
  assert.deepEqual(filterProductOffers(offers, '', { ...emptyProductFilters, city: 'Fortaleza', states: ['MG'] }), [inMinas])
})

test('a data sugerida para início da oferta vira à meia-noite de Brasília', () => {
  assert.equal(localDateString(0, new Date('2026-12-06T01:30:00Z')), '2026-12-05')
  assert.equal(localDateString(7, new Date('2026-12-06T01:30:00Z')), '2026-12-12')
  assert.equal(localDateString(0, new Date('2026-12-06T03:00:00Z')), '2026-12-06')
})

test('a aba e as ações refletem a disponibilidade de ofertas antigas, agendadas e moderadas', () => {
  const today = '2026-12-05'
  const active: ManagedOffer = { ...gray, status: 'ACTIVE', createdAt: today, endDate: today }
  const expired: ManagedOffer = { ...active, id: 'expired', startDate: '2026-12-01', endDate: '2026-12-04' }
  const pausedExpired: ManagedOffer = { ...expired, id: 'paused-expired', status: 'INACTIVE' }
  const scheduled = { ...active, id: 'scheduled', startDate: '2026-12-06', endDate: '2026-12-07' }
  const disabled = { ...expired, id: 'disabled', adminDisabled: true }
  const draft: ManagedOffer = { ...expired, id: 'draft', status: 'DRAFT' }
  const offers = [active, expired, pausedExpired, scheduled, disabled, draft]
  assert.deepEqual(selectManagedOffers(offers, '', 'ACTIVE', 'recent', today), [active])
  assert.deepEqual(selectManagedOffers(offers, '', 'CLOSED', 'recent', today), [expired, pausedExpired])
  assert.deepEqual(selectManagedOffers(offers, '', 'INACTIVE', 'recent', today), [])
  assert.deepEqual(selectManagedOffers(offers, '', 'SCHEDULED', 'recent', today), [scheduled])
  assert.deepEqual(selectManagedOffers(offers, '', 'DISABLED', 'recent', today), [disabled])
  assert.deepEqual(selectManagedOffers(offers, '', 'DRAFT', 'recent', today), [draft])
  assert.deepEqual(offers.filter(offer => canPauseOffer(managedOfferState(offer, today))), [active, scheduled])
  assert.deepEqual(offers.filter(offer => isPublishedOffer(offer, today)), [active])
})

test('a edição de uma oferta expirada permite publicar diretamente após renovar o período', () => {
  const active: ManagedOffer = { ...gray, status: 'ACTIVE', createdAt: localDateString(-7), startDate: localDateString(-7), endDate: localDateString(-1) }
  const values = initialEditorValues(active)
  assert.equal(values.available, true)
  assert.ok(validateEditor(values).endDate)

  const renewed = { ...values, endDate: localDateString(7) }
  assert.deepEqual(validateEditor(renewed), {})
  assert.equal(editorPayload(renewed, [], renewed.available).offer.status, 'ACTIVE')
  assert.equal(offerSaveResult(renewed, renewed.available), 'published')
  assert.equal(initialEditorValues({ ...active, status: 'INACTIVE', endDate: renewed.endDate }).available, false)
  assert.equal(initialEditorValues({ ...active, adminDisabled: true }).available, false)
})
