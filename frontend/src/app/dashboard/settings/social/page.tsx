'use client'

import { useState, useEffect } from 'react'
import {
  Facebook,
  Instagram,
  Linkedin,
  Twitter,
  Youtube,
  Pinterest,
  Plus,
  CheckCircle,
  Link,
  Unlink,
  Loader2,
  AlertCircle,
  ExternalLink,
  Settings,
  Shield,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const PLATFORMS = [
  {
    id: 'facebook',
    name: 'Facebook Pages',
    icon: Facebook,
    color: 'bg-blue-600',
    textColor: 'text-blue-600',
    description: 'Connect Facebook Pages to publish posts and manage content.',
    scopes: ['Pages', 'Posts', 'Insights'],
  },
  {
    id: 'instagram',
    name: 'Instagram Professional',
    icon: Instagram,
    color: 'bg-gradient-to-r from-purple-600 via-pink-600 to-orange-500',
    textColor: 'text-pink-600',
    description: 'Connect Instagram Business/Creator accounts for posts, Reels, and Stories.',
    scopes: ['Posts', 'Reels', 'Stories', 'Insights'],
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    icon: Linkedin,
    color: 'bg-blue-700',
    textColor: 'text-blue-700',
    description: 'Connect LinkedIn Profile or Page for professional content publishing.',
    scopes: ['Posts', 'Articles', 'Insights'],
  },
  {
    id: 'twitter',
    name: 'X (Twitter)',
    icon: Twitter,
    color: 'bg-gray-900',
    textColor: 'text-gray-600',
    description: 'Connect X account to publish tweets and manage engagement.',
    scopes: ['Tweets', 'Media', 'Analytics'],
  },
  {
    id: 'pinterest',
    name: 'Pinterest',
    icon: Pinterest,
    color: 'bg-red-600',
    textColor: 'text-red-600',
    description: 'Connect Pinterest Business account for pin publishing.',
    scopes: ['Pins', 'Boards', 'Analytics'],
  },
  {
    id: 'youtube',
    name: 'YouTube',
    icon: Youtube,
    color: 'bg-red-700',
    textColor: 'text-red-700',
    description: 'Connect YouTube Channel for video uploads and management.',
    scopes: ['Videos', 'Shorts', 'Analytics'],
  },
]

interface ConnectedAccount {
  id: number
  platform: string
  platform_account_id: string
  account_name: string
  account_username: string | null
  profile_picture_url: string | null
  brand_id: number | null
  created_at: string
}

export default function SocialAccountsPage() {
  const [platformsConfig, setPlatformsConfig] = useState<Array<typeof PLATFORMS[0] & { is_configured: boolean, is_connected: boolean, connected_count: number }>>([])
  const [connectedAccounts, setConnectedAccounts] = useState<ConnectedAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [connecting, setConnecting] = useState<string | null>(null)
  const [error, setError] = useState('')

  const fetchData = async () => {
    setLoading(true)
    try {
      const [configRes, accountsRes] = await Promise.all([
        fetch('/api/social/platforms'),
        fetch('/api/social/accounts'),
      ])
      const configData = await configRes.json()
      const accountsData = await accountsRes.json()

      if (configData.platforms) setPlatformsConfig(configData.platforms)
      if (accountsData.accounts) setConnectedAccounts(accountsData.accounts)
    } catch (err) {
      console.error('Failed to fetch social data:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const handleConnect = async (platformId: string) => {
    setConnecting(platformId)
    setError('')

    try {
      const redirectUri = `${window.location.origin}/dashboard/settings/social/callback`
      const response = await fetch(`/api/social/connect/${platformId}?redirect_uri=${encodeURIComponent(redirectUri)}`)
      const data = await response.json()

      if (!response.ok) {
        if (data.requires_credentials) {
          setError(`${platformId.charAt(0).toUpperCase() + platformId.slice(1)} integration is not configured. Please contact administrator.`)
          setConnecting(null)
          return
        }
        throw new Error(data.detail || 'Failed to generate auth URL')
      }

      // Store platform in sessionStorage so callback page knows which platform
      sessionStorage.setItem('oauth_platform', platformId)

      // Redirect to OAuth provider
      window.location.href = data.auth_url
    } catch (err: any) {
      setError(err.message)
      setConnecting(null)
    }
  }

  const handleDisconnect = async (accountId: number) => {
    if (!confirm('Are you sure you want to disconnect this account?')) return

    try {
      const response = await fetch(`/api/social/accounts/${accountId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to disconnect')
      }

      fetchData()
    } catch (err) {
      console.error('Disconnect failed:', err)
    }
  }

  const getPlatformConfig = (platformId: string) => {
    return PLATFORMS.find(p => p.id === platformId)
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Social Accounts</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Connect your social media accounts</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded-xl mb-4" />
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2" />
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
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
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Social Accounts</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Connect and manage your social media accounts for publishing
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 text-sm">
            <Shield className="h-4 w-4" />
            <span>Tokens are encrypted & stored securely</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 flex items-center gap-2">
          <AlertCircle className="h-5 w-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Platforms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {PLATFORMS.map((platform) => {
          const config = platformsConfig.find(p => p.id === platform.id)
          const connectedAccountsForPlatform = connectedAccounts.filter(acc => acc.platform === platform.id)
          const isConnected = connectedAccountsForPlatform.length > 0
          const isConfiguring = connecting === platform.id

          return (
            <Card key={platform.id} className="relative overflow-hidden">
              <div className={`absolute top-0 left-0 right-0 h-1 ${platform.color}`} />
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className={cn('h-12 w-12 rounded-xl flex items-center justify-center', platform.color)}>
                    <platform.icon className="h-6 w-6 text-white" />
                  </div>
                  <span className={cn(
                    'px-2 py-0.5 rounded-full text-xs font-medium',
                    isConnected
                      ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                      : config?.is_configured
                      ? 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                      : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
                  )}>
                    {isConnected ? 'Connected' : config?.is_configured ? 'Available' : 'Not Configured'}
                  </span>
                </div>

                <h3 className="font-semibold text-gray-900 dark:text-white mb-1">{platform.name}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">{platform.description}</p>

                {/* Connected Accounts */}
                {isConnected && (
                  <div className="space-y-2 mb-4">
                    {connectedAccountsForPlatform.slice(0, 2).map((acc) => (
                      <div key={acc.id} className="flex items-center gap-3 p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                        {acc.profile_picture_url ? (
                          <img src={acc.profile_picture_url} alt={acc.account_name} className="h-8 w-8 rounded-full" />
                        ) : (
                          <div className="h-8 w-8 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                            <platform.icon className="h-4 w-4 text-gray-400" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{acc.account_name}</p>
                          {acc.account_username && (
                            <p className="text-xs text-gray-500 dark:text-gray-400">@{acc.account_username}</p>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-600 hover:text-red-700"
                          onClick={() => handleDisconnect(acc.id)}
                        >
                          <Unlink className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                    {connectedAccountsForPlatform.length > 2 && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
                        +{connectedAccountsForPlatform.length - 2} more
                      </p>
                    )}
                  </div>
                )}

                {/* Scopes */}
                <div className="flex flex-wrap gap-1 mb-4">
                  {platform.scopes.map(scope => (
                    <span key={scope} className="px-2 py-0.5 text-xs rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
                      {scope}
                    </span>
                  ))}
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  {isConnected ? (
                    <>
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => handleConnect(platform.id)}
                        disabled={isConfiguring}
                      >
                        {isConfiguring ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            Connecting...
                          </>
                        ) : (
                          <>
                            <Plus className="h-4 w-4 mr-2" />
                            Add Another
                          </>
                        )}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDisconnect(connectedAccountsForPlatform[0].id)}>
                        Disconnect
                      </Button>
                    </>
                  ) : (
                    <Button
                      className="w-full"
                      onClick={() => handleConnect(platform.id)}
                      disabled={!config?.is_configured || isConfiguring}
                    >
                      {isConfiguring ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Connecting...
                        </>
                      ) : (
                        <>
                          <Link className="h-4 w-4 mr-2" />
                          {config?.is_configured ? 'Connect' : 'Configure First'}
                        </>
                      )}
                    </Button>
                  )}
                </div>

                {/* Not Configured Message */}
                {!config?.is_configured && !isConnected && (
                  <div className="mt-4 p-3 rounded-lg bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800">
                    <p className="text-xs text-yellow-700 dark:text-yellow-400 flex items-center gap-1">
                      <Settings className="h-3 w-3" />
                      Admin needs to add OAuth credentials in system settings
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* All Connected Accounts List */}
      {connectedAccounts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>All Connected Accounts ({connectedAccounts.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Platform</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Account</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Username</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Brand</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Connected</th>
                    <th className="text-right py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {connectedAccounts.map((acc) => {
                    const platformConfig = getPlatformConfig(acc.platform)
                    return (
                      <tr key={acc.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <div className={cn('h-8 w-8 rounded-lg flex items-center justify-center', platformConfig?.color)}>
                              <platformConfig?.icon className="h-4 w-4 text-white" />
                            </div>
                            <span className="font-medium text-gray-900 dark:text-white capitalize">{acc.platform}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            {acc.profile_picture_url ? (
                              <img src={acc.profile_picture_url} alt={acc.account_name} className="h-8 w-8 rounded-full" />
                            ) : (
                              <div className="h-8 w-8 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                                <platformConfig?.icon className="h-4 w-4 text-gray-400" />
                              </div>
                            )}
                            <span className="text-gray-900 dark:text-white">{acc.account_name}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-gray-500 dark:text-gray-400">
                          {acc.account_username ? `@${acc.account_username}` : '-'}
                        </td>
                        <td className="py-3 px-4 text-gray-500 dark:text-gray-400">
                          {acc.brand_id ? `Brand #${acc.brand_id}` : '-'}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-500 dark:text-gray-400">
                          {new Date(acc.created_at).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => handleDisconnect(acc.id)}
                          >
                            <Unlink className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}