import type { Offer } from '../data/marketplace.ts'
import type { EditorPhoto, editorPayload } from '../data/offerEditor.ts'
import { apiBaseUrl } from './api.ts'

export type OfferStatus = 'ACTIVE' | 'INACTIVE' | 'EXPIRED' | 'SOLD_OUT' | 'CANCELLED' | 'DRAFT'
export type ManagedOffer = Offer & { status: OfferStatus; adminDisabled?: boolean; createdAt: string; updatedAt?: string; coverPhoto?: string | null }
export type UserProfile = {
  name: string
  email: string
  userType: 'BUYER' | 'PRODUCER'
  description: string | null
  location: string | null
  phone: string | null
  businessHours: string | null
  createdAt: string
  profilePicture?: string | null
}
export type ProfileUpdate = Pick<UserProfile, 'name' | 'email' | 'description' | 'location' | 'phone' | 'businessHours'>
export type NewOffer = Omit<Offer, 'id'>
export type OfferUpdate = Partial<Omit<ManagedOffer, 'id' | 'status'>> & { status?: OfferStatus }

async function request(path: string, token: string, method = 'GET', body?: object, baseUrl = apiBaseUrl, timeout = 15000): Promise<Response> {
  if (!baseUrl) throw new Error('O acesso à sua conta está temporariamente indisponível.')
  try {
    return await fetch(`${baseUrl.replace(/\/+$/, '')}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, ...(body && { 'Content-Type': 'application/json' }) },
      signal: AbortSignal.timeout(timeout),
      ...(body && { body: JSON.stringify(body) }),
    })
  } catch {
    throw new Error('Não foi possível conectar ao servidor. Confira sua conexão e tente novamente.')
  }
}

async function responseError(response: Response, fallback: string): Promise<never> {
  if (response.status === 401) throw new Error('Sua sessão expirou. Entre novamente para continuar.')
  if (response.status === 403) throw new Error('Você não tem permissão para alterar este conteúdo.')
  if (response.status === 404) throw new Error('Este conteúdo não está mais disponível. Atualize a página.')
  if (response.status === 409) throw new Error('Os dados foram alterados. Atualize a página e tente novamente.')
  throw new Error(fallback)
}

function isProfile(value: unknown): value is UserProfile {
  if (!value || typeof value !== 'object') return false
  const data = value as Record<string, unknown>
  const nullableText = (item: unknown) => item === null || typeof item === 'string'
  return typeof data.name === 'string' && typeof data.email === 'string'
    && ['BUYER', 'PRODUCER'].includes(String(data.userType))
    && nullableText(data.description) && nullableText(data.location)
    && nullableText(data.phone) && nullableText(data.businessHours)
    && typeof data.createdAt === 'string'
    && (data.profilePicture === undefined || data.profilePicture === null || typeof data.profilePicture === 'string' && /^https?:\/\//i.test(data.profilePicture))
}

function isManagedOffer(value: unknown): value is ManagedOffer {
  if (!value || typeof value !== 'object') return false
  const data = value as Record<string, unknown>
  return typeof data.id === 'string' && typeof data.title === 'string'
    && (typeof data.type === 'string' || data.type === null)
    && typeof data.size === 'string' && typeof data.price === 'number'
    && Number.isFinite(data.price) && typeof data.weight === 'number' && Number.isFinite(data.weight)
    && typeof data.description === 'string'
    && typeof data.minimumQuantity === 'number' && Number.isFinite(data.minimumQuantity)
    && typeof data.maximumQuantity === 'number' && Number.isFinite(data.maximumQuantity)
    && typeof data.createdAt === 'string' && Number.isFinite(Date.parse(data.createdAt))
    && typeof data.location === 'string' && typeof data.startDate === 'string' && Number.isFinite(Date.parse(data.startDate))
    && typeof data.endDate === 'string' && Number.isFinite(Date.parse(data.endDate))
    && (data.updatedAt === undefined || typeof data.updatedAt === 'string' && Number.isFinite(Date.parse(data.updatedAt)))
    && (data.coverPhoto === undefined || data.coverPhoto === null || typeof data.coverPhoto === 'string' && /^https?:\/\//i.test(data.coverPhoto))
    && ['ACTIVE', 'INACTIVE', 'EXPIRED', 'SOLD_OUT', 'CANCELLED', 'DRAFT'].includes(String(data.status))
}

export async function fetchMyProfile(token: string, baseUrl = apiBaseUrl): Promise<UserProfile> {
  const response = await request('/users/me', token, 'GET', undefined, baseUrl)
  if (!response.ok) return responseError(response, 'Não foi possível carregar os dados da conta.')
  const data: unknown = await response.json().catch(() => null)
  if (!isProfile(data)) throw new Error('O servidor retornou dados de conta inválidos.')
  return data
}

export async function updateMyProfile(token: string, data: ProfileUpdate, baseUrl = apiBaseUrl): Promise<void> {
  const response = await request('/users/me', token, 'PATCH', data, baseUrl)
  if (response.status === 409) throw new Error('Este e-mail já está em uso. Informe outro e-mail.')
  if (response.status === 400) throw new Error('Confira os dados do perfil. Informe um nome, um e-mail válido e, se preencher o telefone, inclua o DDD.')
  if (!response.ok) return responseError(response, 'Não foi possível atualizar o perfil.')
}

export function saveProfilePhoto(token: string, data: string | null, baseUrl = apiBaseUrl) {
  return putProfilePhoto('/users/me/photo', token, data, baseUrl)
}

export function saveAdminProfilePhoto(token: string, data: string | null, baseUrl = apiBaseUrl) {
  return putProfilePhoto('/admin/me/photo', token, data, baseUrl)
}

async function putProfilePhoto(path: string, token: string, data: string | null, baseUrl: string): Promise<string | null> {
  const response = await request(path, token, 'PUT', { data }, baseUrl, 90000)
  if (!response.ok) {
    if (response.status === 413) throw new Error('O envio excedeu o limite. Escolha uma foto menor.')
    if (response.status === 400) throw new Error('A foto não é válida. Escolha outra imagem JPG, PNG ou WebP.')
    if (response.status === 503) {
      const result = await response.json().catch(() => null)
      throw new Error(typeof result?.error === 'string' ? result.error : 'O envio da foto está temporariamente indisponível. Tente novamente.')
    }
    return responseError(response, 'Não foi possível salvar a foto de perfil. Tente novamente.')
  }
  const result = await response.json().catch(() => null)
  if (!result || !(result.profilePicture === null || typeof result.profilePicture === 'string' && /^https?:\/\//i.test(result.profilePicture))) throw new Error('Não foi possível confirmar a foto salva. Atualize a página para conferir.')
  return result.profilePicture
}

export async function fetchMyOffers(token: string, userId: string, baseUrl = apiBaseUrl): Promise<ManagedOffer[]> {
  const response = await request(`/offer/user/${encodeURIComponent(userId)}`, token, 'GET', undefined, baseUrl)
  if (!response.ok) return responseError(response, 'Não foi possível carregar suas ofertas.')
  const data: unknown = await response.json().catch(() => null)
  if (!Array.isArray(data) || !data.every(isManagedOffer)) throw new Error('O servidor retornou dados de ofertas inválidos.')
  return data
}

export async function createOffer(token: string, data: NewOffer, baseUrl = apiBaseUrl): Promise<void> {
  const response = await request('/offer/create', token, 'POST', data, baseUrl)
  if (!response.ok) return responseError(response, 'Não foi possível cadastrar a oferta.')
}

export async function updateOffer(token: string, id: string, data: OfferUpdate, baseUrl = apiBaseUrl): Promise<void> {
  const response = await request(`/offer/${encodeURIComponent(id)}`, token, 'PATCH', data, baseUrl)
  if (response.status === 400) {
    const body = await response.json().catch(() => null)
    if (typeof body?.error === 'string') throw new Error(body.error)
  }
  if (!response.ok) return responseError(response, 'Não foi possível atualizar a oferta.')
}

export async function deleteOffer(token: string, id: string, baseUrl = apiBaseUrl): Promise<void> {
  const response = await request(`/offer/${encodeURIComponent(id)}`, token, 'DELETE', undefined, baseUrl)
  if (!response.ok) return responseError(response, 'Não foi possível excluir a oferta.')
}

export async function fetchEditorPhotos(token: string, offerId: string, baseUrl = apiBaseUrl): Promise<EditorPhoto[]> {
  const response = await request(`/offerPhotos/offer/${encodeURIComponent(offerId)}`, token, 'GET', undefined, baseUrl)
  if (!response.ok) return responseError(response, 'Não foi possível carregar as fotos da oferta.')
  const data: unknown = await response.json().catch(() => null)
  return readEditorPhotos(data)
}

function readEditorPhotos(data: unknown): EditorPhoto[] {
  if (!Array.isArray(data) || !data.every(photo => photo && typeof photo.id === 'string' && typeof photo.imageUrl === 'string' && /^https?:\/\//i.test(photo.imageUrl) && typeof photo.description === 'string')) throw new Error('O servidor retornou fotos inválidas.')
  return data.map(photo => ({ ...photo, key: photo.id }))
}

export async function saveEditedOffer(token: string, id: string, data: ReturnType<typeof editorPayload>, baseUrl = apiBaseUrl): Promise<EditorPhoto[]> {
  const response = await request(`/offer/${encodeURIComponent(id)}/editor`, token, 'PUT', data, baseUrl, 90000)
  if (!response.ok) {
    if (response.status === 413) throw new Error('O envio excedeu o limite. Ajuste as fotos novamente e tente salvar.')
    if (response.status === 400 || response.status === 503) {
      const result = await response.json().catch(() => null)
      throw new Error(typeof result?.error === 'string' ? result.error : response.status === 503 ? 'O envio das fotos está temporariamente indisponível. Tente novamente.' : 'Confira os campos da oferta.')
    }
    return responseError(response, 'Não foi possível salvar a oferta. Suas alterações continuam nesta tela.')
  }
  const saved = await response.json().catch(() => null)
  return readEditorPhotos(saved?.photos)
}

export async function createOfferWithPhotos(token: string, data: ReturnType<typeof editorPayload> & { sourceOfferId?: string }, baseUrl = apiBaseUrl): Promise<{ id: string; photos: EditorPhoto[] }> {
  const response = await request('/offer/editor', token, 'POST', data, baseUrl, 90000)
  if (!response.ok) {
    if (response.status === 413) throw new Error('O envio excedeu o limite. Ajuste as fotos novamente e tente salvar.')
    if (response.status === 400 || response.status === 503) {
      const result = await response.json().catch(() => null)
      throw new Error(typeof result?.error === 'string' ? result.error : response.status === 503 ? 'O envio das fotos está temporariamente indisponível. Tente novamente.' : 'Confira os campos da oferta.')
    }
    return responseError(response, 'Não foi possível cadastrar a oferta. Seus dados continuam nesta tela.')
  }
  const saved = await response.json().catch(() => null)
  if (typeof saved?.id !== 'string' || !/^[a-z0-9_-]{1,36}$/i.test(saved.id)) throw new Error('Não foi possível confirmar o cadastro. Verifique Minhas ofertas antes de tentar novamente.')
  return { id: saved.id, photos: readEditorPhotos(saved.photos) }
}
