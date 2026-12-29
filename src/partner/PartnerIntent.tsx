import { useEffect } from 'react'
import { useHistory } from 'react-router-dom'
import { useLoginStore } from '../Store/loginStore'
import { isDispatcher } from '../Store/roles'
import { fetchPartnerStatus } from './api'

export const PartnerIntent: React.FC = () => {
  const history = useHistory()
  const auth = useLoginStore((s) => s.auth)
  const token = useLoginStore((s) => s.token)
  const userType = useLoginStore((s) => s.user_type)
  const updateUser = useLoginStore((s) => s.updateUser)

  useEffect(() => {
    if (!auth || !token) return
    let cancelled = false
    const run = async () => {
      try {
        const status = await fetchPartnerStatus()
        if (!cancelled && status?.success) updateUser({ partnerActive: Boolean(status.active) })
        const want = localStorage.getItem('gvrs.becomePartner') === '1'
        if (!want) return
        localStorage.removeItem('gvrs.becomePartner')
        if (!cancelled && isDispatcher(userType)) history.push('/partner')
      } catch {
        /* кабинет откроется вручную */
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [auth, token, history, updateUser, userType])

  return null
}
