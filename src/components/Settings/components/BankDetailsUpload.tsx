import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FileUp } from 'lucide-react'
import styles from '../../Profile/Profile.module.css'
import { checkBankDocument, uploadFileToDocs, useResolvedImageSrc } from '../../../utils/fileUpload'
import { loginGetters } from '../../../Store/loginStore'
import { takeDocumentPhoto } from '../../Files'
import type { CompanyData } from '../../../Store/companyStore'

type BankDocument = NonNullable<CompanyData['bank_document']>
type Fields = NonNullable<BankDocument['fields']>

export const BankDetailsUpload: React.FC<{
  country: string
  bankDocument: BankDocument | null
  onBankDocument: (next: BankDocument) => void
  onFill: (fields: Fields) => void
}> = ({ country, bankDocument, onBankDocument, onFill }) => {
  const { t } = useTranslation('settings')
  const savedSrc = useResolvedImageSrc(bankDocument?.file || null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')

  const fields = bankDocument?.fields
  const rows = [
    fields?.bank_name ? [t('bank'), fields.bank_name] : null,
    fields?.bik ? ['BIK', fields.bik] : null,
    fields?.account ? [t('account'), fields.account] : null,
    fields?.corr_account ? [t('corrAccount'), fields.corr_account] : null,
    fields?.beneficiary ? [t('beneficiary'), fields.beneficiary] : null,
    fields?.iban ? ['IBAN', fields.iban] : null,
    fields?.swift ? ['SWIFT', fields.swift] : null,
    fields?.bank_country ? [t('bankCountry'), fields.bank_country] : null,
    fields?.bank_address ? [t('bankAddress'), fields.bank_address] : null,
    fields?.local_bank_code ? [t('localBankCode'), fields.local_bank_code] : null,
    fields?.intermediary_name ? [t('intermediaryName'), fields.intermediary_name] : null,
    fields?.intermediary_swift ? [t('intermediarySwift'), fields.intermediary_swift] : null,
    fields?.intermediary_account ? [t('intermediaryAccount'), fields.intermediary_account] : null,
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
      const uploaded = await uploadFileToDocs(dataUrl, `${userId}/company/bank`)
      const body = await checkBankDocument(uploaded.filePath, country)
      const next = body?.data?.bank_document as BankDocument | undefined
      if (next?.file) onBankDocument(next)
      setNotice(t('bankDocSaved'))
      if (body?.message) setError(String(body.message))
    } catch (err) {
      setError(err instanceof Error ? err.message : t('docFailed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.field}>
      <p className={styles.fieldHint}>{t('bankDocSub')}</p>
      <button
        type="button"
        className={`${styles.editBtn} ${styles.docBtn}`}
        disabled={busy}
        onClick={() => void onPick()}
      >
        <FileUp size={16} strokeWidth={2.25} />
        {busy ? t('bankDocWorking') : t('bankDoc')}
      </button>
      {(previewUrl || savedSrc) && (
        <img className={styles.docPreview} src={previewUrl || savedSrc} alt={t('bankDoc')} />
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
            {t('bankDocFill')}
          </button>
        </>
      )}
    </div>
  )
}
