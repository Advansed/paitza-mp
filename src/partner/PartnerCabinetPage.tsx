import React, { useEffect, useMemo, useState } from 'react'
import { Redirect } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import QRCode from 'qrcode'
import { PanelFrame } from '../layout/PanelFrame'
import { useLoginStore } from '../Store/loginStore'
import { isDispatcher } from '../Store/roles'
import { createPartnerInvite, fetchPartnerCabinet, revokePartnerInvite } from './api'
import styles from './PartnerCabinetPage.module.css'

type InviteRow = {
  id: string
  name: string
  phone: string
  url: string
  createdAt: string
}

type AcceptedRow = {
  id: string
  name: string
  phone: string
  user_type: number
  startedAt: string
  endsAt: string
}

type Stats = {
  invited: number
  pending: number
  accepted: number
  revoked: number
  acceptRate: number
  monthInvited: number
  monthAccepted: number
  customers: number
  carriers: number
}

const emptyStats: Stats = {
  invited: 0,
  pending: 0,
  accepted: 0,
  revoked: 0,
  acceptRate: 0,
  monthInvited: 0,
  monthAccepted: 0,
  customers: 0,
  carriers: 0,
}

function digits(phone: string) {
  return phone.replace(/\D/g, '')
}

export const PartnerCabinetPage: React.FC = () => {
  const { t } = useTranslation('partner')
  const userType = useLoginStore((s) => s.user_type)
  const [stats, setStats] = useState<Stats>(emptyStats)
  const [invited, setInvited] = useState<InviteRow[]>([])
  const [accepted, setAccepted] = useState<AcceptedRow[]>([])
  const [fio, setFio] = useState('')
  const [phone, setPhone] = useState('')
  const [created, setCreated] = useState<InviteRow | null>(null)
  const [qr, setQr] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const fioReady = fio.trim().split(/\s+/).filter(Boolean).length >= 2
  const canCreate = Boolean(fioReady && digits(phone).length >= 10)

  const loadCabinet = () => {
    setLoading(true)
    fetchPartnerCabinet()
      .then((data) => {
        if (!data?.success) {
          setError(data?.message || t('loadFailed'))
          return
        }
        setError('')
        setStats({ ...emptyStats, ...(data.stats || {}) })
        setInvited(data.invited || [])
        setAccepted(data.accepted || data.referrals || [])
      })
      .catch(() => setError(t('loadFailed')))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    if (isDispatcher(userType)) loadCabinet()
  }, [userType])

  useEffect(() => {
    if (!created?.url) {
      setQr('')
      return
    }
    QRCode.toDataURL(created.url, { width: 240, margin: 2 })
      .then(setQr)
      .catch(() => setQr(''))
  }, [created])

  const roleLabel = useMemo(() => ({
    1: t('roleCustomer'),
    2: t('roleCarrier'),
    3: t('roleDispatcher'),
  }), [t])

  if (!isDispatcher(userType)) return <Redirect to="/" />

  const create = async () => {
    if (!canCreate) return
    setLoading(true)
    setError('')
    try {
      const data = await createPartnerInvite({
        name: fio.trim(),
        phone: phone.trim(),
      })
      if (!data?.success || !data.invite) {
        setError(data?.message || t('createFailed'))
        return
      }
      setCreated(data.invite)
      setFio('')
      setPhone('')
      loadCabinet()
    } catch {
      setError(t('createFailed'))
    } finally {
      setLoading(false)
    }
  }

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      setError(t('copyFailed'))
    }
  }

  const share = async (url: string, name: string) => {
    try {
      if (navigator.share) {
        await navigator.share({ title: name, url, text: url })
        return
      }
      await copy(url)
    } catch {
      /* пользователь закрыл окно шаринга */
    }
  }

  const revoke = async (id: string) => {
    setLoading(true)
    setError('')
    try {
      const data = await revokePartnerInvite(id)
      if (!data?.success) {
        setError(data?.message || t('revokeFailed'))
        return
      }
      if (created?.id === id) setCreated(null)
      loadCabinet()
    } catch {
      setError(t('revokeFailed'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <PanelFrame title={t('cabinetTitle')} subtitle={t('cabinetLead')}>
      <section className={styles.card}>
        <h2>{t('statsTitle')}</h2>
        <div className={styles.statsGrid}>
          <div className={styles.stat}><span>{t('statInvited')}</span><strong>{stats.invited}</strong></div>
          <div className={styles.stat}><span>{t('statPending')}</span><strong>{stats.pending}</strong></div>
          <div className={styles.stat}><span>{t('statAccepted')}</span><strong>{stats.accepted}</strong></div>
          <div className={styles.stat}><span>{t('statRevoked')}</span><strong>{stats.revoked}</strong></div>
          <div className={styles.stat}><span>{t('statRate')}</span><strong>{stats.acceptRate}%</strong></div>
          <div className={styles.stat}><span>{t('statMonthInvited')}</span><strong>{stats.monthInvited}</strong></div>
          <div className={styles.stat}><span>{t('statMonthAccepted')}</span><strong>{stats.monthAccepted}</strong></div>
          <div className={styles.stat}><span>{t('statCustomers')}</span><strong>{stats.customers}</strong></div>
          <div className={styles.stat}><span>{t('statCarriers')}</span><strong>{stats.carriers}</strong></div>
        </div>
      </section>

      <section className={styles.card}>
        <h2>{t('formTitle')}</h2>
        <p className={styles.muted}>{t('formLead')}</p>
        <div className={styles.formGrid}>
          <input className={styles.input} value={fio} onChange={(e) => setFio(e.target.value)} placeholder={t('fio')} />
          <input className={styles.input} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t('phone')} />
        </div>
        <button type="button" className={styles.btn} onClick={() => void create()} disabled={!canCreate || loading}>
          {t('createLink')}
        </button>
        {!canCreate && <p className={styles.muted}>{t('needFioPhone')}</p>}
        {created && (
          <div className={styles.created}>
            <strong>{created.name}</strong>
            <span>{created.phone}</span>
            <input className={styles.input} readOnly value={created.url} />
            {qr && <img className={styles.qr} src={qr} alt={t('qr')} />}
            <div className={styles.actions}>
              <button type="button" className={styles.btn} onClick={() => void copy(created.url)}>{t('copy')}</button>
              <button type="button" className={styles.ghost} onClick={() => void share(created.url, created.name)}>{t('share')}</button>
            </div>
          </div>
        )}
      </section>

      {error && <p className={styles.error}>{error}</p>}
      {loading && <p className={styles.muted}>{t('loading')}</p>}

      <section className={styles.card}>
        <h2>{t('invitedTitle')}</h2>
        {invited.length === 0 && <p className={styles.muted}>{t('emptyInvited')}</p>}
        <ul className={styles.list}>
          {invited.map((row) => (
            <li key={row.id}>
              <strong>{row.name}</strong>
              <span>{row.phone}</span>
              <span>{t('createdAt', { date: row.createdAt })}</span>
              <input className={styles.input} readOnly value={row.url} />
              <div className={styles.actions}>
                <button type="button" className={styles.btn} onClick={() => void copy(row.url)}>{t('copy')}</button>
                <button type="button" className={styles.ghost} onClick={() => void share(row.url, row.name)}>{t('share')}</button>
                <button type="button" className={styles.ghost} onClick={() => void revoke(row.id)}>{t('revoke')}</button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.card}>
        <h2>{t('acceptedTitle')}</h2>
        {accepted.length === 0 && <p className={styles.muted}>{t('emptyAccepted')}</p>}
        <ul className={styles.list}>
          {accepted.map((row) => (
            <li key={row.id}>
              <strong>{row.name || row.phone || t('untitled')}</strong>
              <span>{row.phone}</span>
              <span>{roleLabel[row.user_type as 1 | 2 | 3] || t('roleUnknown')}</span>
              <span>{t('bound', { from: row.startedAt, to: row.endsAt })}</span>
            </li>
          ))}
        </ul>
      </section>
    </PanelFrame>
  )
}
