import React from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LanguageSwitcher } from '../i18n/LanguageSwitcher'
import { useLoginStore } from '../Store/loginStore'
import './fresh.css'

export const FreshShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useTranslation('fresh')
  const auth = useLoginStore((s) => s.auth)
  const name = useLoginStore((s) => s.name)
  const userType = useLoginStore((s) => s.user_type)

  return (
    <div className="pf-page">
      <header className="pf-header">
        <div className="pf-header-inner">
          <Link to="/" className="pf-brand">
            PAITZA<span>.COM</span>
          </Link>
          <nav className="pf-nav" aria-label={t('navLabel')}>
            <Link to="/">{t('navHaul')}</Link>
            <Link to="/fresh" className="pf-nav-fresh">{t('navFresh')}</Link>
            <Link to="/fresh">{t('navCustoms')}</Link>
            {userType === 3 ? <Link to="/partner">{t('navPartners')}</Link> : null}
            <Link to="/feed">{t('navServices')}</Link>
            <Link to="/privacy">{t('navInfo')}</Link>
          </nav>
          <div className="pf-header-side">
            <LanguageSwitcher variant="inline" />
            {auth ? (
              <>
                <Link to="/chats">{t('notifications')}</Link>
                <span className="pf-user">{name || t('account')}</span>
              </>
            ) : (
              <Link to="/login">{t('login')}</Link>
            )}
          </div>
        </div>
      </header>
      {children}
    </div>
  )
}

export function qtyLabel(product: { quantityKg: number; unit: string }) {
  if (product.unit === 't') return `${(product.quantityKg / 1000).toLocaleString('ru-RU')} т`
  return `${product.quantityKg.toLocaleString('ru-RU')} кг`
}

export function money(value: number, currency: string) {
  return `${value.toLocaleString('ru-RU', { maximumFractionDigits: 2 })} ${currency}`
}
