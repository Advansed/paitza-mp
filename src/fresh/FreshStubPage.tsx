import React from 'react'
import { useTranslation } from 'react-i18next'
import { FreshShell } from './FreshShell'

export const FreshStubPage: React.FC = () => {
  const { t } = useTranslation('fresh')
  return (
    <FreshShell>
      <main className="pf-stub">
        <p className="pf-stub-kicker">PAITZA FRESH</p>
        <h1>{t('stubTitle')}</h1>
        <p>{t('stubLead')}</p>
      </main>
    </FreshShell>
  )
}
