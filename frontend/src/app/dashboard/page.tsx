'use client'

import { useAuth } from '@/context/AuthContext'
import { useState, useEffect } from 'react'
import {
  Users,
  Clock,
  FileText,
  TrendingUp,
  Facebook,
  Instagram,
  Linkedin,
  Twitter,
  Youtube,
  Plus,
  PenTool,
  Brand,
  Calendar,
  Zap,
  BarChart2,
  Box,
  Send,
  Loader2,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { cn } from '@/lib/utils'

interface Stats {
  connectedAccounts: number
  publishedPosts: number
  scheduledPosts: number
  aiGenerations: number
}

interface SocialAccount {
  id: number
  platform: string
  account_name: string
  account_username: string | null
  profile_picture_url: string | null
  created_at: string
}

interface Post {
  id: number
  content: string
  status: string
  scheduled_at: string | null
  platforms: string[]
  created_at: string
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [stats, setStats] = useState<Stats>({
    connectedAccounts: 0,
    publishedPosts: 0,
    scheduledPosts: 0,
    aiGenerations: 0,
  })
  const [accounts, setAccounts] = useState<SocialAccount[]>([])
  const [upcomingPosts, setUpcomingPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)

  const fetchDashboardData = async () => {
    try {
      const [postsRes, accountsRes] = await Promise.all([
        fetch('/api/posts'),
        fetch('/api/social/accounts'),
      ])

      const postsData = await postsRes.json()
      const accountsData = await accountsRes.json()

      if (postsRes.ok) {
        const posts = postsData as Post[]
        const scheduled = posts.filter(p => p.status === 'scheduled').length
        const published = posts.filter(p => p.status === 'published').length
        setStats(prev => ({
          ...prev,
          scheduledPosts: scheduled,
          publishedPosts: published,
        }))

        // Upcoming posts (next 7 days)
        const now = new Date()
        const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
        const upcoming = posts
          .filter(p => p.status === 'scheduled' && p.scheduled_at && new Date(p.scheduled_at) <= nextWeek)
          .sort((a, b) => new Date(a.scheduled_at || 0).getTime() - new Date(b.scheduled_at || 0).getTime())
          .slice(0, 5)
        setUpcomingPosts(upcoming)
      }

      if (accountsRes.ok) {
        const accs = accountsData.accounts as SocialAccount[]
        setAccounts(accs)
        setStats(prev => ({ ...prev, connectedAccounts: accs.length }))
      }
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const platformConfig = [
    { id: 'facebook', name: 'Facebook', icon: Facebook, color: 'text-blue-600', bgColor: 'bg-blue-100 dark:bg-blue-900/30' },
    { id: 'instagram', name: 'Instagram', icon: Instagram, color: 'text-pink-600', bgColor: 'bg-pink-100 dark:bg-pink-900/30' },
    { id: 'linkedin', name: 'LinkedIn', icon: Linkedin, color: 'text-blue-700', bgColor: 'bg-blue-100 dark:bg-blue-900/30' },
    { id: 'twitter', name: 'X (Twitter)', icon: Twitter, color: 'text-gray-600', bgColor: 'bg-gray-100 dark:bg-gray-800' },
    { id: 'youtube', name: 'YouTube', icon: Youtube, color: 'text-red-700', bgColor: 'bg-red-100 dark:bg-red-900/30' },
  ]

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Welcome back, {user?.full_name?.split(' ')[0] || 'there'}!
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Here&apos;s what&apos;s happening with your social media today.
          </p>
        </div>
        <Link href="/dashboard/content" className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors">
          <Plus className="h-4 w-4" />
          Create Post
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Connected Accounts</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{loading ? '—' : stats.connectedAccounts}</p>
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
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Published Posts</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{loading ? '—' : stats.publishedPosts}</p>
              </div>
              <div className="p-3 rounded-xl bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400">
                <FileText className="h-6 w-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Scheduled Posts</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{loading ? '—' : stats.scheduledPosts}</p>
              </div>
              <div className="p-3 rounded-xl bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
                <Clock className="h-6 w-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">AI Generations</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{loading ? '—' : stats.aiGenerations}</p>
              </div>
              <div className="p-3 rounded-xl bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400">
                <TrendingUp className="h-6 w-6" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Connected Platforms & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Connected Platforms */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Connected Platforms
              <Link href="/dashboard/settings/social" className="text-sm text-primary-600 hover:text-primary-700">Manage</Link>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-primary-600" />
              </div>
            ) : accounts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {accounts.map((acc) => {
                  const config = platformConfig.find(p => p.id === acc.platform) || platformConfig[0]
                  const Icon = config.icon
                  return (
                    <Link
                      key={acc.id}
                      href="/dashboard/settings/social"
                      className="flex items-center gap-4 p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-700 transition-colors"
                    >
                      <div className={cn('p-3 rounded-xl', config.bgColor)}>
                        <Icon className={cn('h-6 w-6', config.color)} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 dark:text-white truncate">{acc.account_name}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400 capitalize">
                          {acc.platform} {acc.account_username ? `• @${acc.account_username}` : ''}
                        </p>
                      </div>
                    </Link>
                  )
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {platformConfig.map((platform) => (
                  <div
                    key={platform.id}
                    className="flex items-center gap-4 p-4 rounded-lg border-2 border-dashed border-gray-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-700 transition-colors"
                  >
                    <div className={cn('p-3 rounded-xl', platform.bgColor)}>
                      <platform.icon className={cn('h-6 w-6', platform.color)} />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{platform.name}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Not connected</p>
                    </div>
                    <Link href="/dashboard/settings/social" className="ml-auto text-sm font-medium text-primary-600 hover:text-primary-700">
                      Connect
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link
              href="/dashboard/content"
              className="w-full flex items-center gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-left"
            >
              <PenTool className="h-5 w-5 text-primary-600" />
              <span className="font-medium text-gray-900 dark:text-white">Generate AI Content</span>
            </Link>
            <Link
              href="/dashboard/creative"
              className="w-full flex items-center gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-left"
            >
              <Brand className="h-5 w-5 text-purple-600" />
              <span className="font-medium text-gray-900 dark:text-white">Create Graphics</span>
            </Link>
            <Link
              href="/dashboard/calendar"
              className="w-full flex items-center gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-left"
            >
              <Calendar className="h-5 w-5 text-green-600" />
              <span className="font-medium text-gray-900 dark:text-white">Schedule Posts</span>
            </Link>
            <Link
              href="/dashboard/automation"
              className="w-full flex items-center gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-left"
            >
              <Zap className="h-5 w-5 text-orange-600" />
              <span className="font-medium text-gray-900 dark:text-white">Setup Automation</span>
            </Link>
            <Link
              href="/dashboard/analytics"
              className="w-full flex items-center gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-left"
            >
              <BarChart2 className="h-5 w-5 text-blue-600" />
              <span className="font-medium text-gray-900 dark:text-white">View Analytics</span>
            </Link>
            <Link
              href="/dashboard/media"
              className="w-full flex items-center gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-left"
            >
              <Box className="h-5 w-5 text-teal-600" />
              <span className="font-medium text-gray-900 dark:text-white">Media Library</span>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Posts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Upcoming Posts (Next 7 Days)
            <Link href="/dashboard/calendar" className="text-sm text-primary-600 hover:text-primary-700">View All</Link>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-primary-600" />
            </div>
          ) : upcomingPosts.length > 0 ? (
            <div className="space-y-3">
              {upcomingPosts.map((post) => (
                <Link
                  key={post.id}
                  href="/dashboard/calendar"
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors gap-4"
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        'px-2 py-0.5 rounded-full text-xs font-medium',
                        post.status === 'published' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                        post.status === 'scheduled' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' :
                        'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400'
                      )}>
                        {post.status.toUpperCase()}
                      </span>
                      {post.scheduled_at && (
                        <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {new Date(post.scheduled_at).toLocaleString()}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white line-clamp-2">{post.content}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {post.platforms.map(p => (
                      <span key={p} className="text-sm text-primary-600 dark:text-primary-400 capitalize">{p}</span>
                    ))}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
              <p className="text-gray-600 dark:text-gray-400">No upcoming posts scheduled. Create your first post!</p>
              <Link
                href="/dashboard/content"
                className="mt-4 inline-flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors"
              >
                <Send className="h-4 w-4" />
                Create Post
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}