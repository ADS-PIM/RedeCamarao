import { useRef, useState, type FormEvent } from 'react'
import { Icon } from '../../components/Icon'
import { ProfilePhotoEditor } from '../../components/ProfilePhotoEditor'
import { useModerationData } from '../../hooks/useModerationData'
import { saveAdminProfilePhoto } from '../../services/account'
import type { UserSession } from '../../services/auth'
import { authorizedFetch, dateText, type Authorized } from '../../services/moderation'
import { LoadState } from './AdminShared'

type Profile = {
  name: string
  email: string
  role: 'SUPER_ADMIN' | 'ADMIN'
  active: boolean
  createdAt: string
  profile_picture: string | null
}

type ProfileProps = {
  userId: string
  auth: Authorized
  onProfileSaved: (changes: Pick<UserSession, 'name' | 'profilePicture'>) => void
}

export function AdminProfile(props: ProfileProps) {
  const [version, setVersion] = useState(0)
  const { data, error } = useModerationData<Profile>(props.auth, '/admin/' + encodeURIComponent(props.userId), version)

  return <>
    <header className="mod-heading"><h1>Meu perfil</h1></header>
    {data ? <ProfileEditor {...props} initial={data} /> : <LoadState error={error} retry={() => setVersion(value => value + 1)} />}
  </>
}

function ProfileEditor({ initial, userId, auth, onProfileSaved }: ProfileProps & { initial: Profile }) {
  const [profile, setProfile] = useState(initial)
  const [draft, setDraft] = useState<Pick<Profile, 'name' | 'email'> | null>(null)
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const [saveError, setSaveError] = useState('')
  const [success, setSuccess] = useState('')
  const superAdmin = profile.role === 'SUPER_ADMIN'
  const name = draft?.name.trim() ?? ''
  const email = draft?.email.trim().toLowerCase() ?? ''
  const emailChanged = superAdmin && email !== profile.email.toLowerCase()
  const canSave = Boolean(name && (!superAdmin || email) && (name !== profile.name || emailChanged))

  async function updatePhoto(data: string | null) {
    const profilePicture = await auth(token => saveAdminProfilePhoto(token, data))
    setProfile(current => ({ ...current, profile_picture: profilePicture }))
    onProfileSaved({ profilePicture })
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!canSave || pending.current) return
    pending.current = true
    setBusy(true)
    setSaveError('')
    try {
      const changes = { name, ...(emailChanged && { email }) }
      await auth(token => authorizedFetch(token, '/admin/' + encodeURIComponent(userId), changes, 'PATCH'))
      setProfile(current => ({ ...current, ...changes }))
      onProfileSaved({ name })
      setDraft(null)
      setSuccess(emailChanged ? 'Perfil atualizado. Entre novamente com o novo e-mail.' : 'Perfil atualizado.')
    } catch (reason) {
      setSaveError(reason instanceof Error ? reason.message : 'Não foi possível salvar o perfil.')
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  return <section className="mod-panel mod-profile" data-profile-content aria-label="Dados da conta">
    <div className="mod-profile-identity">
      <div><h2>{profile.name}</h2><p>{superAdmin ? 'Administrador principal' : 'Moderador'}</p></div>
      {!draft && <button type="button" className="button button-secondary" onClick={() => {
        setDraft({ name: profile.name, email: profile.email })
        setSuccess('')
        setSaveError('')
      }}><Icon name="edit" />Editar perfil</button>}
    </div>
    <ProfilePhotoEditor src={profile.profile_picture} fallback="shield" onSave={updatePhoto} />
    {draft && <form className="mod-profile-form" onSubmit={save}>
      <label>Nome<input autoFocus required maxLength={255} autoComplete="name" value={draft.name} disabled={busy} onChange={event => setDraft({ ...draft, name: event.target.value })} /></label>
      {superAdmin && <label>E-mail<input type="email" required maxLength={320} autoComplete="email" value={draft.email} disabled={busy} onChange={event => setDraft({ ...draft, email: event.target.value })} /></label>}
      {emailChanged && <small>Ao alterar o e-mail, será preciso entrar novamente.</small>}
      <div className="mod-actions">
        <button type="button" className="button button-secondary" disabled={busy} onClick={() => { setDraft(null); setSaveError('') }}>Cancelar</button>
        <button className="button button-success" disabled={busy || !canSave}>{busy ? 'Salvando…' : 'Salvar perfil'}</button>
      </div>
      {saveError && <p className="mod-error" role="alert">{saveError}</p>}
    </form>}
    {success && <p className="mod-success" role="status">{success}</p>}
    <dl className="mod-facts">
      {(!draft || !superAdmin) && <div><dt>E-mail</dt><dd>{profile.email}</dd></div>}
      <div><dt>Cadastro</dt><dd>{dateText(profile.createdAt)}</dd></div>
      <div><dt>Situação da conta</dt><dd>{profile.active ? 'Ativa' : 'Inativa'}</dd></div>
    </dl>
  </section>
}
