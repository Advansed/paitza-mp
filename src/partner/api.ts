import { api } from '../Store/api'
import { loginGetters } from '../Store/loginStore'

export const PUBLIC_REGISTER_ORIGIN = 'https://paitza.com'

export function partnerInviteUrl(token: string) {
  return `${PUBLIC_REGISTER_ORIGIN}/?auth=register&invite=${encodeURIComponent(token)}`
}

export async function fetchPartnerStatus() {
  return api('partner/status', { token: loginGetters.getToken() })
}

export async function fetchPartnerCabinet() {
  return api('partner/cabinet', { token: loginGetters.getToken() })
}

export async function createPartnerInvite(payload: {
  name: string
  phone: string
}) {
  return api('partner/invite', { token: loginGetters.getToken(), ...payload })
}

export async function revokePartnerInvite(id: string) {
  return api('partner/invite/revoke', { token: loginGetters.getToken(), id })
}
