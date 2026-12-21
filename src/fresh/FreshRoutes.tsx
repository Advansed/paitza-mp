import React from 'react'
import { Route, Switch } from 'react-router-dom'
import { FreshMarketPage } from './FreshMarketPage'
import { FreshProductPage } from './FreshProductPage'
import { FreshSellPage } from './FreshSellPage'

export const FreshRoutes: React.FC = () => (
  <Switch>
    <Route exact path="/fresh" component={FreshMarketPage} />
    <Route exact path="/fresh/sell" component={FreshSellPage} />
    <Route exact path="/fresh/sell/:id" component={FreshSellPage} />
    <Route exact path="/fresh/:id" component={FreshProductPage} />
  </Switch>
)
