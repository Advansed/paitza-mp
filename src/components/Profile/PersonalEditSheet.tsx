import React, { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { IonButton, IonCheckbox, IonIcon } from '@ionic/react'
import { cameraOutline, personOutline } from 'ionicons/icons'
import { FileUp } from 'lucide-react'
import styles from './Profile.module.css'
import { useResolvedImageSrc } from '../../utils/fileUpload'
import { DocumentCheckSheet } from './DocumentCheckSheet'
import { usePassportStore } from '../../Store/passportStore'
import { useLoginStore } from '../../Store/loginStore'
import { useSocket } from '../../Store/useSocket'

type PersonalForm = {
  name: string
  birthDate: string
  phone: string
  email: string
  additionalPhone: string
  phoneOnlyForRegistration: boolean
  displayAdditionalAsPrimary: boolean
}

type PersonalEditSheetProps = {
  isOpen: boolean
  image: string | null
  name: string
  birthDate: string
  phone: string
  email: string
  photoLoading?: boolean
  onImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void
  onSave: (data: PersonalForm) => Promise<void>
  onFill: (data: { name: string; birthDate: string }) => Promise<boolean>
  onClose: () => void
}

const DocThumb: React.FC<{ file: string; label: string }> = ({ file, label }) => {
  const src = useResolvedImageSrc(file)
  return (
    <figure className={styles.docThumb}>
      {src ? <img src={src} alt={label} /> : null}
      <figcaption>{label}</figcaption>
    </figure>
  )
}

export const PersonalEditSheet: React.FC<PersonalEditSheetProps> = ({
  isOpen,
  image,
  name,
  birthDate,
  phone,
  email,
  photoLoading = false,
  onImageUpload,
  onSave,
  onFill,
  onClose,
}) => {
  const { t } = useTranslation('settings')
  const imageSrc = useResolvedImageSrc(image)
  const documents = usePassportStore((s) => s.data?.documents) || []
  const token = useLoginStore((s) => s.token)
  const { emit, isConnected } = useSocket()
  const photoRef = useRef<HTMLInputElement>(null)
  const [saving, setSaving] = useState(false)
  const [documentOpen, setDocumentOpen] = useState(false)
  const [form, setForm] = useState<PersonalForm>({
    name,
    birthDate,
    phone,
    email,
    additionalPhone: '',
    phoneOnlyForRegistration: false,
    displayAdditionalAsPrimary: false,
  })

  useEffect(() => {
    if (isOpen && token && isConnected) emit('get_passport', { token })
  }, [isOpen, token, isConnected, emit])

  useEffect(() => {
    if (!isOpen) return
    setForm({
      name: name || '',
      birthDate: birthDate || '',
      phone: phone || '',
      email: email || '',
      additionalPhone: '',
      phoneOnlyForRegistration: false,
      displayAdditionalAsPrimary: false,
    })
  }, [isOpen, name, phone, email, birthDate])

  const set = <K extends keyof PersonalForm>(key: K, value: PersonalForm[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await onSave(form)
      onClose()
    } catch {
      // toast уже показан в onSave
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <form className={styles.sheetForm} onSubmit={(e) => void handleSubmit(e)}>
        <p className={styles.fieldHint}>{t('editPersonalSub')}</p>
        <div className={styles.photoSection}>
          <div className={styles.photoPlaceholder}>
            {imageSrc ? (
              <img src={imageSrc} alt={t('photoAlt')} className={styles.profileImage} />
            ) : (
              <IonIcon icon={personOutline} className={styles.photoIcon} />
            )}
          </div>
          <div className={styles.uploadSection}>
            <input
              ref={photoRef}
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp"
              onChange={onImageUpload}
              className={styles.fileInput}
              disabled={photoLoading || saving}
            />
            <button
              type="button"
              className={styles.editBtn}
              disabled={photoLoading || saving}
              onClick={() => photoRef.current?.click()}
            >
              <IonIcon icon={cameraOutline} />
              {photoLoading
                ? t('loading', { ns: 'common' })
                : image
                  ? t('replacePhoto')
                  : t('uploadPhoto')}
            </button>
            <p className={styles.uploadInfo}>{t('photoHint')}</p>
          </div>
        </div>

        <div className={styles.formFields}>
          <div className={styles.field}>
            <label className={styles.label}>{t('fullName')}</label>
            <input
              type="text"
              className={styles.input}
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              placeholder={t('fullNamePh')}
            />
            <p className={styles.fieldHint}>{t('hintFullName')}</p>
          </div>

          <div className={styles.field}>
            <label className={styles.label}>{t('docBirth')}</label>
            <input
              type="date"
              className={styles.input}
              value={form.birthDate}
              onChange={(e) => set('birthDate', e.target.value)}
            />
          </div>

          {documents.some((item) => item.file) ? (
            <div className={styles.docGallery}>
              {documents.map((item) =>
                item.file ? (
                  <DocThumb
                    key={`${item.type}-${item.file}`}
                    file={item.file}
                    label={item.type === 'driver_license' ? t('docLicense') : t('docPassport')}
                  />
                ) : null
              )}
            </div>
          ) : null}

          <button
            type="button"
            className={`${styles.editBtn} ${styles.docBtn}`}
            disabled={saving}
            onClick={() => setDocumentOpen(true)}
          >
            <FileUp size={16} strokeWidth={2.25} />
            {t('docUpload')}
          </button>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label className={styles.label}>{t('phone', { ns: 'drivers' })}</label>
              <input
                type="tel"
                className={styles.input}
                value={form.phone}
                onChange={(e) => set('phone', e.target.value)}
                placeholder="+7 …"
              />
              <p className={styles.fieldHint}>{t('hintPhone')}</p>
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Email</label>
              <input
                type="email"
                className={styles.input}
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                placeholder="name@email.com"
              />
              <p className={styles.fieldHint}>{t('hintEmail')}</p>
            </div>
          </div>

          <div className={styles.checkboxWrapper}>
            <IonCheckbox
              checked={form.phoneOnlyForRegistration}
              onIonChange={(e) => set('phoneOnlyForRegistration', e.detail.checked)}
            />
            <div>
              <label className={styles.checkboxLabel}>{t('hidePhone')}</label>
              <p className={styles.fieldHint}>{t('hintHidePhone')}</p>
            </div>
          </div>

          <div className={styles.sectionDivider}>
            <p className={styles.sectionLabel}>{t('extraContact')}</p>
            <div className={styles.field}>
              <label className={styles.label}>{t('extraPhone')}</label>
              <input
                type="tel"
                className={styles.input}
                value={form.additionalPhone}
                onChange={(e) => set('additionalPhone', e.target.value)}
                placeholder="+7 …"
              />
              <p className={styles.fieldHint}>{t('hintExtraPhone')}</p>
            </div>
            <div className={styles.checkboxWrapper}>
              <IonCheckbox
                checked={form.displayAdditionalAsPrimary}
                onIonChange={(e) => set('displayAdditionalAsPrimary', e.detail.checked)}
              />
              <div>
                <label className={styles.checkboxLabel}>{t('showAsPrimary')}</label>
                <p className={styles.fieldHint}>{t('hintShowAsPrimary')}</p>
              </div>
            </div>
          </div>
        </div>

        <IonButton type="submit" expand="block" className={styles.saveBtn} disabled={saving || photoLoading}>
          {t('savePersonal')}
        </IonButton>
      </form>

      <DocumentCheckSheet
        isOpen={documentOpen}
        onClose={() => setDocumentOpen(false)}
        onUploaded={() => {
          if (token && isConnected) emit('get_passport', { token })
        }}
        onFill={async (data) => {
          if (data.name) set('name', data.name)
          if (data.birthDate) set('birthDate', data.birthDate)
          return onFill(data)
        }}
      />
    </>
  )
}
