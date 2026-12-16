import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import {
  IonButton,
  IonCheckbox,
  IonContent,
  IonHeader,
  IonIcon,
  IonModal,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { businessOutline, cardOutline, closeOutline, personOutline } from 'ionicons/icons';
import { Pencil, ShieldCheck } from 'lucide-react';
import styles from './Profile.module.css';
import { useProfile } from './useProfile';
import { PersonalEditSheet } from './PersonalEditSheet';
import { PersonalDataAgreementModal } from '../Settings/components/PersonalDataAgreementModal';
import { CustomerInfo } from '../Settings/components/CustomerInfo';
import { EscrowAgreement } from '../ProfileOld/components/Agreements/Escrow';
import { useAgreements } from '../ProfileOld/components/Agreements/useAgreements';
import { useLoginStore } from '../../Store/loginStore';
import { useToast } from '../Toast';
import { uploadProfilePhoto, useResolvedImageSrc } from '../../utils/fileUpload';
import { companyTypeLabel, type CompanyData } from '../../Store/companyStore';
import { findCompanyCountry } from '../../Store/companyCountries';

function dash(value: string | null | undefined, empty: string): string {
  const text = String(value || '').trim();
  return text || empty;
}

function maskAccount(value: string | null | undefined): string {
  const raw = String(value || '').replace(/\s+/g, '');
  if (!raw) return '';
  if (raw.length <= 8) return raw;
  return `${raw.slice(0, 4)}…${raw.slice(-4)}`;
}

function isOrganizationFilled(data: Partial<CompanyData> | null | undefined): boolean {
  if (!data) return false;
  return Boolean(
    data.tax_number ||
      data.name ||
      data.basis ||
      data.description ||
      data.local_bank_code ||
      data.bank_name ||
      data.bank_account ||
      data.iban ||
      data.swift_bic ||
      data.intermediary_bank_account ||
      data.address ||
      data.postal_address
  );
}

function isOrgDetailsFilled(data: Partial<CompanyData> | null | undefined): boolean {
  if (!data) return false;
  return Boolean(data.tax_number && data.name);
}

function isBankFilled(data: Partial<CompanyData> | null | undefined): boolean {
  if (!data) return false;
  return Boolean(data.bank_account || data.iban || data.local_bank_code || data.swift_bic);
}

const EditorModal: React.FC<{
  isOpen: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ isOpen, title, onClose, children }) => {
  const { t } = useTranslation('settings');
  return (
    <IonModal isOpen={isOpen} onDidDismiss={onClose}>
      <IonHeader>
        <IonToolbar>
          <IonTitle>{title}</IonTitle>
          <IonButton fill="clear" slot="end" onClick={onClose} aria-label={t('cancel')}>
            <IonIcon icon={closeOutline} />
          </IonButton>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">{children}</IonContent>
    </IonModal>
  );
};

