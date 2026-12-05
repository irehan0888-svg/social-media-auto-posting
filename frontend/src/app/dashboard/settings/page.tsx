'use client'

import Link from 'next/link'
import { Link as LinkIcon, Brand, Shield, Bell, User, CreditCard, Users } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const settingsCategories = [
  {
    title: 'Account & Security',
    icon: Shield,
    description: 'Manage your profile, password, and security settings',
    items: [
      { name: 'Profile', href: '/dashboard/settings/profile', icon: User, description: 'Name, email, avatar' },
      { name: 'Security', href: '/dashboard/settings/security', icon: Shield, description: 'Password, 2FA, sessions' },
      { name: 'Notifications', href: '/dashboard/settings/notifications', icon: Bell, description: 'Email and push preferences' },
    ]
  },
  {
    title: 'Integrations',
    icon: LinkIcon,
    description: 'Connect external services and social platforms',
    items: [
      { name: 'Social Accounts', href: '/dashboard/settings/social', icon: LinkIcon, description: 'Facebook, Instagram, LinkedIn, X, Pinterest, YouTube' },
      { name: 'Brand Voices', href: '/dashboard/settings/brands', icon: Brand, description: 'Manage brand identities for AI content' },
      { name: 'API Keys', href: '/dashboard/settings/api', icon: Shield, description: 'Manage your API keys and integrations' },
    ]
  },
  {
    title: 'Billing & Team',
    icon: CreditCard,
    description: 'Subscription, billing, and team management',
    items: [
      { name: 'Subscription', href: '/dashboard/settings/subscription', icon: CreditCard, description: 'Plan, billing, invoices' },
      { name: 'Team Members', href: '/dashboard/settings/team', icon: Users, description: 'Invite and manage team members' },
    ]
  },
]

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Settings</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Manage your account, integrations, and preferences
        </p>
      </div>

      <div className="space-y-6">
        {settingsCategories.map((category) => (
          <Card key={category.title}>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-primary-100 dark:bg-primary-900 flex items-center justify-center">
                  <category.icon className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                </div>
                <div>
                  <CardTitle className="text-lg">{category.title}</CardTitle>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{category.description}</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {category.items.map((item) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    className="flex items-center gap-3 p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    <div className="h-10 w-10 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                      <item.icon className="h-5 w-5 text-gray-600 dark:text-gray-400" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{item.name}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{item.description}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}