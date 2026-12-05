'use client'

import { useState, useEffect } from 'react'
import {
  CreditCard,
  Star,
  Check,
  X,
  Loader2,
  ChevronRight,
  Settings,
  Download,
  AlertCircle,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface Plan {
  id: number
  name: string
  display_name: string
  description: string | null
  price_monthly: number
  price_yearly: number
  features: Record<string, any>
  limits: Record<string, any>
  is_active: boolean
}

interface Subscription {
  id: number
  plan_id: number
  status: string
  billing_cycle: string
  current_period_start: string
  current_period_end: string
  cancel_at_period_end: boolean
  canceled_at: string | null
  trial_end: string | null
  plan: Plan
}

export default function SubscriptionPage() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [loading, setLoading] = useState(true)
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly')
  const [processing, setProcessing] = useState<string | null>(null)
  const [error, setError] = useState('')

  const fetchData = async () => {
    try {
      const [plansRes, subRes] = await Promise.all([
        fetch('/api/billing/plans'),
        fetch('/api/billing/subscription'),
      ])

      if (plansRes.ok) {
        const data = await plansRes.json()
        setPlans(data)
      }

      if (subRes.ok) {
        const data = await subRes.json()
        setSubscription(data)
      }
    } catch (err) {
      console.error('Failed to fetch subscription data:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const getPrice = (plan: Plan) => {
    return billingCycle === 'yearly' ? plan.price_yearly : plan.price_monthly
  }

  const getPeriod = () => billingCycle === 'yearly' ? '/year' : '/month'

  const handleSubscribe = async (planId: number) => {
    setProcessing(String(planId))
    setError('')

    try {
      const response = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plan_id: planId,
          billing_cycle: billingCycle,
          success_url: `${window.location.origin}/dashboard/settings/subscription?success=true`,
          cancel_url: `${window.location.origin}/dashboard/settings/subscription?canceled=true`,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to create checkout session')
      }

      // Redirect to Stripe Checkout
      window.location.href = data.checkout_url
    } catch (err: any) {
      setError(err.message)
      setProcessing(null)
    }
  }

  const handleManageBilling = async () => {
    if (!subscription) return

    setProcessing('portal')
    try {
      const response = await fetch('/api/billing/portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          return_url: `${window.location.origin}/dashboard/settings/subscription`,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to open billing portal')
      }

      window.location.href = data.portal_url
    } catch (err: any) {
      setError(err.message)
      setProcessing(null)
    }
  }

  const handleCancelSubscription = async () => {
    if (!confirm('Are you sure you want to cancel your subscription? You will lose access at the end of your billing period.')) return

    // This would call the portal or a cancel endpoint
    alert('Use the "Manage Billing" button to cancel your subscription through Stripe.')
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Subscription</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Manage your plan and billing</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-4" />
                <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded mb-4" />
                <div className="space-y-3">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full" />
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  const currentPlan = subscription?.plan
  const isTrialing = subscription?.status === 'trialing'
  const isActive = subscription && ['active', 'trialing', 'past_due'].includes(subscription.status)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Subscription</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Manage your plan and billing settings</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setBillingCycle('monthly')} className={cn(billingCycle === 'monthly' && 'bg-primary-600 text-white')}>
            Monthly
          </Button>
          <Button variant="outline" size="sm" onClick={() => setBillingCycle('yearly')} className={cn(billingCycle === 'yearly' && 'bg-primary-600 text-white')}>
            Yearly <span className="text-xs text-green-600 ml-1">(Save ~17%)</span>
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 flex items-center gap-2">
          <AlertCircle className="h-5 w-5" />
          {error}
        </div>
      )}

      {/* Current Plan */}
      {isActive && (
        <Card className="border-primary-500 dark:border-primary-500">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  Current Plan: {currentPlan?.display_name}
                  {isTrialing && (
                    <span className="px-2 py-0.5 text-xs rounded-full bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400">
                      Trial
                    </span>
                  )}
                </CardTitle>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {subscription?.billing_cycle === 'yearly' ? 'Billed yearly' : 'Billed monthly'}
                  {' • '}
                  {subscription?.cancel_at_period_end
                    ? `Cancels on ${new Date(subscription.current_period_end).toLocaleDateString()}`
                    : `Renews on ${new Date(subscription.current_period_end).toLocaleDateString()}`}
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleManageBilling} disabled={processing === 'portal'}>
                  <Settings className="h-4 w-4 mr-2" />
                  {processing === 'portal' ? 'Opening...' : 'Manage Billing'}
                </Button>
                <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700" onClick={handleCancelSubscription}>
                  Cancel Plan
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {Object.entries(currentPlan?.limits || {}).slice(0, 8).map(([key, value]) => (
                <div key={key} className="text-center p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {typeof value === 'number' && value > 1000 ? (value / 1000).toFixed(0) + 'K' : value}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">{key.replace(/_/g, ' ')}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {!isActive && (
        <Card>
          <CardContent className="py-12 text-center">
            <CreditCard className="h-16 w-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No active subscription</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-md mx-auto">
              Choose a plan below to unlock all features and start publishing automatically.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Plans */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Available Plans</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.filter(p => p.is_active).map((plan) => {
            const isCurrent = currentPlan?.id === plan.id
            const price = getPrice(plan)

            return (
              <Card
                key={plan.id}
                className={cn(
                  'relative',
                  isCurrent ? 'border-2 border-primary-500 ring-2 ring-primary-500/20' : ''
                )}
              >
                {isCurrent && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-primary-600 text-white text-xs font-medium rounded-full">
                    Current Plan
                  </div>
                )}
                <CardHeader className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Star className="h-5 w-5 text-yellow-500" />
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">{plan.display_name}</h3>
                  </div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{plan.description}</p>
                  <div className="mt-4">
                    <span className="text-3xl font-bold text-gray-900 dark:text-white">${price.toFixed(2)}</span>
                    <span className="text-gray-500 dark:text-gray-400">{getPeriod()}</span>
                    {billingCycle === 'yearly' && (
                      <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                        Billed ${(price).toFixed(2)} yearly
                      </p>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <ul className="space-y-2">
                    {Object.entries(plan.features || {}).slice(0, 6).map(([key, value]) => (
                      <li key={key} className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                        <Check className="h-4 w-4 text-green-500 flex-shrink-0" />
                        <span className="capitalize">{key.replace(/_/g, ' ')}</span>
                        <span className="ml-auto font-medium text-gray-900 dark:text-white">
                          {typeof value === 'number' && value > 1000 ? (value / 1000).toFixed(0) + 'K' : value}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <Button
                    className="w-full"
                    variant={isCurrent ? 'outline' : 'default'}
                    disabled={isCurrent || processing === String(plan.id)}
                    onClick={() => handleSubscribe(plan.id)}
                  >
                    {processing === String(plan.id) ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Redirecting...
                      </>
                    ) : isCurrent ? (
                      'Current Plan'
                    ) : (
                      'Select Plan'
                    )}
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>
    </div>
  )
}