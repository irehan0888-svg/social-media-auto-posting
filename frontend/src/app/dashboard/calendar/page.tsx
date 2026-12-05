'use client'

import { useState, useEffect } from 'react'
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Filter,
  Facebook,
  Instagram,
  Linkedin,
  Twitter,
  Youtube,
  Pinterest,
  Clock,
  CheckCircle,
  AlertCircle,
  FileText,
  Trash2,
  Send,
  Loader2,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'

interface Post {
  id: number
  content: string
  status: string
  scheduled_at: string | null
  published_at: string | null
  platforms: string[]
  social_account_ids: number[]
  created_at: string
}

const PLATFORM_ICONS: Record<string, any> = {
  facebook: Facebook,
  instagram: Instagram,
  linkedin: Linkedin,
  twitter: Twitter,
  youtube: Youtube,
  pinterest: Pinterest,
}

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [view, setView] = useState<'month' | 'week' | 'day'>('month')
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedPlatform, setSelectedPlatform] = useState('all')

  const fetchPosts = async () => {
    try {
      const response = await fetch('/api/posts')
      const data = await response.json()
      if (response.ok) {
        setPosts(data)
      }
    } catch (err) {
      console.error('Failed to fetch posts:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPosts()
  }, [])

  const handlePublishNow = async (postId: number) => {
    try {
      const response = await fetch(`/api/posts/${postId}/publish`, {
        method: 'POST',
      })
      if (!response.ok) {
        throw new Error('Failed to trigger publish')
      }
      alert('Publishing task triggered successfully!')
      fetchPosts()
    } catch (err: any) {
      alert(err.message)
    }
  }

  const handleDelete = async (postId: number) => {
    if (!confirm('Are you sure you want to delete this post?')) return

    try {
      const response = await fetch(`/api/posts/${postId}`, {
        method: 'DELETE',
      })
      if (!response.ok) {
        throw new Error('Failed to delete post')
      }
      fetchPosts()
    } catch (err: any) {
      alert(err.message)
    }
  }

  // Days in month calculation
  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const firstDayOfMonth = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1))
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1))

  const filteredPosts = posts.filter(post => {
    if (selectedPlatform === 'all') return true
    return post.platforms.includes(selectedPlatform)
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Content Calendar</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage, schedule, and view your social media publishing pipeline
          </p>
        </div>
        <div className="flex items-center gap-2">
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
            </SelectContent>
          </Select>
          <Button onClick={() => window.location.href = '/dashboard/content'}>
            <Plus className="h-4 w-4 mr-2" /> New Post
          </Button>
        </div>
      </div>

      {/* Calendar Navigation & View Toggles */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between py-4">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              {monthNames[month]} {year}
            </h2>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="icon" onClick={prevMonth}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())}>
                Today
              </Button>
              <Button variant="outline" size="icon" onClick={nextMonth}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg">
            <button
              onClick={() => setView('month')}
              className={cn(
                'px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
                view === 'month' ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm' : 'text-gray-600 dark:text-gray-400'
              )}
            >
              Month
            </button>
            <button
              onClick={() => setView('week')}
              className={cn(
                'px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
                view === 'week' ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm' : 'text-gray-600 dark:text-gray-400'
              )}
            >
              Week
            </button>
            <button
              onClick={() => setView('day')}
              className={cn(
                'px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
                view === 'day' ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm' : 'text-gray-600 dark:text-gray-400'
              )}
            >
              Day
            </button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-20 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary-600 mx-auto mb-4" />
              <p className="text-gray-600 dark:text-gray-400">Loading calendar...</p>
            </div>
          ) : view === 'month' ? (
            <div>
              {/* Weekday headers */}
              <div className="grid grid-cols-7 gap-px mb-2 text-center font-semibold text-sm text-gray-500 dark:text-gray-400">
                <div>Sun</div>
                <div>Mon</div>
                <div>Tue</div>
                <div>Wed</div>
                <div>Thu</div>
                <div>Fri</div>
                <div>Sat</div>
              </div>

              {/* Month Grid */}
              <div className="grid grid-cols-7 gap-2">
                {/* Empty cells for offset */}
                {Array.from({ length: firstDayOfMonth }).map((_, index) => (
                  <div key={`empty-${index}`} className="min-h-[120px] bg-gray-50/50 dark:bg-gray-800/20 rounded-xl border border-dashed border-gray-200 dark:border-gray-800 opacity-40" />
                ))}

                {/* Days of month */}
                {Array.from({ length: daysInMonth }).map((_, index) => {
                  const dayNum = index + 1
                  const dayDate = new Date(year, month, dayNum)
                  const dayPosts = filteredPosts.filter(post => {
                    if (!post.scheduled_at) return false
                    const pDate = new Date(post.scheduled_at)
                    return (
                      pDate.getDate() === dayNum &&
                      pDate.getMonth() === month &&
                      pDate.getFullYear() === year
                    )
                  })

                  const isToday =
                    new Date().getDate() === dayNum &&
                    new Date().getMonth() === month &&
                    new Date().getFullYear() === year

                  return (
                    <div
                      key={dayNum}
                      className={cn(
                        'min-h-[120px] p-2 rounded-xl border bg-white dark:bg-gray-800 flex flex-col',
                        isToday ? 'border-primary-500 ring-2 ring-primary-500/20' : 'border-gray-200 dark:border-gray-700'
                      )}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className={cn(
                          'text-sm font-semibold h-6 w-6 rounded-full flex items-center justify-center',
                          isToday ? 'bg-primary-600 text-white' : 'text-gray-700 dark:text-gray-300'
                        )}>
                          {dayNum}
                        </span>
                        {dayPosts.length > 0 && (
                          <span className="text-xs px-1.5 py-0.5 rounded bg-primary-100 dark:bg-primary-900/40 text-primary-600 dark:text-primary-400 font-medium">
                            {dayPosts.length}
                          </span>
                        )}
                      </div>

                      <div className="flex-1 space-y-1 overflow-y-auto max-h-[100px]">
                        {dayPosts.map((post) => (
                          <div
                            key={post.id}
                            className="p-1.5 rounded bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 text-xs space-y-1 group relative"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1">
                                {post.platforms.map(p => {
                                  const Icon = PLATFORM_ICONS[p] || FileText
                                  return <Icon key={p} className="h-3 w-3 text-primary-600 dark:text-primary-400" />
                                })}
                              </div>
                              <span className={cn(
                                'px-1 rounded text-[10px] font-medium',
                                post.status === 'published' ? 'bg-green-100 text-green-700' :
                                post.status === 'scheduled' ? 'bg-purple-100 text-purple-700' :
                                'bg-gray-100 text-gray-700'
                              )}>
                                {post.status}
                              </span>
                            </div>
                            <p className="font-medium text-gray-900 dark:text-white truncate">{post.content}</p>

                            <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-end gap-1 pt-1">
                              {post.status !== 'published' && (
                                <button
                                  onClick={() => handlePublishNow(post.id)}
                                  title="Publish Now"
                                  className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-600 text-green-600"
                                >
                                  <Send className="h-3 w-3" />
                                </button>
                              )}
                              <button
                                onClick={() => handleDelete(post.id)}
                                title="Delete"
                                className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-600 text-red-600"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-gray-500">
              <p>Weekly and Daily views coming soon! Use Month view for full pipeline management.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* All Posts List */}
      <Card>
        <CardHeader>
          <CardTitle>All Posts Pipeline ({filteredPosts.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {filteredPosts.map((post) => (
              <div
                key={post.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 gap-4"
              >
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      {post.platforms.map(p => {
                        const Icon = PLATFORM_ICONS[p] || FileText
                        return <Icon key={p} className="h-4 w-4 text-primary-600 dark:text-primary-400" />
                      })}
                    </div>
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
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{post.content}</p>
                </div>

                <div className="flex items-center gap-2">
                  {post.status !== 'published' && (
                    <Button variant="outline" size="sm" onClick={() => handlePublishNow(post.id)}>
                      <Send className="h-4 w-4 mr-2" /> Publish Now
                    </Button>
                  )}
                  <Button variant="ghost" size="icon" className="text-red-600 hover:text-red-700" onClick={() => handleDelete(post.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
            {filteredPosts.length === 0 && (
              <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                <FileText className="h-12 w-12 mx-auto mb-3 text-gray-300 dark:text-gray-600" />
                <p>No posts found in pipeline.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}