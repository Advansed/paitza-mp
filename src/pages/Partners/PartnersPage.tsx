import React from 'react'
import { Redirect } from 'react-router-dom'
import { useLoginStore } from '../../Store/loginStore'
import { isDispatcher } from '../../Store/roles'

export const PartnersPage: React.FC = () => {
  const userType = useLoginStore((s) => s.user_type)
  return <Redirect to={isDispatcher(userType) ? '/partner' : '/'} />
}

export default PartnersPage
