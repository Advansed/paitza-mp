import React from 'react'
import { Route, Switch } from 'react-router-dom'
import { FreshStubPage } from './FreshStubPage'

export const FreshRoutes: React.FC = () => (
  <Switch>
    <Route path="/fresh" component={FreshStubPage} />
  </Switch>
)
