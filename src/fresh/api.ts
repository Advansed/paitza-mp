import { URL, api } from '../Store/api'
import { loginGetters } from '../Store/loginStore'
import type { FreshCatalog, FreshProduct } from './types'

export function freshPhotoUrl(key: string) {
  if (!key) return ''
  if (key.startsWith('http') || key.startsWith('data:')) return key
  return `${URL}/public/fresh/photo?key=${encodeURIComponent(key)}`
}

export async function listFresh(params: Record<string, string>): Promise<FreshCatalog> {
  const query = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value) query.set(key, value)
  })
  const res = await fetch(`${URL}/public/fresh/products?${query.toString()}`)
  return res.json()
}

export async function getFresh(id: string): Promise<{ success: boolean; message?: string; item?: FreshProduct }> {
  const res = await fetch(`${URL}/public/fresh/products/${encodeURIComponent(id)}`)
  return res.json()
}

export async function listMineFresh() {
  return api('fresh/mine', { token: loginGetters.getToken() })
}

export async function getMineFresh(id: string) {
  return api('fresh/product', { token: loginGetters.getToken(), id })
}

export async function saveFresh(body: Record<string, unknown>) {
  return api('fresh/products', { token: loginGetters.getToken(), ...body })
}

export async function pauseFresh(id: string, paused: boolean) {
  return api('fresh/pause', { token: loginGetters.getToken(), id, paused })
}

export async function uploadFreshPhoto(file: File): Promise<string> {
  const token = loginGetters.getToken()
  const userId = loginGetters.getUserId()
  if (!token || !userId) throw new Error('Нужно войти')
  const ext = file.type.includes('png') ? 'png' : file.type.includes('webp') ? 'webp' : 'jpg'
  const key = `fresh/${userId}/${crypto.randomUUID()}.${ext}`
  const form = new FormData()
  form.append('token', token)
  form.append('filename', key)
  form.append('file', file, file.name || `photo.${ext}`)
  const res = await fetch(`${URL}/uploadFotos`, { method: 'POST', body: form })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || data?.success === false) {
    throw new Error(data?.message || 'Не удалось загрузить фото')
  }
  return String(data.filePath || key)
}

export async function dataUrlToFile(dataUrl: string, name: string) {
  const res = await fetch(dataUrl)
  const blob = await res.blob()
  return new File([blob], name, { type: blob.type || 'image/jpeg' })
}
