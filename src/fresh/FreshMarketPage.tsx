import React, { useEffect, useMemo, useState } from 'react'
import { Link, useHistory } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { listFresh, freshPhotoUrl } from './api'
import { FreshShell, money, qtyLabel } from './FreshShell'
import { COUNTRY_FLAGS, FRESH_CATEGORIES, type FreshProduct } from './types'

const FAV_KEY = 'paitza.fresh.favs'

function readFavs(): string[] {
  try {
    return JSON.parse(localStorage.getItem(FAV_KEY) || '[]')
  } catch {
    return []
  }
}

export const FreshMarketPage: React.FC = () => {
  const { t } = useTranslation('fresh')
  const history = useHistory()
  const [q, setQ] = useState('')
  const [country, setCountry] = useState('')
  const [category, setCategory] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [minQty, setMinQty] = useState('')
  const [page, setPage] = useState(1)
  const [items, setItems] = useState<FreshProduct[]>([])
  const [pages, setPages] = useState(1)
  const [countries, setCountries] = useState<{ name: string; count: number }[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [favs, setFavs] = useState<string[]>(readFavs)
  const [calcId, setCalcId] = useState('')
  const [calcQty, setCalcQty] = useState('1000')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    listFresh({ q, country, category, minPrice, maxPrice, minQty, page: String(page) })
      .then((data) => {
        if (cancelled) return
        if (!data.success) {
          setError(data.message || t('loadFailed'))
          setItems([])
          return
        }
        setError('')
        setItems(data.items || [])
        setPages(data.pages || 1)
        setCountries(data.countries || [])
        if (!calcId && data.items?.[0]) setCalcId(data.items[0].id)
      })
      .catch(() => {
        if (!cancelled) setError(t('loadFailed'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [q, country, category, minPrice, maxPrice, minQty, page, t])

  const selected = useMemo(
    () => items.find((item) => item.id === calcId) || items[0],
    [items, calcId],
  )
  const qty = Number(calcQty) || 0
  const goods = selected ? selected.pricePerKg * qty : 0

  const toggleFav = (id: string) => {
    const next = favs.includes(id) ? favs.filter((item) => item !== id) : [...favs, id]
    setFavs(next)
    localStorage.setItem(FAV_KEY, JSON.stringify(next))
  }

  return (
    <FreshShell>
      <section className="pf-hero">
        <div className="pf-hero-card">
          <div className="pf-badge">PAITZA FRESH</div>
          <h1>
            {t('heroTitle')} <em>{t('heroAccent')}</em>
          </h1>
          <p>{t('heroLead')}</p>
          <div className="pf-hero-actions">
            <a className="pf-btn pf-btn-green" href="#offers">{t('buy')}</a>
            <Link className="pf-btn pf-btn-white" to="/fresh/sell">{t('sell')}</Link>
          </div>
        </div>
      </section>

      <section className="pf-features">
        {(['featMarket', 'featCalc', 'featTruck', 'featPay', 'featTrack'] as const).map((key) => (
          <div key={key} className="pf-feature">
            <strong>{t(key)}</strong>
            <span>{t(`${key}Sub`)}</span>
          </div>
        ))}
      </section>

      <section className="pf-market" id="offers">
        <aside className="pf-panel">
          <h2>{t('categories')}</h2>
          <button type="button" className={`pf-cat ${!category ? 'active' : ''}`} onClick={() => { setCategory(''); setPage(1) }}>
            {t('allGoods')}
          </button>
          {FRESH_CATEGORIES.map((id) => (
            <button
              key={id}
              type="button"
              className={`pf-cat ${category === id ? 'active' : ''}`}
              onClick={() => { setCategory(id); setPage(1) }}
            >
              {t(`cat_${id}`)}
            </button>
          ))}
          <h2 style={{ marginTop: 18 }}>{t('origin')}</h2>
          {countries.map((row) => (
            <button
              key={row.name}
              type="button"
              className={`pf-cat ${country === row.name ? 'active' : ''}`}
              onClick={() => { setCountry(country === row.name ? '' : row.name); setPage(1) }}
            >
              <span className="pf-origin">
                <span>{COUNTRY_FLAGS[row.name] || ''} {row.name}</span>
                <span>{row.count}</span>
              </span>
            </button>
          ))}
        </aside>

        <div className="pf-panel">
          <h2>{t('offers')}</h2>
          <div className="pf-toolbar">
            <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder={t('search')} />
            <select value={country} onChange={(e) => { setCountry(e.target.value); setPage(1) }}>
              <option value="">{t('country')}</option>
              {countries.map((row) => <option key={row.name} value={row.name}>{row.name}</option>)}
            </select>
            <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1) }}>
              <option value="">{t('product')}</option>
              {FRESH_CATEGORIES.map((id) => <option key={id} value={id}>{t(`cat_${id}`)}</option>)}
            </select>
            <input value={minQty} onChange={(e) => { setMinQty(e.target.value); setPage(1) }} placeholder={t('volume')} />
            <input value={minPrice} onChange={(e) => { setMinPrice(e.target.value); setPage(1) }} placeholder={t('priceFrom')} />
            <input value={maxPrice} onChange={(e) => { setMaxPrice(e.target.value); setPage(1) }} placeholder={t('priceTo')} />
          </div>
          {error && <p className="pf-error">{error}</p>}
          {loading && <p className="pf-empty">{t('loading')}</p>}
          {!loading && items.length === 0 && !error && <p className="pf-empty">{t('empty')}</p>}
          <div className="pf-grid">
            {items.map((item) => (
              <article key={item.id} className="pf-card">
                <div
                  className="pf-photo"
                  style={item.photos[0] ? { backgroundImage: `url(${freshPhotoUrl(item.photos[0])})` } : undefined}
                >
                  <span className="pf-flag">{COUNTRY_FLAGS[item.originCountry] || ''} {item.originCountry}</span>
                  <button type="button" className="pf-heart" onClick={() => toggleFav(item.id)} aria-label={t('favorite')}>
                    {favs.includes(item.id) ? '♥' : '♡'}
                  </button>
                </div>
                <div className="pf-card-body">
                  <h3>{item.name}</h3>
                  <div className="pf-muted">{item.location}</div>
                  <div className="pf-card-foot">
                    <span>{qtyLabel(item)}</span>
                    <span className="pf-price">{money(item.pricePerKg, item.currency)}/{t('kg')}</span>
                  </div>
                  <div className="pf-muted">{t('deliveryPending')}</div>
                  <button
                    type="button"
                    className="pf-btn pf-btn-green"
                    style={{ width: '100%', marginTop: 10 }}
                    onClick={() => history.push(`/fresh/${item.id}`)}
                  >
                    {t('order')}
                  </button>
                </div>
              </article>
            ))}
          </div>
          {pages > 1 && (
            <div className="pf-pager">
              {Array.from({ length: pages }).map((_, index) => (
                <button
                  key={index}
                  type="button"
                  className={page === index + 1 ? 'active' : ''}
                  onClick={() => setPage(index + 1)}
                >
                  {index + 1}
                </button>
              ))}
            </div>
          )}
        </div>

        <aside className="pf-panel">
          <h2>{t('calcTitle')}</h2>
          <p className="pf-muted">{t('calcLead')}</p>
          <div className="pf-field">
            <span>{t('from')}</span>
            <input value={from} onChange={(e) => setFrom(e.target.value)} placeholder={selected?.location || t('from')} />
          </div>
          <div className="pf-field" style={{ marginTop: 8 }}>
            <span>{t('to')}</span>
            <input value={to} onChange={(e) => setTo(e.target.value)} placeholder={t('to')} />
          </div>
          <div className="pf-field" style={{ marginTop: 8 }}>
            <span>{t('product')}</span>
            <select value={selected?.id || ''} onChange={(e) => setCalcId(e.target.value)}>
              {items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </div>
          <div className="pf-field" style={{ marginTop: 8 }}>
            <span>{t('qtyKg')}</span>
            <input value={calcQty} onChange={(e) => setCalcQty(e.target.value)} />
          </div>
          <div className="pf-calc-row"><span>{t('goodsCost')}</span><strong>{selected ? money(goods, selected.currency) : '—'}</strong></div>
          <div className="pf-calc-row"><span>{t('haulCost')}</span><strong>{t('pending')}</strong></div>
          <div className="pf-calc-row"><span>{t('customsCost')}</span><strong>{t('pending')}</strong></div>
          <div className="pf-total">{selected ? money(goods, selected.currency) : '—'}</div>
          <div className="pf-muted">{t('landedPending')}</div>
          <button
            type="button"
            className="pf-btn pf-btn-green"
            style={{ width: '100%', marginTop: 12 }}
            onClick={() => selected && history.push(`/fresh/${selected.id}`)}
          >
            {t('confirmOrder')}
          </button>
          <p className="pf-note">{t('calcNote')}</p>
        </aside>
      </section>
    </FreshShell>
  )
}