/** Профиль — обзор данных. Редактирование открывается на весь экран. */
export const Profile: React.FC = () => {
  const { t, i18n } = useTranslation('settings');
  const history = useHistory();
  const { image, name, phone, email, birthDate, setUser, companyData, updateCompany } = useProfile();
  const { agreements, toggleAgreement, saveAgreement, isLoading } = useAgreements();
  const personalDataConsent = useLoginStore((s) => s.agreements.personalData);
  const toast = useToast();
  const imageSrc = useResolvedImageSrc(image);

  const [photoLoading, setPhotoLoading] = useState(false);
  const [consentBusy, setConsentBusy] = useState(false);
  const [pdModalOpen, setPdModalOpen] = useState(false);
  const [escrowOpen, setEscrowOpen] = useState(false);
  const [personalOpen, setPersonalOpen] = useState(false);
  const [orgOpen, setOrgOpen] = useState(false);
  const [bankOpen, setBankOpen] = useState(false);

  const empty = t('notSet');
  const organizationFilled = useMemo(() => isOrganizationFilled(companyData), [companyData]);
  const orgDetailsFilled = useMemo(() => isOrgDetailsFilled(companyData), [companyData]);
  const bankFilled = useMemo(() => isBankFilled(companyData), [companyData]);
  const personalFilled = Boolean(name?.trim() || phone?.trim() || email?.trim());

  useEffect(() => {
    if (organizationFilled && !agreements.escrow && !isLoading) {
      saveAgreement('escrow', true);
    }
  }, [agreements.escrow, isLoading, organizationFilled, saveAgreement]);

  const country = findCompanyCountry(companyData?.country_code);
  const canEditPersonal = Boolean(agreements.personalData) && !isLoading && !consentBusy;

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!personalDataConsent && !agreements.personalData) {
      e.target.value = '';
      toast.info(t('needConsent'));
      return;
    }

    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.match(/^image\/(png|jpg|jpeg|webp)$/)) {
      toast.error(t('photoType'));
      return;
    }

    if (file.size > 12 * 1024 * 1024) {
      toast.error(t('photoSize'));
      return;
    }

    setPhotoLoading(true);
    try {
      const { filePath } = await uploadProfilePhoto(file);
      if (!filePath) throw new Error('Сервер не вернул filePath');
      await setUser({ image: filePath });
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : t('photoFailed'));
    } finally {
      setPhotoLoading(false);
    }
  };

  const handlePersonalSave = async (data: {
    name: string;
    birthDate: string;
    phone: string;
    email: string;
    additionalPhone: string;
    phoneOnlyForRegistration: boolean;
    displayAdditionalAsPrimary: boolean;
  }) => {
    if (!agreements.personalData) {
      toast.info(t('needConsent'));
      throw new Error(t('needConsent'));
    }
    const ok = await setUser({
      name: data.name,
      phone: data.phone,
      email: data.email,
      ...(data.birthDate ? { birth_date: data.birthDate } : {}),
    });
    if (!ok) throw new Error(t('photoFailed'));
  };

  const handleCompanySave = async (data: Partial<CompanyData>) => {
    const nextCompany = { ...(companyData || {}), ...data };
    if (isOrganizationFilled(nextCompany) || agreements.escrow) {
      saveAgreement('escrow', true);
    }
    const ok = await updateCompany(data);
    if (!ok) throw new Error(t('photoFailed'));
  };

  const handlePersonalDataCheckbox = async (checked: boolean) => {
    if (checked === agreements.personalData || isLoading || consentBusy) return;

    if (!checked && agreements.personalData) {
      setConsentBusy(true);
      try {
        const ok = await setUser({ name: '', phone: '', email: '', image: '' });
        if (!ok) {
          toast.error(t('deleteFailed'));
          return;
        }
        toggleAgreement('personalData');
      } finally {
        setConsentBusy(false);
      }
      return;
    }

    toggleAgreement('personalData');
  };

  const openPersonal = () => {
    if (!canEditPersonal) {
      toast.info(t('pdEditLocked'));
      return;
    }
    setPersonalOpen(true);
  };

  return (
    <div className={styles.profileContainer}>
      <div className={styles.overview}>
        <section className={styles.card}>
          <div className={styles.cardHead}>
            <div className={styles.cardIcon} aria-hidden>
              <IonIcon icon={personOutline} />
            </div>
            <div className={styles.cardHeadText}>
              <h3 className={styles.cardTitle}>{t('personalTitle')}</h3>
              <p className={styles.cardSub}>{t('personalSub')}</p>
            </div>
            <span className={personalFilled ? styles.badgeOk : styles.badgeEmpty}>
              {personalFilled ? t('filled') : t('empty')}
            </span>
          </div>

          <p className={styles.callout}>{t('personalHint')}</p>

          <div className={styles.summaryHero}>
            <div className={styles.summaryAvatar}>
              {imageSrc ? (
                <img src={imageSrc} alt={t('photoAlt')} />
              ) : (
                <IonIcon icon={personOutline} />
              )}
            </div>
            <div className={styles.summaryRows}>
              <div className={styles.summaryRow}>
                <span>{t('fullName')}</span>
                <strong>{dash(name, empty)}</strong>
              </div>
              <div className={styles.summaryRow}>
                <span>{t('docBirth')}</span>
                <strong>{dash(birthDate, empty)}</strong>
              </div>
              <div className={styles.summaryRow}>
                <span>{t('phone', { ns: 'drivers' })}</span>
                <strong>{dash(phone, empty)}</strong>
              </div>
              <div className={styles.summaryRow}>
                <span>Email</span>
                <strong>{dash(email, empty)}</strong>
              </div>
            </div>
          </div>

          {!personalFilled ? <p className={styles.pressEdit}>{t('pressEdit')}</p> : null}

          <button type="button" className={styles.editBtn} onClick={openPersonal}>
            <Pencil size={16} strokeWidth={2.25} />
            {t('edit')}
          </button>

          <div className={styles.consentBlock}>
            <div className={styles.checkboxWrapper}>
              <IonCheckbox
                checked={agreements.personalData}
                disabled={isLoading || consentBusy}
                onIonChange={(e) => void handlePersonalDataCheckbox(e.detail.checked)}
              />
              <div className={styles.consentCheckboxText}>
                <span className={styles.checkboxLabel}>{t('pdConsent')}</span>
                <button
                  type="button"
                  className={styles.consentTextLink}
                  onClick={() => setPdModalOpen(true)}
                >
                  {t('consentText')}
                </button>
                <p className={styles.hintText}>{t('pdConsentHint')}</p>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.cardHead}>
            <div className={styles.cardIcon} aria-hidden>
              <IonIcon icon={businessOutline} />
            </div>
            <div className={styles.cardHeadText}>
              <h3 className={styles.cardTitle}>{t('orgCard')}</h3>
              <p className={styles.cardSub}>{t('orgOverviewSub')}</p>
            </div>
            <span className={orgDetailsFilled ? styles.badgeOk : styles.badgeEmpty}>
              {orgDetailsFilled ? t('filled') : t('empty')}
            </span>
          </div>

          <p className={styles.callout}>{t('orgCardHint')}</p>

          <div className={styles.summaryRows}>
            <div className={styles.summaryRow}>
              <span>{t('companyName')}</span>
              <strong>{dash(companyData?.short_name || companyData?.name, empty)}</strong>
            </div>
            <div className={styles.summaryRow}>
              <span>{t('country')}</span>
              <strong>{dash(country.name, empty)}</strong>
            </div>
            <div className={styles.summaryRow}>
              <span>{t('companyType')}</span>
              <strong>
                {companyData?.company_type != null
                  ? companyTypeLabel(Number(companyData.company_type), i18n.language)
                  : empty}
              </strong>
            </div>
            <div className={styles.summaryRow}>
              <span>{country.taxLabel}</span>
              <strong>{dash(companyData?.tax_number, empty)}</strong>
            </div>
            <div className={styles.summaryRow}>
              <span>{t('legalAddress')}</span>
              <strong>{dash(companyData?.address, empty)}</strong>
            </div>
          </div>

          {companyData?.is_verified ? (
            <div className={`${styles.verifiedStatus} ${styles.verifiedStatusOk}`}>
              <ShieldCheck size={16} strokeWidth={2} aria-hidden />
              <span>{t('orgVerified')}</span>
            </div>
          ) : (
            <div className={styles.verifiedStatus}>
              <span>{t('orgVerifyHint')}</span>
              <button
                type="button"
                className={styles.consentTextLink}
                onClick={() => history.push('/finance')}
              >
                {t('topUp', { ns: 'finance' })}
              </button>
            </div>
          )}

          {!orgDetailsFilled ? <p className={styles.pressEdit}>{t('pressEdit')}</p> : null}

          <button type="button" className={styles.editBtn} onClick={() => setOrgOpen(true)}>
            <Pencil size={16} strokeWidth={2.25} />
            {t('edit')}
          </button>
        </section>

        <section className={styles.card}>
          <div className={styles.cardHead}>
            <div className={styles.cardIcon} aria-hidden>
              <IonIcon icon={cardOutline} />
            </div>
            <div className={styles.cardHeadText}>
              <h3 className={styles.cardTitle}>{t('bankCard')}</h3>
              <p className={styles.cardSub}>{t('bankCardSub')}</p>
            </div>
            <span className={bankFilled ? styles.badgeOk : styles.badgeEmpty}>
              {bankFilled ? t('filled') : t('empty')}
            </span>
          </div>

          <p className={styles.callout}>{t('bankCardHint')}</p>

          <div className={styles.summaryRows}>
            <div className={styles.summaryRow}>
              <span>{t('bank')}</span>
              <strong>{dash(companyData?.bank_name, empty)}</strong>
            </div>
            {(companyData?.country_code || 'RU').toUpperCase() === 'RU' ? (
              <>
                <div className={styles.summaryRow}>
                  <span>BIK</span>
                  <strong>{dash(companyData?.local_bank_code, empty)}</strong>
                </div>
                <div className={styles.summaryRow}>
                  <span>{t('account')}</span>
                  <strong>{dash(maskAccount(companyData?.bank_account) || companyData?.bank_account, empty)}</strong>
                </div>
              </>
            ) : (
              <>
                <div className={styles.summaryRow}>
                  <span>IBAN</span>
                  <strong>{dash(maskAccount(companyData?.iban) || companyData?.iban, empty)}</strong>
                </div>
                <div className={styles.summaryRow}>
                  <span>SWIFT</span>
                  <strong>{dash(companyData?.swift_bic, empty)}</strong>
                </div>
              </>
            )}
          </div>

          {!bankFilled ? <p className={styles.pressEdit}>{t('pressEdit')}</p> : null}

          <button type="button" className={styles.editBtn} onClick={() => setBankOpen(true)}>
            <Pencil size={16} strokeWidth={2.25} />
            {t('edit')}
          </button>

          <div className={styles.consentBlock}>
            <div className={styles.checkboxWrapper}>
              <IonCheckbox
                checked={Boolean(agreements.escrow)}
                disabled={isLoading || organizationFilled}
                onIonChange={(event) => {
                  if (organizationFilled) return;
                  saveAgreement('escrow', Boolean(event.detail.checked));
                }}
              />
              <div className={styles.consentCheckboxText}>
                <span className={styles.checkboxLabel}>{t('escrowConsent')}</span>
                <button
                  type="button"
                  className={styles.consentTextLink}
                  onClick={() => setEscrowOpen(true)}
                >
                  {t('openContract')}
                </button>
                <p className={styles.hintText}>
                  {organizationFilled ? t('escrowAuto') : t('escrowConsentHint')}
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      <PersonalDataAgreementModal isOpen={pdModalOpen} onClose={() => setPdModalOpen(false)} />
      <EscrowAgreement isOpen={escrowOpen} onClose={() => setEscrowOpen(false)} />

      <EditorModal isOpen={personalOpen} title={t('editPersonalTitle')} onClose={() => setPersonalOpen(false)}>
        <PersonalEditSheet
          isOpen={personalOpen}
          image={image}
          name={name}
          birthDate={birthDate}
          phone={phone}
          email={email}
          photoLoading={photoLoading}
          onClose={() => setPersonalOpen(false)}
          onImageUpload={handleImageUpload}
          onSave={handlePersonalSave}
          onFill={async ({ name: nextName, birthDate: nextBirth }) => setUser({
            ...(nextName ? { name: nextName } : {}),
            ...(nextBirth ? { birth_date: nextBirth } : {}),
          })}
        />
      </EditorModal>

      <EditorModal isOpen={orgOpen} title={t('editOrgTitle')} onClose={() => setOrgOpen(false)}>
        <CustomerInfo
          embedded
          section="organization"
          companyData={companyData}
          onSave={handleCompanySave}
          onSaved={() => setOrgOpen(false)}
        />
      </EditorModal>

      <EditorModal isOpen={bankOpen} title={t('editBankTitle')} onClose={() => setBankOpen(false)}>
        <CustomerInfo
          embedded
          section="bank"
          companyData={companyData}
          onSave={handleCompanySave}
          onSaved={() => setBankOpen(false)}
        />
      </EditorModal>
    </div>
  );
};
