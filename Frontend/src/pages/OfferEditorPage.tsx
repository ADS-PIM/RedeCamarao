import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { FormField } from '../components/FormField'
import { Icon } from '../components/Icon'
import { Dialog } from '../components/Dialog'
import { PhotoAdjustmentDialog } from '../components/PhotoAdjustmentDialog'
import type { PhotoAdjustment } from '../utils/photoAdjustment'
import { ProductCard } from '../components/ProductCard'
import { blankEditorValues, changeEditorUnit, editorPayload, initialEditorValues, myOffersHref, offerSavedAnchor, offerSaveMessages, offerSaveResult, validateEditor } from '../data/offerEditor'
import { localDateString } from '../data/account'
import { unitOptions } from '../data/offerUnits'
import type { MeasuredField, WeightUnit } from '../data/offerUnits'
import type { EditorPhoto, OfferEditorValues } from '../data/offerEditor'
import { createOfferWithPhotos, fetchMyOffers, fetchMyProfile, fetchEditorPhotos, saveEditedOffer } from '../services/account'
import type { UserSession } from '../services/auth'
import { useAuthenticatedAction } from '../hooks/useAuthenticatedAction'
import { brazilianStates } from '../utils/registration'
import { sizeOptions } from '../data/products'
import './OfferEditorPage.css'

const maxOfferPhotos = 5
const maxOfferPhotoSize = 10 * 1024 * 1024
const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const jpegSignature = [0xff, 0xd8, 0xff]
const invalidPhotoMessage = 'Escolha fotos JPG ou PNG de até 10 MB cada.'

async function readOfferPhoto(file: File): Promise<EditorPhoto> {
  const header = new Uint8Array(await file.slice(0, pngSignature.length).arrayBuffer())
  const type = pngSignature.every((byte, index) => header[index] === byte) ? 'image/png'
    : jpegSignature.every((byte, index) => header[index] === byte) ? 'image/jpeg' : null
  if (!type) throw new Error(invalidPhotoMessage)

  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Não foi possível ler a foto.'))
    reader.readAsDataURL(file.slice(0, file.size, type))
  })
  const image = new Image()
  image.src = data
  await image.decode().catch(() => { throw new Error('Uma das imagens está danificada. Escolha outra foto.') })
  return { key: crypto.randomUUID(), data, imageUrl: data, description: '' }
}

