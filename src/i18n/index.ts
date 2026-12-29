import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

export const LOCALE_STORAGE_KEY = 'gvrs.lang'
export const APP_LOCALES = ['ru', 'en', 'zh', 'kk', 'ky'] as const
export type AppLocale = (typeof APP_LOCALES)[number]

export const LOCALE_SHORT: Record<AppLocale, string> = {
  ru: 'RU',
  en: 'EN',
  zh: '中文',
  kk: 'ҚАЗ',
  ky: 'КЫР',
}

const NAMESPACES = [
  'common',
  'landing',
  'auth',
  'nav',
  'home',
  'works',
  'cargos',
  'settings',
  'finance',
  'drivers',
  'fleet',
  'chats',
  'fresh',
  'partner',
] as const

function isLocale(value: string | null): value is AppLocale {
  return value === 'ru' || value === 'en' || value === 'zh' || value === 'kk' || value === 'ky'
}

function localeOf(value: string): AppLocale | null {
  const code = value.toLowerCase()
  if (code.startsWith('zh')) return 'zh'
  if (code.startsWith('kk')) return 'kk'
  if (code.startsWith('ky')) return 'ky'
  if (code.startsWith('en')) return 'en'
  if (code.startsWith('ru')) return 'ru'
  return null
}

export function detectLocale(): AppLocale {
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY)
    if (isLocale(saved)) return saved
  } catch {
    /* ignore */
  }
  const nav = (typeof navigator !== 'undefined' ? navigator.language : '').toLowerCase()
  return localeOf(nav) ?? 'ru'
}

export function appLocale(locale = i18n.isInitialized ? i18n.language : detectLocale()): AppLocale {
  return localeOf(locale) ?? 'ru'
}

export function htmlLang(locale: string): string {
  const code = localeOf(locale) ?? 'ru'
  if (code === 'zh') return 'zh-CN'
  if (code === 'kk') return 'kk'
  if (code === 'ky') return 'ky'
  if (code === 'en') return 'en'
  return 'ru'
}

export function intlLocale(locale = i18n.language): string {
  const code = localeOf(locale) ?? 'ru'
  if (code === 'zh') return 'zh-CN'
  if (code === 'kk') return 'kk-KZ'
  if (code === 'ky') return 'ky-KG'
  if (code === 'en') return 'en-US'
  return 'ru-RU'
}

/** Код языка для Google Maps / Places */
export function mapLanguage(locale = i18n.language): string {
  const code = localeOf(locale) ?? 'ru'
  if (code === 'zh') return 'zh-CN'
  if (code === 'kk') return 'kk'
  if (code === 'ky') return 'ky'
  if (code === 'en') return 'en'
  return 'ru'
}

export function applyDocumentLocale(locale: string) {
  const lang = htmlLang(locale)
  document.documentElement.lang = lang
  const title = i18n.t('metaTitle', { ns: 'common' })
  const description = i18n.t('metaDescription', { ns: 'common' })
  if (title) document.title = title
  const meta = document.querySelector('meta[name="description"]')
  if (meta && description) meta.setAttribute('content', description)
}

const initial = detectLocale()

type LocaleBundle = Record<string, Record<string, unknown>>

const localeLoaders: Record<AppLocale, () => Promise<{ default: LocaleBundle }>> = {
  ru: () => import('./locales/ru.json'),
  en: () => import('./locales/en.json'),
  zh: () => import('./locales/zh.json'),
  kk: () => import('./locales/kk.json'),
  ky: () => import('./locales/ky.json'),
}

const localeCache = new Map<AppLocale, LocaleBundle>()

async function ensureLocale(locale: AppLocale): Promise<LocaleBundle> {
  const cached = localeCache.get(locale)
  if (cached) return cached
  const bundle = (await localeLoaders[locale]()).default
  localeCache.set(locale, bundle)
  if (i18n.isInitialized) {
    for (const ns of NAMESPACES) {
      const pack = bundle[ns]
      if (pack) i18n.addResourceBundle(locale, ns, pack, true, true)
    }
  }
  return bundle
}

export const i18nReady: Promise<void> = (async () => {
  const bundles = await Promise.all(APP_LOCALES.map((locale) => ensureLocale(locale)))
  const resources = Object.fromEntries(APP_LOCALES.map((locale, index) => [locale, bundles[index]]))
  await i18n.use(initReactI18next).init({
    resources,
    lng: initial,
    fallbackLng: 'ru',
    ns: [...NAMESPACES],
    defaultNS: 'common',
    interpolation: { escapeValue: false },
    returnNull: false,
  })
  applyDocumentLocale(initial)
})()

export async function setAppLocale(locale: AppLocale) {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale)
  } catch {
    /* ignore */
  }
  await ensureLocale(locale)
  if (i18n.language !== locale) {
    await i18n.changeLanguage(locale)
  }
  applyDocumentLocale(locale)
  void import('../services/socketService').then((mod) => mod.default.syncLocale())
}

i18n.on('languageChanged', (lng) => applyDocumentLocale(lng))

export default i18n
