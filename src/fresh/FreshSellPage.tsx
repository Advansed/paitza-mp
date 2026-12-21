import React, { useEffect, useState } from 'react'
import { Link, useHistory, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { takePicture } from '../components/Files'
import { loginGetters } from '../Store/loginStore'
import { dataUrlToFile, freshPhotoUrl, getMineFresh, listMineFresh, pauseFresh, saveFresh, uploadFreshPhoto } from './api'
import { FreshShell, money, qtyLabel } from './FreshShell'
import { FRESH_CATEGORIES, type FreshProduct } from './types'

const emptyForm = {
  category: 'fruit',
  name: '',
  variety: '',
  originCountry: '',
  location: '',
  quantity: '',
  unit: 'kg',
  price: '',
  currency: 'USD',
  quality: '',
  caliber: '',
  packaging: '',
  readyDate: '',
  storage: '',
  transportNote: '',
  documents: '',
}

export const FreshSellPage: React.FC = () => {
  const { t } = useTranslation('fresh')
  const history = useHistory()
  const { id } = useParams<{ id?: string }>()
  const [mine, setMine] = useState<FreshProduct[]>([])
  const [form, setForm] = useState(emptyForm)
  const [photos, setPhotos] = useState<string[]>([])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const loadMine = () => {
    listMineFresh()
      .then((data) => {
        if (data?.success) setMine(data.items || [])
      })
      .catch(() => undefined)
  }

  useEffect(() => {
    if (!loginGetters.getToken()) {
      history.replace('/login')
      return
    }
    loadMine()
  }, [history])

  useEffect(() => {
    if (!id || !loginGetters.getToken()) return
    getMineFresh(id).then((data) => {
      const item = data?.item as FreshProduct | undefined
      if (!item) return
      const quantity = item.unit === 't' ? String(item.quantityKg / 1000) : String(item.quantityKg)
      const price = item.unit === 't' ? String(item.pricePerKg * 1000) : String(item.pricePerKg)
      setForm({
        category: item.category,
        name: item.name,
        variety: item.variety || '',
        originCountry: item.originCountry,
        location: item.location,
        quantity,
        unit: item.unit,
        price,
        currency: item.currency,
        quality: item.quality || '',
        caliber: item.caliber || '',
        packaging: item.packaging || '',
        readyDate: item.readyDate || '',
        storage: item.storage || '',
        transportNote: item.transportNote || '',
        documents: item.documents || '',
      })
      setPhotos(item.photos || [])
    })
  }, [id])

  const set = (key: keyof typeof emptyForm, value: string) => setForm((prev) => ({ ...prev, [key]: value }))

  const addPhoto = async () => {
    if (photos.length >= 10) return
    const shot = await takePicture()
    if (!shot?.dataUrl) return
    try {
      const file = await dataUrlToFile(shot.dataUrl, `fresh.${shot.format || 'jpg'}`)
      const key = await uploadFreshPhoto(file)
      setPhotos((prev) => [...prev, key].slice(0, 10))
    } catch (err) {
      setError(err instanceof Error ? err.message : t('photoFailed'))
    }
  }

  const save = async () => {
    setSaving(true)
    setError('')
    try {
      const data = await saveFresh({ id, ...form, photos })
      if (!data?.success) {
        setError(data?.message || t('saveFailed'))
        return
      }
      history.push('/fresh/sell')
      setForm(emptyForm)
      setPhotos([])
      loadMine()
    } catch {
      setError(t('saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <FreshShell>
      <div className="pf-form">
        <section className="pf-panel">
          <div className="pf-row-actions" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
            <h1 style={{ margin: 0 }}>{t('sellerCabinet')}</h1>
            <Link to="/fresh">{t('back')}</Link>
          </div>
          <div className="pf-mine">
            {mine.map((item) => (
              <div key={item.id} className="pf-mine-item">
                <div>
                  <strong>{item.name}</strong>
                  <div className="pf-muted">
                    {qtyLabel(item)} · {money(item.pricePerKg, item.currency)}/{t('kg')} · {item.status === 'paused' ? t('paused') : t('onSale')}
                  </div>
                </div>
                <div className="pf-row-actions">
                  <button type="button" className="pf-btn pf-btn-ghost" onClick={() => history.push(`/fresh/sell/${item.id}`)}>
                    {t('edit')}
                  </button>
                  <button
                    type="button"
                    className="pf-btn pf-btn-ghost"
                    onClick={() => pauseFresh(item.id, item.status !== 'paused').then(loadMine)}
                  >
                    {item.status === 'paused' ? t('resume') : t('pause')}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <h2>{id ? t('editProduct') : t('newProduct')}</h2>
          {error && <p className="pf-error">{error}</p>}
          <div className="pf-fields">
            <label className="pf-field">{t('product')}
              <input value={form.name} onChange={(e) => set('name', e.target.value)} />
            </label>
            <label className="pf-field">{t('categories')}
              <select value={form.category} onChange={(e) => set('category', e.target.value)}>
                {FRESH_CATEGORIES.map((cat) => <option key={cat} value={cat}>{t(`cat_${cat}`)}</option>)}
              </select>
            </label>
            <label className="pf-field">{t('variety')}
              <input value={form.variety} onChange={(e) => set('variety', e.target.value)} />
            </label>
            <label className="pf-field">{t('country')}
              <input value={form.originCountry} onChange={(e) => set('originCountry', e.target.value)} />
            </label>
            <label className="pf-field">{t('location')}
              <input value={form.location} onChange={(e) => set('location', e.target.value)} />
            </label>
            <label className="pf-field">{t('quantity')}
              <input value={form.quantity} onChange={(e) => set('quantity', e.target.value)} />
            </label>
            <label className="pf-field">{t('unit')}
              <select value={form.unit} onChange={(e) => set('unit', e.target.value)}>
                <option value="kg">{t('kg')}</option>
                <option value="t">{t('ton')}</option>
              </select>
            </label>
            <label className="pf-field">{t('price')}
              <input value={form.price} onChange={(e) => set('price', e.target.value)} />
            </label>
            <label className="pf-field">{t('currency')}
              <input value={form.currency} onChange={(e) => set('currency', e.target.value)} />
            </label>
            <label className="pf-field">{t('quality')}
              <input value={form.quality} onChange={(e) => set('quality', e.target.value)} />
            </label>
            <label className="pf-field">{t('caliber')}
              <input value={form.caliber} onChange={(e) => set('caliber', e.target.value)} />
            </label>
            <label className="pf-field">{t('packaging')}
              <input value={form.packaging} onChange={(e) => set('packaging', e.target.value)} />
            </label>
            <label className="pf-field">{t('readyDate')}
              <input type="date" value={form.readyDate} onChange={(e) => set('readyDate', e.target.value)} />
            </label>
            <label className="pf-field wide">{t('storage')}
              <textarea value={form.storage} onChange={(e) => set('storage', e.target.value)} />
            </label>
            <label className="pf-field wide">{t('transport')}
              <textarea value={form.transportNote} onChange={(e) => set('transportNote', e.target.value)} />
            </label>
            <label className="pf-field wide">{t('documents')}
              <textarea value={form.documents} onChange={(e) => set('documents', e.target.value)} />
            </label>
          </div>
          <p className="pf-muted">{t('photosHint')}</p>
          <div className="pf-photos">
            {photos.map((key) => (
              <figure key={key}>
                <img src={freshPhotoUrl(key)} alt="" />
                <button type="button" onClick={() => setPhotos((prev) => prev.filter((item) => item !== key))}>×</button>
              </figure>
            ))}
          </div>
          <div className="pf-row-actions" style={{ marginTop: 12 }}>
            <button type="button" className="pf-btn pf-btn-ghost" onClick={() => void addPhoto()} disabled={photos.length >= 10}>
              {t('addPhoto')}
            </button>
            <button type="button" className="pf-btn pf-btn-green" onClick={() => void save()} disabled={saving}>
              {saving ? t('saving') : t('save')}
            </button>
          </div>
        </section>
      </div>
    </FreshShell>
  )
}
