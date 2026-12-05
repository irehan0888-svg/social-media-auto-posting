'use client'

import { useState, useEffect } from 'react'
import {
  Users,
  CreditCard,
  FileText,
  TrendingUp,
  DollarSign,
  Activity,
  Shield,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Search,
  MoreVertical,
  UserCheck,
  UserX,
  Crown,
  CrownOff,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'

interface Stats {
  users: { total: number; active: number }
  subscriptions: { total_active: number; mrr: number }
  posts: { total: number; published: number; scheduled: number }
  social_accounts: number
}

interface UserItem {
  id: number
  email: string
  full_name: string | null
  is_active: boolean
  is_verified: boolean
  is_superuser: boolean
  created_at: string | null
}

interface SubscriptionItem {
  id: number
  user_email: string
  user_name: string | null
  plan: string
  status: string
  billing_cycle: string
  current_period_end: string | null
  cancel_at_period_end: boolean
}

interface RevenueData {
  total_revenue: number
  invoice_count: number
  daily_revenue: { date: string; amount: number }[]
}

const TABS = [
  { id: 'overview', name: 'Overview', icon: Activity },
  { id: 'users', name: 'Users', icon: Users },
  { id: 'subscriptions', name: 'Subscriptions', icon: CreditCard },
  { id: 'posts', name: 'Posts', icon: FileText },
  { id: 'revenue', name: 'Revenue', icon: DollarSign },
]

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('overview')
  const [stats, setStats] = useState<Stats | null>(null)
  const [users, setUsers] = useState<UserItem[]>([])
  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>([])
  const [revenue, setRevenue] = useState<RevenueData | null>(null)
  const [loading, setLoading] = useState(true)
  const [userPage, setUserPage] = useState(1)
  const [subPage, setSubPage] = useState(1)
  const [userSearch, setUserSearch] = useState('')
  const [subStatus, setSubStatus] = useState('')

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/admin/stats')
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (err) {
      console.error('Failed to fetch stats:', err)
    }
  }

  const fetchUsers = async () => {
    try {
      const response = await fetch(`/api/admin/users?page=${userPage}&per_page=20&search=${encodeURIComponent(userSearch)}`)
      if (response.ok) {
        const data = await response.json()
        setUsers(data.users)
      }
    } catch (err) {
      console.error('Failed to fetch users:', err)
    }
  }

  const fetchSubscriptions = async () => {
    try {
      const response = await fetch(`/api/admin/subscriptions?page=${subPage}&per_page=20&status=${subStatus}`)
      if (response.ok) {
        const data = await response.json()
        setSubscriptions(data.subscriptions)
      }
    } catch (err) {
      console.error('Failed to fetch subscriptions:', err)
    }
  }

  const fetchRevenue = async () => {
    try {
      const response = await fetch('/api/admin/revenue?days=30')
      if (response.ok) {
        const data = await response.json()
        setRevenue(data)
      }
    } catch (err) {
      console.error('Failed to fetch revenue:', err)
    }
  }

  const fetchAll = async () => {
    setLoading(true)
    await Promise.all([fetchStats(), fetchUsers(), fetchSubscriptions(), fetchRevenue()])
    setLoading(false)
  }

  useEffect(() => {
    fetchAll()
  }, [activeTab, userPage, subPage, userSearch, subStatus])

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)
  }

  const handleToggleUserActive = async (userId: number, currentStatus: boolean) => {
    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !currentStatus }),
      })
      if (response.ok) fetchUsers()
    } catch (err) {
      console.error('Failed to update user:', err)
    }
  }

  const handleToggleSuperuser = async (userId: number, currentStatus: boolean) => {
    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_superuser: !currentStatus }),
      })
      if (response.ok) fetchUsers()
    } catch (err) {
      console.error('Failed to update user:', err)
    }
  }

  if (loading && !stats) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Admin Dashboard</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Platform administration and monitoring</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/4 mb-4" />
                <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Admin Dashboard</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Platform administration and monitoring</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2 py-1 text-xs font-medium bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 rounded">
            Super Admin
          </span>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg">
        {TABS.map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors',
                activeTab === tab.id
                  ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              )}
            >
              <Icon className="h-4 w-4" />
              {tab.name}
            </button>
          )
        })}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Users</p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{stats.users.total}</p>
                    <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                      {stats.users.active} active
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                    <Users className="h-6 w-6" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Subscriptions</p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{stats.subscriptions.total_active}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      MRR: {formatCurrency(stats.subscriptions.mrr)}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400">
                    <CreditCard className="h-6 w-6" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Posts</p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{stats.posts.total}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {stats.posts.published} published · {stats.posts.scheduled} scheduled
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
                    <FileText className="h-6 w-6" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Connected Accounts</p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{stats.social_accounts}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400">
                    <TrendingUp className="h-6 w-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Revenue Summary */}
          {revenue && (
            <Card>
              <CardHeader>
                <CardTitle>Revenue (Last 30 Days)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-6">
                  <div className="p-4 rounded-lg bg-green-50 dark:bg-green-900/20">
                    <p className="text-sm text-gray-600 dark:text-gray-400">Total Revenue</p>
                    <p className="text-2xl font-bold text-green-700 dark:text-green-400">{formatCurrency(revenue.total_revenue)}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-900/20">
                    <p className="text-sm text-gray-600 dark:text-gray-400">Paid Invoices</p>
                    <p className="text-2xl font-bold text-blue-700 dark:text-blue-400">{revenue.invoice_count}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-purple-50 dark:bg-purple-900/20">
                    <p className="text-sm text-gray-600 dark:text-gray-400">Avg Daily Revenue</p>
                    <p className="text-2xl font-bold text-purple-700 dark:text-purple-400">
                      {revenue.daily_revenue.length > 0
                        ? formatCurrency(revenue.total_revenue / revenue.daily_revenue.length)
                        : '$0.00'}
                    </p>
                  </div>
                </div>
                <div className="h-64 flex items-end gap-2 px-2">
                  {revenue.daily_revenue.slice(-30).map((day) => (
                    <div
                      key={day.date}
                      className="flex-1 bg-primary-600 rounded-t transition-all hover:bg-primary-700"
                      style={{ height: `${revenue.total_revenue > 0 ? (day.amount / revenue.total_revenue) * 250 : 0}px` }}
                      title={`${day.date}: ${formatCurrency(day.amount)}`}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Users Tab */}
      {activeTab === 'users' && (
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>User Management</CardTitle>
              <div className="flex items-center gap-2">
                <Input
                  placeholder="Search users..."
                  value={userSearch}
                  onChange={(e) => { setUserSearch(e.target.value); setUserPage(1) }}
                  className="w-64"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">User</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Status</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Role</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Joined</th>
                    <th className="text-right py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <td className="py-3 px-4">
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{user.email}</p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">{user.full_name || 'No name'}</p>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className={cn(
                            'px-2 py-0.5 rounded-full text-xs font-medium',
                            user.is_active ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                            'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                          )}>
                            {user.is_active ? 'Active' : 'Inactive'}
                          </span>
                          {user.is_verified && (
                            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                              Verified
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={cn(
                          'px-2 py-0.5 rounded-full text-xs font-medium',
                          user.is_superuser ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' :
                          'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400'
                        )}>
                          {user.is_superuser ? 'Super Admin' : 'User'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-500 dark:text-gray-400">
                        {user.created_at ? new Date(user.created_at).toLocaleDateString() : '—'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            className={user.is_active ? 'text-red-600' : 'text-green-600'}
                            onClick={() => handleToggleUserActive(user.id, user.is_active)}
                          >
                            {user.is_active ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className={user.is_superuser ? 'text-purple-600' : 'text-gray-600'}
                            onClick={() => handleToggleSuperuser(user.id, user.is_superuser)}
                          >
                            {user.is_superuser ? <CrownOff className="h-4 w-4" /> : <Crown className="h-4 w-4" />}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-gray-500 dark:text-gray-400">No users found</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between mt-4">
              <Button variant="outline" size="sm" onClick={() => setUserPage(p => p - 1)} disabled={userPage <= 1}>
                <ChevronLeft className="h-4 w-4 mr-2" /> Previous
              </Button>
              <span className="text-sm text-gray-500 dark:text-gray-400">Page {userPage}</span>
              <Button variant="outline" size="sm" onClick={() => setUserPage(p => p + 1)}>
                Next <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Subscriptions Tab */}
      {activeTab === 'subscriptions' && (
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>Subscription Management</CardTitle>
              <Select value={subStatus} onValueChange={setSubStatus}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="trialing">Trialing</SelectItem>
                  <SelectItem value="past_due">Past Due</SelectItem>
                  <SelectItem value="canceled">Canceled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">User</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Plan</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Status</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Billing</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Period End</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Cancel at End</th>
                  </tr>
                </thead>
                <tbody>
                  {subscriptions.map((sub) => (
                    <tr key={sub.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <td className="py-3 px-4">
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{sub.user_email}</p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">{sub.user_name || 'No name'}</p>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">{sub.plan}</td>
                      <td className="py-3 px-4">
                        <span className={cn(
                          'px-2 py-0.5 rounded-full text-xs font-medium',
                          sub.status === 'active' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                          sub.status === 'trialing' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                          sub.status === 'past_due' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                          'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400'
                        )}>
                          {sub.status.replace('_', ' ').toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-500 dark:text-gray-400 capitalize">{sub.billing_cycle}</td>
                      <td className="py-3 px-4 text-sm text-gray-500 dark:text-gray-400">
                        {sub.current_period_end ? new Date(sub.current_period_end).toLocaleDateString() : '—'}
                      </td>
                      <td className="py-3 px-4">
                        {sub.cancel_at_period_end ? (
                          <span className="text-red-600 dark:text-red-400 text-sm">Yes</span>
                        ) : (
                          <span className="text-green-600 dark:text-green-400 text-sm">No</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {subscriptions.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-gray-500 dark:text-gray-400">No subscriptions found</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between mt-4">
              <Button variant="outline" size="sm" onClick={() => setSubPage(p => p - 1)} disabled={subPage <= 1}>
                <ChevronLeft className="h-4 w-4 mr-2" /> Previous
              </Button>
              <span className="text-sm text-gray-500 dark:text-gray-400">Page {subPage}</span>
              <Button variant="outline" size="sm" onClick={() => setSubPage(p => p + 1)}>
                Next <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Revenue Tab */}
      {activeTab === 'revenue' && revenue && (
        <Card>
          <CardHeader>
            <CardTitle>Revenue Analytics</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
              <div className="p-6 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
                <p className="text-sm text-gray-600 dark:text-gray-400">Total Revenue (30 days)</p>
                <p className="text-3xl font-bold text-green-700 dark:text-green-400 mt-1">{formatCurrency(revenue.total_revenue)}</p>
              </div>
              <div className="p-6 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
                <p className="text-sm text-gray-600 dark:text-gray-400">Paid Invoices</p>
                <p className="text-3xl font-bold text-blue-700 dark:text-blue-400 mt-1">{revenue.invoice_count}</p>
              </div>
              <div className="p-6 rounded-xl bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800">
                <p className="text-sm text-gray-600 dark:text-gray-400">Average Daily</p>
                <p className="text-3xl font-bold text-purple-700 dark:text-purple-400 mt-1">
                  {revenue.daily_revenue.length > 0
                    ? formatCurrency(revenue.total_revenue / revenue.daily_revenue.length)
                    : '$0.00'}
                </p>
              </div>
            </div>

            <div className="h-80 flex items-end gap-2 px-2">
              {revenue.daily_revenue.slice(-30).map((day) => (
                <div
                  key={day.date}
                  className="flex-1 bg-primary-600 rounded-t transition-all hover:bg-primary-700 cursor-pointer"
                  style={{ height: `${revenue.total_revenue > 0 ? Math.max((day.amount / revenue.total_revenue) * 250, 4) : 4}px` }}
                  title={`${day.date}: ${formatCurrency(day.amount)}`}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}