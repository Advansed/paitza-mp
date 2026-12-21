import React from 'react'
import { useHistory } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export const FreshHomeBanner: React.FC = () => {
  const { t } = useTranslation('fresh')
  const history = useHistory()
  return (
    <button
      type="button"
      onClick={() => history.push('/fresh')}
      style={{
        width: '100%',
        marginBottom: 16,
        border: '1px solid rgba(31, 157, 74, 0.45)',
        borderRadius: 16,
        padding: '14px 16px',
        background: 'linear-gradient(90deg, #12351f, #1b4d2c)',
        color: '#fff',
        textAlign: 'left',
        cursor: 'pointer',
      }}
    >
      <strong style={{ display: 'block', fontSize: 18 }}>{t('homeTitle')}</strong>
      <span style={{ display: 'block', margin: '4px 0 8px', opacity: 0.9 }}>{t('homeLead')}</span>
      <span style={{ fontWeight: 700, color: '#8dffb0' }}>{t('homeCta')}</span>
    </button>
  )
}
