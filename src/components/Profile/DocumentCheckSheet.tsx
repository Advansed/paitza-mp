import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonModal,
  IonTitle,
  IonToolbar,
} from '@ionic/react'
import { closeOutline } from 'ionicons/icons'
import styles from './Profile.module.css'
import { checkIdentityDocument, uploadFileToDocs } from '../../utils/fileUpload'
import { loginGetters } from '../../Store/loginStore'
import { takeDocumentPhoto } from '../Files'

type DocType = 'passport' | 'driver_license'

type Check = {
  field: 'name' | 'birth_date'
  profile: string
  document: string
  status: 'match' | 'mismatch' | 'empty_profile' | 'unreadable'
}

type Fields = {
  country?: string | null
  full_name?: string | null
  birth_date?: string | null
  document_number?: string | null
  issue_date?: string | null
  expiry_date?: string | null
  extra?: Record<string, string>
}

type Result = {
  message: string
  checks: Check[]
  fields: Fields | null
}

const STATUS_KEY = {
  match: 'docMatch',
  mismatch: 'docMismatch',
  empty_profile: 'docEmpty',
  unreadable: 'docUnreadable',
} as const

export const DocumentCheckSheet: React.FC<{
  isOpen: boolean
  onClose: () => void
  onFill: (data: { name: string; birthDate: string }) => Promise<boolean>
  onUploaded?: () => void
}> = ({ isOpen, onClose, onFill, onUploaded }) => {
  const { t } = useTranslation('settings')
  const [docType, setDocType] = useState<DocType>('passport')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  const [applying, setApplying] = useState(false)
  const [previewUrl, setPreviewUrl] = useState('')

  const close = () => {
    if (busy) return
    setError('')
    setResult(null)
    onClose()
  }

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
    setResult(null)
    try {
      const uploaded = await uploadFileToDocs(dataUrl, `${userId}/identity/${docType}`)
      const body = await checkIdentityDocument(uploaded.filePath, docType)
      const document = body?.data?.document
      onUploaded?.()
      setResult({
        message: String(body?.message || ''),
        checks: Array.isArray(body?.data?.checks) ? body.data.checks : [],
        fields: document?.fields ?? null,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : t('docFailed'))
    } finally {
      setBusy(false)
    }
  }

  const fields = result?.fields
  const canFill = Boolean(fields?.full_name?.trim() || fields?.birth_date?.trim())

  const fillProfile = async () => {
    const name = fields?.full_name?.trim() || ''
    const birthDate = fields?.birth_date?.trim() || ''
    if (!name && !birthDate) return
    setApplying(true)
    try {
      const ok = await onFill({ name, birthDate })
      if (!ok) return
      setResult((prev) => {
        if (!prev) return prev
        const checks = prev.checks.map((item) => {
          if (item.field === 'name' && name) return { ...item, profile: name, status: 'match' as const }
          if (item.field === 'birth_date' && birthDate) return { ...item, profile: birthDate, status: 'match' as const }
          return item
        })
        if (birthDate && !checks.some((item) => item.field === 'birth_date')) {
          checks.push({ field: 'birth_date', profile: birthDate, document: birthDate, status: 'match' })
        }
        return { ...prev, checks }
      })
    } finally {
      setApplying(false)
    }
  }

  const readRows = [
    fields?.country ? [t('docCountry'), fields.country] : null,
    fields?.document_number ? [t('docNumber'), fields.document_number] : null,
    fields?.issue_date ? [t('docIssued'), fields.issue_date] : null,
    fields?.expiry_date ? [t('docExpiry'), fields.expiry_date] : null,
    ...Object.entries(fields?.extra || {}).map(([key, value]) => [key, value] as [string, string]),
  ].filter((row): row is [string, string] => Boolean(row))

  return (
    <IonModal isOpen={isOpen} onDidDismiss={close}>
      <IonHeader>
        <IonToolbar>
          <IonTitle>{t('docTitle')}</IonTitle>
          <IonButton fill="clear" slot="end" onClick={close} disabled={busy} aria-label={t('cancel')}>
            <IonIcon icon={closeOutline} />
          </IonButton>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <p className={styles.fieldHint}>{t('docSub')}</p>
        <div className={styles.docTypes}>
          {(['passport', 'driver_license'] as const).map((item) => (
            <button
              key={item}
              type="button"
              className={`${styles.docType} ${docType === item ? styles.docTypeActive : ''}`}
              disabled={busy}
              onClick={() => setDocType(item)}
            >
              {item === 'passport' ? t('docPassport') : t('docLicense')}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={styles.editBtn}
          disabled={busy}
          onClick={() => void onPick()}
        >
          {busy ? t('docWorking') : t('docPick')}
        </button>
        {previewUrl && <img className={styles.docPreview} src={previewUrl} alt={t('docTitle')} />}
        {error && <p className={styles.docError}>{error}</p>}
        {result && <p className={styles.fieldHint}>{t('docSaved')}</p>}
        {result?.message && <p className={styles.docError}>{result.message}</p>}
        {result && result.checks.length > 0 && (
          <div className={styles.docChecks}>
            {result.checks.map((item) => (
              <div key={item.field} className={styles.docCheck}>
                <div className={styles.docCheckHead}>
                  <span>{item.field === 'name' ? t('docName') : t('docBirth')}</span>
                  <span className={item.status === 'match' ? styles.docMatch : item.status === 'mismatch' ? styles.docMismatch : styles.docMuted}>
                    {t(STATUS_KEY[item.status])}
                  </span>
                </div>
                <p className={styles.docLines}>
                  <span>{t('docProfile')}: {item.profile || '—'}</span>
                  <span>{t('docOnDocument')}: {item.document || '—'}</span>
                </p>
              </div>
            ))}
          </div>
        )}
        {canFill && (
          <button
            type="button"
            className={styles.editBtn}
            disabled={applying || busy}
            onClick={() => void fillProfile()}
          >
            {t('docFill')}
          </button>
        )}
        {readRows.length > 0 && (
          <>
            <p className={styles.docRead}>{t('docRead')}</p>
            <div className={styles.docLines}>
              {readRows.map(([label, value]) => (
                <span key={label}>{label}: {value}</span>
              ))}
            </div>
          </>
        )}
      </IonContent>
    </IonModal>
  )
}
