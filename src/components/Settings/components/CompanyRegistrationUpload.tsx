import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FileUp } from 'lucide-react'
import styles from '../../Profile/Profile.module.css'
import { checkCompanyDocument, uploadFileToDocs, useResolvedImageSrc } from '../../../utils/fileUpload'
import { loginGetters } from '../../../Store/loginStore'
import { takeDocumentPhoto } from '../../Files'
import type { CompanyData } from '../../../Store/companyStore'

type Registration = NonNullable<CompanyData['registration']>
type Fields = NonNullable<Registration['fields']>

export const CompanyRegistrationUpload: React.FC<{
  country: string
  kind: 'legal' | 'sole'
  registration: Registration | null
  onRegistration: (next: Registration) => void
  onFill: (fields: Fields) => void
}> = ({ country, kind, registration, onRegistration, onFill }) => {
  const { t } = useTranslation('settings')
  const savedSrc = useResolvedImageSrc(registration?.file || null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')

  const fields = registration?.fields
  const rows = [
    fields?.name ? [t('companyName'), fields.name] : null,
    fields?.short_name ? [t('shortName'), fields.short_name] : null,
    fields?.inn ? [t('inn'), fields.inn] : null,
    fields?.kpp ? [t('kpp'), fields.kpp] : null,
    fields?.ogrn ? [t('ogrn'), fields.ogrn] : null,
    fields?.address ? [t('legalAddress'), fields.address] : null,
    fields?.registration_date ? [t('docIssued'), fields.registration_date] : null,
  ].filter((row): row is [string, string] => Boolean(row))

  const onPick = async () => {
    const userId = loginGetters.getUserId()
    if (!userId) {
      setError(t('docFailed'))
      return
    }
    const dataUrl = await takeDocumentPhoto()
    if (!dataUrl) return
    setPreviewUrl(dataUrl)
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const uploaded = await uploadFileToDocs(dataUrl, `${userId}/company/registration`)
      const body = await checkCompanyDocument(uploaded.filePath, country, kind)
      const next = body?.data?.registration as Registration | undefined
      if (next?.file) onRegistration(next)
      setNotice(t('regDocSaved'))
      if (body?.message) setError(String(body.message))
    } catch (err) {
      setError(err instanceof Error ? err.message : t('docFailed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.field}>
      <p className={styles.label}>{t('regDoc')}</p>
      <p className={styles.fieldHint}>{t('regDocSub')}</p>
      <button
        type="button"
        className={`${styles.editBtn} ${styles.docBtn}`}
        disabled={busy}
        onClick={() => void onPick()}
      >
        <FileUp size={16} strokeWidth={2.25} />
        {busy ? t('regDocWorking') : t('regDocPick')}
      </button>
      {(previewUrl || savedSrc) && (
        <img className={styles.docPreview} src={previewUrl || savedSrc} alt={t('regDoc')} />
      )}
      {notice && <p className={styles.fieldHint}>{notice}</p>}
      {error && <p className={styles.docError}>{error}</p>}
      {rows.length > 0 && (
        <>
          <p className={styles.docRead}>{t('docRead')}</p>
          <div className={styles.docLines}>
            {rows.map(([label, value]) => (
              <span key={label}>{label}: {value}</span>
            ))}
          </div>
          <button type="button" className={styles.docApply} onClick={() => fields && onFill(fields)}>
            {t('regDocFill')}
          </button>
        </>
      )}
    </div>
  )
}
