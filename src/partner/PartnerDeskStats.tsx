import React, { useEffect, useState } from 'react'
import { useHistory } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { fetchPartnerCabinet } from './api'
import styles from './PartnerCabinetPage.module.css'

type Stats = {
  invited: number
  pending: number
  accepted: number
}

export const PartnerDeskStats: React.FC = () => {
  const { t } = useTranslation('partner')
  const history = useHistory()
  const [stats, setStats] = useState<Stats>({ invited: 0, pending: 0, accepted: 0 })

  useEffect(() => {
    fetchPartnerCabinet()
      .then((data) => {
        if (!data?.success || !data.stats) return
        setStats({
          invited: Number(data.stats.invited) || 0,
          pending: Number(data.stats.pending) || 0,
          accepted: Number(data.stats.accepted) || 0,
        })
      })
      .catch(() => undefined)
  }, [])

  return (
    <section className={styles.homeStats}>
      <div className={styles.homeStatsHead}>
        <h2>{t('homeTitle')}</h2>
        <button type="button" className={styles.linkBtn} onClick={() => history.push('/partner')}>
          {t('openDashboard')}
        </button>
      </div>
      <div className={styles.statsGrid}>
        <div className={styles.stat}>
          <span>{t('statInvited')}</span>
          <strong>{stats.invited}</strong>
        </div>
        <div className={styles.stat}>
          <span>{t('statPending')}</span>
          <strong>{stats.pending}</strong>
        </div>
        <div className={styles.stat}>
          <span>{t('statAccepted')}</span>
          <strong>{stats.accepted}</strong>
        </div>
      </div>
    </section>
  )
}
