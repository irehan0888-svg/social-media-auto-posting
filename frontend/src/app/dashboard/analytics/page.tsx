'use client'

import { useState, useEffect } from 'react'
import {
  Users,
  Eye,
  TrendingUp,
  MessageSquare,
  Share2,
  BarChart2,
  LineChart,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  Facebook,
  Instagram,
  Linkedin,
  Twitter,
  Youtube,
  Pinterest,
  Loader2,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'

interface OverviewData {
  total_followers: number
  total_posts: number
  total_impressions: number
  total_engagement: number
  engagement_rate: number
  followers_growth: number
  platform_breakdown: Record<string, any>
  top_posts: any[]
}

interface PostAnalytics {
  id: number
  post_id: number
  platform: string
  platform_post_id: string
  impressions: number | null
  reach: number | null
  likes: number | null
  comments: number | null
  shares: number | null
  clicks: number | null
  engagement_rate: number | null
  video_views: number | null
  fetched_at: string | null
}

const PLATFORM_CONFIG = [
  { id: 'facebook', name: 'Facebook', icon: Facebook, color: 'text-blue-600', bgColor: 'bg-blue-100 dark:bg-blue-900/30' },
  { id: 'instagram', name: 'Instagram', icon: Instagram, color: 'text-pink-600', bgColor: 'bg-pink-100 dark:bg-pink-900/30' },
  { id: 'linkedin', name: 'LinkedIn', icon: Linkedin, color: 'text-blue-700', bgColor: 'bg-blue-100 dark:bg-blue-900/30' },
  { id: 'twitter', name: 'X (Twitter)', icon: Twitter, color: 'text-gray-600', bgColor: 'bg-gray-100 dark:bg-gray-800' },
  { id: 'youtube', name: 'YouTube', icon: Youtube, color: 'text-red-700', bgColor: 'bg-red-100 dark:bg-red-900/30' },
  { id: 'pinterest', name: 'Pinterest', icon: Pinterest, color: 'text-red-600', bgColor: 'bg-red-100 dark:bg-red-900/30' },
]

const METRICS = [
  { key: 'impressions', label: 'Impressions', icon: Eye, color: 'text-blue-600' },
  { key: 'reach', label: 'Reach', icon: Users, color: 'text-green-600' },
  { key: 'likes', label: 'Likes', icon: TrendingUp, color: 'text-pink-600' },
  { key: 'comments', label: 'Comments', icon: MessageSquare, color: 'text-yellow-600' },
  { key: 'shares', label: 'Shares', icon: Share2, color: 'text-purple-600' },
]

export default function AnalyticsPage() {
  const [overview, setOverview] = useState<OverviewData>({
    total_followers: 0,
    total_posts: 0,
    total_impressions: 0,
    total_engagement: 0,
    engagement_rate: 0,
    followers_growth: 0,
    platform_breakdown: {},
    top_posts: [],
  })
  const [postAnalytics, setPostAnalytics] = useState<PostAnalytics[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedPlatform, setSelectedPlatform] = useState('all')
  const [dateRange, setDateRange] = useState('30')

  const fetchData = async () => {
    setLoading(true)
    try {
      const [overviewRes, postsRes] = await Promise.all([
        fetch(`/api/automation/analytics/overview`),
        fetch(`/api/automation/analytics/posts?days=${dateRange}`),
      ])

      if (overviewRes.ok) {
        const data = await overviewRes.json()
        setOverview(data)
      }

      if (postsRes.ok) {
        const data = await postsRes.json()
        setPostAnalytics(data.posts || [])
      }
    } catch (err) {
      console.error('Failed to fetch analytics:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [dateRange])

  const filteredPosts = selectedPlatform === 'all'
    ? postAnalytics
    : postAnalytics.filter(p => p.platform === selectedPlatform)

  const platformTotals = Object.entries(overview.platform_breakdown).map(([platform, data]) => ({
    platform,
    ...data,
  }))

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M'
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K'
    return num.toString()
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Analytics</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Track your social media performance and growth
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Last 30 days" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
              <SelectItem value="365">Last year</SelectItem>
            </SelectContent>
          </Select>
          <Select value={selectedPlatform} onValueChange={setSelectedPlatform}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="All Platforms" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Platforms</SelectItem>
              <SelectItem value="facebook">Facebook</SelectItem>
              <SelectItem value="instagram">Instagram</SelectItem>
              <SelectItem value="linkedin">LinkedIn</SelectItem>
              <SelectItem value="twitter">X (Twitter)</SelectItem>
              <SelectItem value="youtube">YouTube</SelectItem>
              <SelectItem value="pinterest">Pinterest</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" /> Export
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Followers</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{loading ? '—' : formatNumber(overview.total_followers)}</p>
                <p className={cn('text-xs mt-1', overview.followers_growth >= 0 ? 'text-green-600' : 'text-red-600')}>
                  {overview.followers_growth >= 0 ? '+' : ''}{overview.followers_growth.toFixed(1)}% vs last period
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
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Posts</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{loading ? '—' : overview.total_posts}</p>
              </div>
              <div className="p-3 rounded-xl bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400">
                <LineChart className="h-6 w-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Impressions</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{loading ? '—' : formatNumber(overview.total_impressions)}</p>
              </div>
              <div className="p-3 rounded-xl bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
                <Eye className="h-6 w-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Engagement Rate</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{loading ? '—' : overview.engagement_rate.toFixed(2)}%</p>
              </div>
              <div className="p-3 rounded-xl bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400">
                <TrendingUp className="h-6 w-6" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Platform Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Performance by Platform</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
            </div>
          ) : platformTotals.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {platformTotals.map((platform) => {
                const config = PLATFORM_CONFIG.find(p => p.id === platform.platform) || PLATFORM_CONFIG[0]
                const Icon = config.icon
                const engagement = (platform.likes || 0) + (platform.comments || 0) + (platform.shares || 0)
                const engagementRate = platform.impressions ? ((engagement / platform.impressions) * 100).toFixed(2) : 0

                return (
                  <div key={platform.platform} className="p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                    <div className="flex items-center gap-3 mb-4">
                      <div className={cn('p-3 rounded-xl', config.bgColor)}>
                        <Icon className={cn('h-6 w-6', config.color)} />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white">{config.name}</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{platform.posts} posts this period</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                        <p className="text-xs text-gray-500 dark:text-gray-400">Followers</p>
                        <p className="font-bold text-gray-900 dark:text-white">{formatNumber(platform.followers || 0)}</p>
                      </div>
                      <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                        <p className="text-xs text-gray-500 dark:text-gray-400">Impressions</p>
                        <p className="font-bold text-gray-900 dark:text-white">{formatNumber(platform.impressions || 0)}</p>
                      </div>
                      <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                        <p className="text-xs text-gray-500 dark:text-gray-400">Reach</p>
                        <p className="font-bold text-gray-900 dark:text-white">{formatNumber(platform.reach || 0)}</p>
                      </div>
                      <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                        <p className="text-xs text-gray-500 dark:text-gray-400">Engagement Rate</p>
                        <p className="font-bold text-gray-900 dark:text-white">{engagementRate}%</p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="text-center py-12">
              <BarChart2 className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
              <p className="text-gray-600 dark:text-gray-400">No analytics data available. Connect your social accounts and publish posts to see metrics.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Top Posts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Top Performing Posts
            <Select value={selectedPlatform} onValueChange={setSelectedPlatform}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="All Platforms" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Platforms</SelectItem>
                <SelectItem value="facebook">Facebook</SelectItem>
                <SelectItem value="instagram">Instagram</SelectItem>
                <SelectItem value="linkedin">LinkedIn</SelectItem>
                <SelectItem value="twitter">X (Twitter)</SelectItem>
                <SelectItem value="youtube">YouTube</SelectItem>
                <SelectItem value="pinterest">Pinterest</SelectItem>
              </SelectContent            </Select>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
            </div>
          ) : filteredPosts.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Post</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Platform</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Impressions</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Reach</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Likes</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Comments</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Shares</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Engagement</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPosts.slice(0, 20).map((post) => {
                    const engagement = (post.likes || 0) + (post.comments || 0) + (post.shares || 0)
                    const engagementRate = post.impressions ? ((engagement / post.impressions) * 100).toFixed(2) : 0
                    const platformConfig = PLATFORM_CONFIG.find(p => p.id === post.platform) || PLATFORM_CONFIG[0]
                    const Icon = platformConfig.icon

                    return (
                      <tr key={post.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className={cn('h-8 w-8 rounded-lg flex items-center justify-center', platformConfig.bgColor)}>
                              <Icon className={cn('h-4 w-4', platformConfig.color)} />
                            </div>
                            <p className="font-medium text-gray-900 dark:text-white max-w-xs truncate">
                              Post #{post.post_id}
                            </p>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-500 dark:text-gray-400 capitalize">{post.platform}</td>
                        <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">{formatNumber(post.impressions || 0)}</td>
                        <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">{formatNumber(post.reach || 0)}</td>
                        <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">{formatNumber(post.likes || 0)}</td>
                        <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">{formatNumber(post.comments || 0)}</td>
                        <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">{formatNumber(post.shares || 0)}</td>
                        <td className="py-3 px-4">
                          <span className={cn(
                            'px-2 py-0.5 rounded-full text-xs font-medium',
                            engagementRate >= 5 ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                            engagementRate >= 2 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                            'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400'
                          )}>
                            {engagementRate}%
                          </span>
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-500 dark:text-gray-400">
                          {post.fetched_at ? new Date(post.fetched_at).toLocaleDateString() : '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <BarChart2 className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
              <p className="text-gray-600 dark:text-gray-400">No post analytics data available for this period.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}