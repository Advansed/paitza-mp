import React, { useEffect, useState } from 'react'
import { Link, useHistory, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { freshPhotoUrl, getFresh } from './api'
import { FreshShell, money, qtyLabel } from './FreshShell'
import { COUNTRY_FLAGS, type FreshProduct } from './types'

export const FreshProductPage: React.FC = () => {
  const { t } = useTranslation('fresh')
  const { id } = useParams<{ id: string }>()
  const history = useHistory()
  const [item, setItem] = useState<FreshProduct | null>(null)
  const [photo, setPhoto] = useState(0)
  const [error, setError] = useState('')
  const [qty, setQty] = useState('1000')

  useEffect(() => {
    getFresh(id)
      .then((data) => {
        if (!data.success || !data.item) {
          setError(data.message || t('notFound'))
          return
        }
        setItem(data.item)
      })
      .catch(() => setError(t('loadFailed')))
  }, [id, t])

  const goods = item ? item.pricePerKg * (Number(qty) || 0) : 0

  return (
    <FreshShell>
      <div className="pf-product">
        <section className="pf-panel">
          <Link to="/fresh">{t('back')}</Link>
          {error && <p className="pf-error">{error}</p>}
          {item && (
            <>
              <div className="pf-gallery">
                {item.photos[photo] ? (
                  <img src={freshPhotoUrl(item.photos[photo])} alt={item.name} />
                ) : (
                  <div className="pf-photo" />
                )}
                <div className="pf-thumbs">
                  {item.photos.map((key, index) => (
                    <button key={key} type="button" onClick={() => setPhoto(index)}>
                      <img src={freshPhotoUrl(key)} alt="" />
                    </button>
                  ))}
                </div>
              </div>
              <h1>{item.name}</h1>
              <p className="pf-muted">
                {COUNTRY_FLAGS[item.originCountry] || ''} {item.originCountry} · {item.location}
              </p>
              <p className="pf-price">{money(item.pricePerKg, item.currency)}/{t('kg')}</p>
              <p>{qtyLabel(item)}</p>
              {item.variety && <p>{t('variety')}: {item.variety}</p>}
              {item.quality && <p>{t('quality')}: {item.quality}</p>}
              {item.caliber && <p>{t('caliber')}: {item.caliber}</p>}
              {item.packaging && <p>{t('packaging')}: {item.packaging}</p>}
              {item.readyDate && <p>{t('readyDate')}: {item.readyDate}</p>}
              {item.storage && <p>{t('storage')}: {item.storage}</p>}
              {item.transportNote && <p>{t('transport')}: {item.transportNote}</p>}
              {item.documents && <p>{t('documents')}: {item.documents}</p>}
              {item.sellerName && <p>{t('seller')}: {item.sellerName}</p>}
            </>
          )}
        </section>
        <aside className="pf-panel">
          <h2>{t('calcTitle')}</h2>
          <div className="pf-field">
            <span>{t('qtyKg')}</span>
            <input value={qty} onChange={(e) => setQty(e.target.value)} />
          </div>
          <div className="pf-calc-row"><span>{t('goodsCost')}</span><strong>{item ? money(goods, item.currency) : '—'}</strong></div>
          <div className="pf-calc-row"><span>{t('haulCost')}</span><strong>{t('pending')}</strong></div>
          <div className="pf-calc-row"><span>{t('customsCost')}</span><strong>{t('pending')}</strong></div>
          <div className="pf-total">{item ? money(goods, item.currency) : '—'}</div>
          <p className="pf-note">{t('calcNote')}</p>
          <button type="button" className="pf-btn pf-btn-green" style={{ width: '100%' }} onClick={() => history.push('/fresh')}>
            {t('order')}
          </button>
        </aside>
      </div>
    </FreshShell>
  )
}
