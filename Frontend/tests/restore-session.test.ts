import assert from 'node:assert/strict'
import { test } from 'node:test'
import { saveAdminProfilePhoto, saveProfilePhoto } from '../src/services/account.ts'
import { readSession, type UserSession } from '../src/services/auth.ts'
import { profilePositionKey } from '../src/utils/navigation.ts'

const buyer: UserSession = { userId: '01', userType: 'BUYER', accessToken: 'test' }
const admin: UserSession = { ...buyer, userType: 'ADMIN', role: 'SUPER_ADMIN', name: 'Admin' }

test('a rolagem do perfil é isolada por conta e compartilhada pelos atalhos do painel', () => {
  const key = profilePositionKey('/painel', buyer)
  assert.ok(key)
  assert.equal(profilePositionKey('/perfil/', buyer), key)
  assert.notEqual(profilePositionKey('/painel', { ...buyer, userId: '02' }), key)
  assert.notEqual(profilePositionKey('/painel', { ...buyer, userType: 'PRODUCER' }), key)
  const adminKey = profilePositionKey('/admin/perfil', admin)
  assert.ok(adminKey)
  assert.notEqual(adminKey, key)
  assert.equal(profilePositionKey('/admin/perfil/', admin), adminKey)
  assert.equal(profilePositionKey('/admin', admin), undefined)
  assert.equal(profilePositionKey('/painel/ofertas', buyer), undefined)
  assert.equal(profilePositionKey('/painel', null), undefined)
})

test('a sessão administrativa recupera o avatar salvo e respeita a remoção', async () => {
  for (const profilePicture of ['https://example.com/photo.jpg', null]) {
    const session = await readSession(Response.json({ ...admin, profilePicture }))
    assert.equal(session.profilePicture, profilePicture)
  }
  const legacy = await readSession(Response.json(admin))
  assert.equal(legacy.profilePicture, undefined)
})

test('o editor usa a rota da própria conta e envia apenas a foto ou a remoção', async context => {
  const base = 'https://example.com'
  const requests: Request[] = []
  context.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    requests.push(new Request(url, options))
    return Response.json({ profilePicture: null })
  })
  await saveAdminProfilePhoto('admin', null, base)
  await saveProfilePhoto('buyer', null, base)
  assert.deepEqual(requests.map(request => request.url), [base + '/admin/me/photo', base + '/users/me/photo'])
  assert.equal(requests[0].method, 'PUT')
  assert.equal(requests[0].headers.get('Authorization'), 'Bearer admin')
  assert.deepEqual(await requests[0].json(), { data: null })
})