export function OfferEditorPage({ offerId, duplicateOf, session, restoring, onSessionChange, onProfileLoad, onCreated }: {
  offerId?: string; duplicateOf?: string | null; session: UserSession | null; restoring: boolean;
  onSessionChange: (session: UserSession | null) => void; onProfileLoad: (name: string, profilePicture: string | null, location: string | null) => void
  onCreated: (href: string, options: { replace: boolean }) => void
}) {
  const [values, setValues] = useState<OfferEditorValues | null>(null)
  const [photos, setPhotos] = useState<EditorPhoto[]>([])
  const [pendingPhotos, setPendingPhotos] = useState<EditorPhoto[]>([])
  const [editingPhoto, setEditingPhoto] = useState<EditorPhoto | null>(null)
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [offerUnavailable, setOfferUnavailable] = useState<'missing' | 'disabled' | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [errors, setErrors] = useState<ReturnType<typeof validateEditor>>({})
  const [feedback, setFeedback] = useState('')
  const [success, setSuccess] = useState('')
  const [saving, setSaving] = useState(false)
  const [reading, setReading] = useState(false)
  const [draggingPhoto, setDraggingPhoto] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const [preview, setPreview] = useState(false)
  const [dirty, setDirty] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const saveError = useRef<HTMLParagraphElement>(null)
  const saveSuccess = useRef<HTMLParagraphElement>(null)
  const pending = useRef(false)
  const action = useAuthenticatedAction(session, onSessionChange)
  const userId = session?.userId
  const userType = session?.userType

  useEffect(() => {
    document.title = `${offerId ? 'Editar oferta' : 'Cadastrar oferta'} | RedeCamarão`
    if (restoring || !userId || userType !== 'PRODUCER') return
    let active = true
    Promise.resolve().then(async () => {
      setLoading(true); setLoadError(''); setOfferUnavailable(null)
      const profile = await action(fetchMyProfile)
      if (!active) return
      setName(profile.name); onProfileLoad(profile.name, profile.profilePicture ?? null, profile.location)
      const defaults = blankEditorValues(profile.location)
      const sourceId = offerId ?? duplicateOf
      if (sourceId == null) {
        setValues(defaults)
        setPhotos([]); setDirty(false); return
      }
      const offers = await action(token => fetchMyOffers(token, userId))
      if (!active) return
      const offer = offers.find(item => item.id === sourceId)
      if (!offer) { setOfferUnavailable('missing'); return }
      if (offer.adminDisabled) { setOfferUnavailable('disabled'); return }
      const initialValues = initialEditorValues(offer)
      if (!offerId) {
        setValues({ ...initialValues, title: `${offer.title} — cópia`.slice(0, 255), startDate: defaults.startDate, endDate: defaults.endDate, available: false })
        setPhotos([]); setDirty(false); return
      }
      const currentPhotos = await action(token => fetchEditorPhotos(token, offerId))
      if (active) {
        setValues(initialValues); setPhotos(currentPhotos); setDirty(false)
      }
    }).catch(error => { if (active) setLoadError(error instanceof Error ? error.message : 'Não foi possível carregar esta oferta.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [offerId, duplicateOf, userId, userType, restoring, attempt, action, onProfileLoad])

  useEffect(() => {
    if (success) saveSuccess.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }, [success])

  useEffect(() => {
    if (!dirty) return
    const unload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    const leave = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !(event.target instanceof Element)) return
      const link = event.target.closest<HTMLAnchorElement>('a[href]')
      if (!link || link.target === '_blank' || link.origin !== window.location.origin) return
      if (!window.confirm('Sair sem salvar as alterações desta oferta?')) { event.preventDefault(); event.stopPropagation() }
    }
    window.addEventListener('beforeunload', unload)
    document.addEventListener('click', leave, true)
    return () => { window.removeEventListener('beforeunload', unload); document.removeEventListener('click', leave, true) }
  }, [dirty])

  function change<K extends keyof OfferEditorValues>(key: K, value: OfferEditorValues[K]) {
    setValues(current => current && ({ ...current, [key]: value })); setDirty(true); setSuccess('')
    setErrors(current => ({ ...current, [key]: undefined }))
  }
  function changeUnit(field: MeasuredField, unit: WeightUnit) {
    setValues(current => current && changeEditorUnit(current, field, unit))
    setDirty(true); setSuccess(''); setErrors({})
  }
  async function addPhotos(files: FileList | null) {
    if (!files?.length || pending.current || editingPhoto || pendingPhotos.length) return
    const selected = Array.from(files)
    if (fileInput.current) fileInput.current.value = ''
    setPhotoError(''); setFeedback(''); setSuccess('')
    if (selected.length + photos.length > maxOfferPhotos) { setPhotoError('Você pode adicionar até 5 fotos.'); return }
    if (selected.some(file => !file.size || file.size > maxOfferPhotoSize)) { setPhotoError(invalidPhotoMessage); return }
    pending.current = true
    setReading(true)
    try {
      const results = await Promise.allSettled(selected.map(readOfferPhoto))
      const additions = results.flatMap(result => result.status === 'fulfilled' ? [result.value] : [])
      const failure = results.find(result => result.status === 'rejected')
      setPendingPhotos(additions)
      if (failure) setPhotoError(failure.reason instanceof Error ? failure.reason.message : 'Não foi possível adicionar as fotos.')
    } finally { pending.current = false; setReading(false) }
  }
  function makeCover(key: string) { setPhotos(current => [...current.filter(photo => photo.key === key), ...current.filter(photo => photo.key !== key)]); setDirty(true); setSuccess('') }

  function applyPhotoAdjustment(data: string, adjustment: PhotoAdjustment) {
    const photo = editingPhoto ?? pendingPhotos[0]
    if (!photo) return
    const adjusted: EditorPhoto = { key: photo.key, data, imageUrl: data, description: photo.description, sourceData: photo.sourceData ?? photo.imageUrl, adjustment }
    if (editingPhoto) { setPhotos(current => current.map(item => item.key === photo.key ? adjusted : item)); setEditingPhoto(null) }
    else { setPhotos(current => [...current, adjusted]); setPendingPhotos(current => current.slice(1)) }
    setDirty(true); setSuccess(''); setFeedback('')
  }

  async function save(publish: boolean | 'DRAFT') {
    if (!values || pending.current || reading || editingPhoto || pendingPhotos.length) return
    const invalid = validateEditor(values, publish === true)
    setErrors(invalid); setFeedback(''); setSuccess('')
    if (Object.keys(invalid).length) {
      setFeedback('Confira os campos destacados antes de salvar.')
      requestAnimationFrame(() => document.querySelector<HTMLElement>('.offer-editor-main [aria-invalid="true"]')?.focus())
      return
    }
    if (photos.length > maxOfferPhotos) { setFeedback('Remova as fotos excedentes para manter no máximo 5.'); return }
    pending.current = true; setSaving(true)
    try {
      const payload = editorPayload(values, photos, publish)
      if (!offerId) {
        await action(token => createOfferWithPhotos(token, { ...payload, ...(duplicateOf ? { sourceOfferId: duplicateOf } : {}) }))
        setDirty(false)
        onCreated(`${myOffersHref}?criada=${offerSaveResult(values, publish)}#${offerSavedAnchor}`, { replace: true })
        return
      }
      const savedPhotos = await action(token => saveEditedOffer(token, offerId, payload))
      setPhotos(savedPhotos); setValues(current => current && ({ ...current, available: publish === true })); setDirty(false)
      setSuccess(offerSaveMessages[offerSaveResult(values, publish)])
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Não foi possível salvar esta oferta.')
      requestAnimationFrame(() => saveError.current?.focus())
    }
    finally { setSaving(false); pending.current = false }
  }

  const blocked = restoring || !session || session.userType !== 'PRODUCER' || loading || loadError || offerUnavailable || !values
  if (blocked) return <main id="main-content" className="offer-editor-main"><section className="container editor-state" role={loadError ? 'alert' : 'status'}>
    <Icon name={restoring || (session?.userType === 'PRODUCER' && loading) ? 'waves' : 'info'} />
    <h1>{restoring ? 'Carregando sua conta...' : !session ? 'Entre para gerenciar suas ofertas' : session.userType !== 'PRODUCER' ? 'Área exclusiva do produtor' : loading ? 'Carregando formulário...' : loadError ? 'Não foi possível carregar a oferta' : offerUnavailable === 'disabled' ? 'Oferta desativada pela administração' : 'Oferta não encontrada'}</h1>
    <p>{loadError || (offerUnavailable === 'disabled' ? 'Somente a administração pode gerenciar esta oferta enquanto ela estiver desativada.' : offerUnavailable === 'missing' ? 'Esta oferta não pertence à sua conta ou foi removida.' : 'Gerencie as ofertas da sua própria fazenda com sua conta de produtor.')}</p>
    {loadError && <button type="button" className="button button-secondary" onClick={() => setAttempt(current => current + 1)}>Tentar novamente</button>}
    {!session && !restoring ? <a className="button button-primary" href="/entrar">Entrar</a> : offerUnavailable ? <a className="button button-secondary" href={myOffersHref}>Voltar às minhas ofertas</a> : !loading && <a className="button button-secondary" href="/painel">Acessar painel</a>}
  </section></main>

  const checks = [
    { label: 'Pelo menos uma foto adicionada', done: photos.length > 0 },
    { label: 'Título com pelo menos 12 caracteres', done: values.title.trim().length >= 12 },
    { label: 'Preço e quantidades válidos', done: !['price', 'weight', 'minimumQuantity', 'maximumQuantity'].some(key => validateEditor(values)[key as keyof OfferEditorValues]) },
    { label: 'Descrição com pelo menos 80 caracteres', done: values.description.trim().length >= 80 },
    { label: 'Localização e período preenchidos', done: !['city', 'state', 'startDate', 'endDate'].some(key => validateEditor(values)[key as keyof OfferEditorValues]) },
  ]
  const completeness = checks.filter(check => check.done).length * 20
  const cropPhoto = editingPhoto ?? pendingPhotos[0]
  const busy = saving || reading || Boolean(cropPhoto)
  const today = localDateString()
  const publishAction = values.startDate > today ? 'agendar' : 'publicar'
  const submitLabel = saving ? 'Salvando...' : values.available ? `${offerId ? 'Salvar' : 'Cadastrar'} e ${publishAction}` : 'Salvar como pausada'
  const publicationHint = values.endDate && values.endDate < today ? 'O período informado já terminou. Atualize as datas para publicar a oferta.'
    : values.available && values.startDate > today ? 'A oferta aparecerá no marketplace a partir da data inicial.'
    : 'Desmarque para salvar como pausada.'
  const field = (key: keyof Omit<OfferEditorValues, 'available' | 'state' | 'description' | 'type' | 'size'>, label: string, type = 'text', hint?: string) => <FormField id={`editor-${key}`} label={label} type={type} required value={values[key]} onChange={value => change(key, value)} error={errors[key]} hint={hint} disabled={busy} maxLength={type === 'date' ? undefined : key === 'city' ? 200 : key === 'title' ? 255 : 20} inputMode={['price', 'weight', 'minimumQuantity', 'maximumQuantity'].includes(key) ? 'decimal' : undefined} />
  const select = (key: 'type' | 'size' | 'state', label: string, options: { value: string; label: string }[]) => <div className="form-field"><label htmlFor={`editor-${key}`}>{label} *</label><select id={`editor-${key}`} disabled={busy} value={values[key]} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `editor-${key}-error` : undefined} onChange={event => change(key, event.target.value)}><option value="">Selecione</option>{values[key] && !options.some(option => option.value === values[key]) && <option value={values[key]}>{values[key]}</option>}{options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select>{errors[key] && <p className="field-error" id={`editor-${key}-error`}>{errors[key]}</p>}</div>
  const measuredField = (key: MeasuredField, label: string) => {
    const unit = values[`${key}Unit`]
    const errorId = `editor-${key}-error`
    const unitName = unit === 'g' ? 'gramas' : 'quilogramas'
    return <div className="editor-measure-field">
      <div className="editor-measure-heading">
        <label htmlFor={`editor-${key}`}>{label}{key === 'price' ? ' (R$)' : ''} <span aria-hidden="true">*</span></label>
      </div>
      <div className={`editor-measure-input${errors[key] ? ' has-error' : ''}`}>
        <input id={`editor-${key}`} type="text" required inputMode="decimal" maxLength={20} value={values[key]} disabled={busy}
          aria-label={key === 'price' ? `${label}, em reais por ${unit === 'g' ? 'grama' : 'quilograma'}` : `${label}, em ${unitName}`}
          aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? errorId : undefined}
          placeholder={key === 'price' ? unit === 'g' ? 'Ex.: 0,0349' : 'Ex.: 34,90' : unit === 'g' ? 'Ex.: 500' : key === 'minimumQuantity' ? 'Ex.: 0,8' : key === 'maximumQuantity' ? 'Ex.: 30' : 'Ex.: 300'}
          onChange={event => change(key, event.target.value)} />
        <span className="editor-measure-suffix" aria-hidden="true">{key === 'price' ? `R$/${unit}` : unit}</span>
      </div>
      <div className="editor-measure-unit">
        <select id={`editor-${key}-unit`} aria-label={`Unidade de medida: ${label.toLowerCase()}`} value={unit} disabled={busy} onChange={event => changeUnit(key, event.target.value as WeightUnit)}>{unitOptions.map(option => <option key={option.value} value={option.value}>{option.value === 'kg' ? 'Quilos' : 'Gramas'}</option>)}</select>
      </div>
      {errors[key] && <p className="field-error editor-measure-message" id={errorId}>{errors[key]}</p>}
    </div>
  }

  return <main id="main-content" className="offer-editor-main">
    <section className="editor-heading"><div className="container editor-heading-inner"><div><p className="editor-eyebrow">Minhas ofertas</p><h1>{offerId ? 'Editar oferta' : 'Cadastrar oferta'}</h1><p>{offerId ? 'Atualize os dados e as fotos do seu lote.' : 'Apresente seu lote com fotos e informações para os compradores.'}</p></div>
      <button type="button" className="button button-secondary" disabled={busy} onClick={() => setPreview(true)}><Icon name="eye" />Visualizar</button>
    </div></section>
    <div className="container editor-layout">
      <form id="offer-editor-form" noValidate onSubmit={(event: FormEvent) => { event.preventDefault(); void save(values.available) }}>
        <section className="editor-panel" aria-labelledby="editor-photos-title"><div className="editor-panel-heading"><div><h2 id="editor-photos-title">Fotos da oferta</h2><p>Adicione até {maxOfferPhotos} fotos.</p></div><span className="editor-photo-count">{photos.length} de {maxOfferPhotos}</span></div>
          <p className="editor-photo-notice" id="editor-photo-notice"><Icon name="info" /><span><strong>Foto de exposição:</strong> a primeira foto anexada será exibida nos cards da oferta. Para trocar, use “Definir capa” na foto desejada.</span></p>
          <div className="editor-photos">{photos.map((photo, index) => <figure className={`editor-photo${index === 0 ? ' editor-photo-cover' : ''}`} key={photo.key}><img src={photo.imageUrl} alt={photo.description || `Foto ${index + 1} da oferta`} onError={event => { event.currentTarget.style.visibility = 'hidden'; event.currentTarget.parentElement?.classList.add('editor-photo-failed') }} /><figcaption><button type="button" disabled={busy} aria-pressed={index === 0} className={index === 0 ? 'is-cover' : ''} onClick={() => makeCover(photo.key)} aria-label={index === 0 ? 'Foto de capa' : `Usar foto ${index + 1} como capa`}>{index === 0 ? 'Capa' : 'Definir capa'}</button><button type="button" disabled={busy} className="editor-photo-adjust" onClick={() => setEditingPhoto(photo)} aria-label={`Ajustar foto ${index + 1}`}><Icon name="edit" />Ajustar</button><button type="button" disabled={busy} aria-label={`Remover foto ${index + 1}`} title={`Remover foto ${index + 1}`} onClick={() => { setPhotos(current => current.filter(item => item.key !== photo.key)); setDirty(true); setSuccess('') }}><Icon name="trash" /><span className="visually-hidden">Remover</span></button></figcaption></figure>)}
          {photos.length < maxOfferPhotos && <button type="button" className={`editor-add-photo${draggingPhoto ? ' is-dragging' : ''}`} disabled={busy}
            aria-labelledby="editor-add-photo-label" aria-describedby="editor-photo-formats" onClick={() => fileInput.current?.click()}
            onDragOver={event => {
              if (!event.dataTransfer.types.includes('Files')) return
              event.preventDefault()
              event.dataTransfer.dropEffect = busy ? 'none' : 'copy'
              if (!busy) setDraggingPhoto(true)
            }} onDragLeave={() => setDraggingPhoto(false)} onDrop={event => {
              event.preventDefault()
              setDraggingPhoto(false)
              void addPhotos(event.dataTransfer.files)
            }}><Icon name="images" /><strong id="editor-add-photo-label">{reading ? 'Lendo fotos...' : 'Adicionar foto'}</strong><small id="editor-photo-formats">Arraste as fotos até aqui ou clique para escolher. JPG ou PNG · até 10 MB por foto</small></button>}</div>
          <input className="visually-hidden" ref={fileInput} type="file" tabIndex={-1} accept="image/jpeg,image/png,.jpg,.jpeg,.png" multiple disabled={busy} aria-label="Selecionar fotos" aria-describedby="editor-photo-notice" onChange={event => void addPhotos(event.target.files)} />
          {photoError && <p className="field-error" role="alert">{photoError}</p>}
          {photos.length === 0 && <p className="editor-photo-hint">Mostre o lote real para ajudar o comprador a conhecer sua oferta.</p>}
        </section>
        <section className="editor-panel" aria-labelledby="editor-info-title"><h2 id="editor-info-title">Informações principais</h2><div className="editor-fields"><div className="editor-field-wide">{field('title', 'Título da oferta', 'text', 'Seja direto: tipo de camarão, condição e quantidade.')}</div>
          <div className="form-field editor-field-wide"><label htmlFor="editor-description">Descrição *</label><textarea id="editor-description" rows={5} maxLength={1000} disabled={busy} value={values.description} aria-invalid={Boolean(errors.description)} aria-describedby="editor-description-help" onChange={event => change('description', event.target.value)} /><p id="editor-description-help" className={errors.description ? 'field-error' : 'field-hint'}>{errors.description || `${values.description.length}/1.000 caracteres. Descreva o lote e as condições de negociação.`}</p></div>
          {select('type', 'Tipo de camarão', ['Camarão cinza', 'Camarão branco'].map(value => ({ value, label: value })))}{select('size', 'Tamanho', sizeOptions.map(option => ({ value: option.label, label: option.label })))}
        </div></section>
        <section className="editor-panel" aria-labelledby="editor-price-title"><h2 id="editor-price-title">Preço e quantidade</h2><div className="editor-fields editor-price-fields">{measuredField('price', 'Preço')}{measuredField('weight', 'Quantidade disponível')}{measuredField('minimumQuantity', 'Quantidade mínima')}{measuredField('maximumQuantity', 'Quantidade máxima')}</div>
          <div className="editor-fields">{field('city', 'Cidade')}{select('state', 'Estado', brazilianStates.map(state => ({ value: state.code, label: `${state.name} (${state.code})` })))}{field('startDate', 'Disponível a partir de', 'date')}{field('endDate', 'Disponível até', 'date', 'Após esta data, a oferta deixa de aparecer no marketplace.')}</div>
          <label className="editor-available"><input type="checkbox" checked={values.available} disabled={busy} onChange={event => change('available', event.target.checked)} /><span><strong>Publicar durante o período informado</strong><small>{publicationHint}</small></span></label>
        </section>
        <div>
          <div className="editor-bottom-actions">
            <a className="button button-secondary" href={myOffersHref}>Voltar às minhas ofertas</a>
            <div className="editor-save-actions">
              <button type="button" className="button button-secondary" disabled={busy} onClick={() => void save('DRAFT')}>Salvar rascunho</button>
              <button type="submit" className="button button-success" disabled={busy}>{submitLabel}</button>
            </div>
          </div>
          {feedback && <p ref={saveError} className="editor-error editor-save-feedback" role="alert" tabIndex={-1}><Icon name="info" />{feedback}</p>}
          <div role="status">{success && <p ref={saveSuccess} className="editor-success editor-save-feedback"><Icon name="check" />{success}</p>}</div>
        </div>
      </form>
      <aside className="editor-sidebar" aria-label="Orientações para o anúncio"><section className="editor-panel"><h2>Preenchimento do anúncio</h2><progress value={completeness} max={100} aria-label="Preenchimento do anúncio" /><strong className="editor-completeness">{completeness}% completo</strong><ul>{checks.map(check => <li key={check.label}><Icon name={check.done ? 'check' : 'info'} className={check.done ? 'editor-check-done' : ''} /><span>{check.label}</span></li>)}</ul></section>
        <section className="editor-panel"><h2>Antes de publicar</h2><ul><li><Icon name="info" /><span>Confirme se a quantidade e o período estão atualizados.</span></li><li><Icon name="info" /><span>Use fotos reais e uma descrição clara do lote.</span></li><li><Icon name="info" /><span>Combine os detalhes da negociação diretamente com o comprador.</span></li></ul></section>
        <p className="editor-note"><Icon name="info" />Os dados e as fotos só são alterados após salvar. Salvar como pausada retira a oferta do marketplace.</p>
      </aside>
    </div>
    {cropPhoto && <PhotoAdjustmentDialog key={cropPhoto.key} source={cropPhoto.sourceData ?? cropPhoto.imageUrl} kind="offer" initial={cropPhoto.adjustment}
      pendingCount={editingPhoto ? 0 : pendingPhotos.length - 1} onApply={applyPhotoAdjustment} onClose={() => { setEditingPhoto(null); setPendingPhotos([]) }} />}
    {preview && <Dialog titleId="editor-preview-title" onClose={() => setPreview(false)}><div className="editor-preview-heading"><div><p className="editor-eyebrow">Prévia das alterações</p><h2 id="editor-preview-title">Sua oferta</h2></div><button type="button" className="button button-secondary" onClick={() => setPreview(false)} aria-label="Fechar prévia"><Icon name="close" /></button></div>
      <div className="editor-preview-card"><ProductCard offer={{ ...editorPayload(values, photos, values.available).offer, id: offerId ?? 'preview', title: values.title || 'Título da oferta', price: Number(editorPayload(values, photos, values.available).offer.price) || 0, weight: Number(editorPayload(values, photos, values.available).offer.weight) || 0, size: values.size || 'Tamanho a informar' }} producerName={name} photo={photos[0]} preview available={values.available} /><p className="editor-note">Esta é uma prévia. As alterações ainda precisam ser salvas.</p></div>
    </Dialog>}
  </main>
}
