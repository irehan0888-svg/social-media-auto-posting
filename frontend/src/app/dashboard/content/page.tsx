'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Facebook,
  Instagram,
  Linkedin,
  Twitter,
  Youtube,
  Pinterest,
  Sparkles,
  RotateCcw,
  Copy,
  Download,
  Loader2,
  AlertCircle,
  Zap,
  PenTool,
  Hash,
  Type,
  Image,
  Video,
  Calendar,
  Target,
  Palette,
  Globe,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

const CONTENT_TYPES = [
  { id: 'facebook_post', name: 'Facebook Post', icon: Facebook, color: 'text-blue-600', platform: 'facebook' },
  { id: 'instagram_caption', name: 'Instagram Caption', icon: Instagram, color: 'text-pink-600', platform: 'instagram' },
  { id: 'instagram_reels', name: 'Instagram Reels', icon: Video, color: 'text-purple-600', platform: 'instagram' },
  { id: 'linkedin_post', name: 'LinkedIn Post', icon: Linkedin, color: 'text-blue-700', platform: 'linkedin' },
  { id: 'x_post', name: 'X (Twitter) Post', icon: Twitter, color: 'text-gray-600', platform: 'x' },
  { id: 'pinterest_description', name: 'Pinterest Description', icon: Pinterest, color: 'text-red-600', platform: 'pinterest' },
  { id: 'youtube_title', name: 'YouTube Title', icon: Youtube, color: 'text-red-700', platform: 'youtube' },
  { id: 'youtube_description', name: 'YouTube Description', icon: Youtube, color: 'text-red-700', platform: 'youtube' },
  { id: 'product_description', name: 'Product Description', icon: Box, color: 'text-green-600', platform: 'general' },
  { id: 'marketing_ad', name: 'Marketing Ad', icon: Zap, color: 'text-orange-600', platform: 'general' },
  { id: 'promotional_campaign', name: 'Promotional Campaign', icon: Target, color: 'text-purple-600', platform: 'general' },
  { id: 'business_content', name: 'Business Content', icon: PenTool, color: 'text-indigo-600', platform: 'general' },
  { id: 'hashtags', name: 'Hashtag Generator', icon: Hash, color: 'text-teal-600', platform: 'general' },
  { id: 'headlines', name: 'Headline Writer', icon: Type, color: 'text-cyan-600', platform: 'general' },
  { id: 'hooks', name: 'Hook Generator', icon: Sparkles, color: 'text-amber-600', platform: 'general' },
  { id: 'calls_to_action', name: 'CTA Writer', icon: Zap, color: 'text-rose-600', platform: 'general' },
  { id: 'video_script', name: 'Video Script', icon: Video, color: 'text-violet-600', platform: 'general' },
  { id: 'content_calendar', name: 'Content Calendar', icon: Calendar, color: 'text-emerald-600', platform: 'general' },
]

const TONES = [
  'professional', 'casual', 'friendly', 'authoritative', 'playful',
  'inspirational', 'educational', 'promotional', 'conversational', 'minimalist'
]

const LANGUAGES = [
  'English', 'Urdu', 'Roman Urdu', 'Spanish', 'French', 'German',
  'Arabic', 'Hindi', 'Portuguese', 'Italian', 'Japanese', 'Korean'
]

const PLATFORMS = [
  'facebook', 'instagram', 'linkedin', 'x', 'pinterest', 'youtube', 'general'
]

const LENGTHS = ['short', 'medium', 'long']

const PROVIDERS = [
  { id: 'openai', name: 'OpenAI GPT-4' },
  { id: 'anthropic', name: 'Anthropic Claude' },
]

export default function ContentStudioPage() {
  const [selectedType, setSelectedType] = useState('facebook_post')
  const [prompt, setPrompt] = useState('')
  const [brandId, setBrandId] = useState('')
  const [tone, setTone] = useState('professional')
  const [language, setLanguage] = useState('English')
  const [platform, setPlatform] = useState('facebook')
  const [length, setLength] = useState('medium')
  const [provider, setProvider] = useState('openai')
  const [temperature, setTemperature] = useState(0.7)
  const [generatedContent, setGeneratedContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('generate')

  // Scheduling states
  const [scheduleMode, setScheduleMode] = useState<'draft' | 'immediate' | 'scheduled'>('draft')
  const [scheduledAt, setScheduledAt] = useState('')
  const [selectedAccountIds, setSelectedAccountIds] = useState<number[]>([])
  const [mediaFileIds, setMediaFileIds] = useState<number[]>([])

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('Please enter a prompt')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          content_type: selectedType,
          brand_id: brandId || undefined,
          tone,
          language,
          platform,
          length,
          provider,
          temperature,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Generation failed')
      }

      setGeneratedContent(data.content)
      setActiveTab('result')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleRewrite = async (instruction: string) => {
    if (!generatedContent.trim()) return

    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/ai/rewrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: generatedContent,
          instruction,
          provider,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Rewrite failed')
      }

      setGeneratedContent(data.content)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedContent)
  }

  const saveAsDraft = async () => {
    if (!generatedContent.trim()) return
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: generatedContent,
          platforms: [platform],
          social_account_ids: selectedAccountIds,
          brand_id: brandId || undefined,
          media_file_ids: mediaFileIds,
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.detail || 'Failed to save draft')
      alert('Draft saved successfully!')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const publishNow = async () => {
    if (!generatedContent.trim()) return
    setLoading(true)
    setError('')
    try {
      // First create the post
      const createRes = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: generatedContent,
          platforms: [platform],
          social_account_ids: selectedAccountIds,
          brand_id: brandId || undefined,
          media_file_ids: mediaFileIds,
        }),
      })
      const postData = await createRes.json()
      if (!createRes.ok) throw new Error(postData.detail || 'Failed to create post')

      // Then trigger publish
      const publishRes = await fetch(`/api/posts/${postData.id}/publish`, { method: 'POST' })
      if (!publishRes.ok) throw new Error('Failed to trigger publish')

      alert('Publishing started! Check the Calendar for status.')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const schedulePost = async () => {
    if (!generatedContent.trim() || !scheduledAt) return
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: generatedContent,
          platforms: [platform],
          social_account_ids: selectedAccountIds,
          brand_id: brandId || undefined,
          media_file_ids: mediaFileIds,
          scheduled_at: scheduledAt,
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.detail || 'Failed to schedule post')
      alert('Post scheduled successfully!')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const selectedContentType = CONTENT_TYPES.find(t => t.id === selectedType)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">AI Content Studio</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Generate high-quality social media content with AI
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <Zap className="h-4 w-4 mr-2" /> Saved Prompts
          </Button>
          <Button variant="outline" size="sm">
            <Sparkles className="h-4 w-4 mr-2" /> Templates
          </Button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Panel - Controls */}
        <div className="lg:col-span-1 space-y-4">
          {/* Content Type Selector */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Content Type</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-2 max-h-96 overflow-y-auto">
                {CONTENT_TYPES.map((type) => (
                  <button
                    key={type.id}
                    onClick={() => setSelectedType(type.id)}
                    className={cn(
                      'p-3 rounded-lg border-2 text-left transition-all',
                      selectedType === type.id
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                        : 'border-gray-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-700'
                    )}
                  >
                    <div className={cn('h-8 w-8 rounded-lg flex items-center justify-center mb-2', `${type.color} bg-current/10`)}>
                      <type.icon className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{type.name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">{type.platform}</p>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Brand Voice</Label>
                <Select value={brandId} onValueChange={setBrandId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a brand (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">None - General</SelectItem>
                    {/* Brands would be loaded from API */}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Tone</Label>
                <Select value={tone} onValueChange={setTone}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select tone" />
                  </SelectTrigger>
                  <SelectContent>
                    {TONES.map(t => <SelectItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Language</Label>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select language" />
                  </SelectTrigger>
                  <SelectContent>
                    {LANGUAGES.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Platform</Label>
                <Select value={platform} onValueChange={setPlatform}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select platform" />
                  </SelectTrigger>
                  <SelectContent>
                    {PLATFORMS.map(p => <SelectItem key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              {/* Scheduling & Accounts */}
              <div>
                <Label>Schedule Mode</Label>
                <Select value={scheduleMode} onValueChange={setScheduleMode}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select schedule mode" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Save as Draft</SelectItem>
                    <SelectItem value="immediate">Publish Immediately</SelectItem>
                    <SelectItem value="scheduled">Schedule for Later</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {scheduleMode === 'scheduled' && (
                <div>
                  <Label>Schedule Date & Time</Label>
                  <Input
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                  />
                </div>
              )}

              <div>
                <Label>Social Accounts to Publish To</Label>
                <Select
                  value={selectedAccountIds.join(',')}
                  onValueChange={(v) => setSelectedAccountIds(v ? v.split(',').map(Number) : [])}
                  multiple
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select accounts..." />
                  </SelectTrigger>
                  <SelectContent>
                    {/* Accounts loaded from API */}
                    <SelectItem value="1">Facebook Page - My Business</SelectItem>
                    <SelectItem value="2">Instagram - @mybrand</SelectItem>
                    <SelectItem value="3">LinkedIn - My Company</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Length</Label>
                <Select value={length} onValueChange={setLength}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select length" />
                  </SelectTrigger>
                  <SelectContent>
                    {LENGTHS.map(l => <SelectItem key={l} value={l}>{l.charAt(0).toUpperCase() + l.slice(1)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>AI Provider</Label>
                <Select value={provider} onValueChange={setProvider}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select provider" />
                  </SelectTrigger>
                  <SelectContent>
                    {PROVIDERS.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Creativity: {temperature}</Label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-primary-600"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Panel - Input & Output */}
        <div className="lg:col-span-2 space-y-4">
          {/* Prompt Input */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Your Prompt</CardTitle>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => setPrompt('')}>
                  <RotateCcw className="h-4 w-4" /> Clear
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                placeholder="Describe what you want to create... e.g., 'Announce our new product launch with excitement and urgency'"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={4}
                className="min-h-[120px]"
              />

              {/* Quick Prompt Templates */}
              <div>
                <Label className="text-sm font-medium">Quick Templates</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {[
                    'Announce a new product launch',
                    'Share a customer success story',
                    'Create educational content about our industry',
                    'Promote a limited-time offer',
                    'Share behind-the-scenes content',
                    'Ask an engaging question',
                  ].map((template) => (
                    <Button
                      key={template}
                      variant="outline"
                      size="sm"
                      onClick={() => setPrompt(template)}
                      className="whitespace-nowrap"
                    >
                      {template}
                    </Button>
                  ))}
                </div>
              </div>

              <Button
                onClick={handleGenerate}
                disabled={loading || !prompt.trim()}
                className="w-full py-3 text-lg"
                size="lg"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin mr-2" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-5 w-5 mr-2" />
                    Generate Content
                  </>
                )}
              </Button>

              {error && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  {error}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Result Tabs */}
          <Card>
            <CardHeader>
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="generate">Generate</TabsTrigger>
                  <TabsTrigger value="refine">Refine</TabsTrigger>
                  <TabsTrigger value="result">Result</TabsTrigger>
                </TabsList>
              </Tabs>
            </CardHeader>
            <CardContent>
              {activeTab === 'refine' && (
                <div className="space-y-4">
                  <Textarea
                    placeholder="Enter rewrite instruction... e.g., 'Make it more engaging', 'Shorten to 100 words', 'Translate to Spanish'"
                    rows={3}
                    className="min-h-[80px]"
                  />
                  <div className="flex gap-2">
                    <Button
                      onClick={() => handleRewrite('Make it more engaging and conversational')}
                      variant="outline"
                    >
                      <Sparkles className="h-4 w-4 mr-2" /> Improve
                    </Button>
                    <Button
                      onClick={() => handleRewrite('Shorten this to under 100 words')}
                      variant="outline"
                    >
                      <Type className="h-4 w-4 mr-2" /> Shorten
                    </Button>
                    <Button
                      onClick={() => handleRewrite('Expand this with more details and examples')}
                      variant="outline"
                    >
                      <Type className="h-4 w-4 mr-2" /> Expand
                    </Button>
                    <Button
                      onClick={() => handleRewrite(`Translate to ${language}`)}
                      variant="outline"
                    >
                      <Globe className="h-4 w-4 mr-2" /> Translate
                    </Button>
                    <Button
                      onClick={() => handleRewrite('Rewrite with a different angle')}
                      variant="outline"
                    >
                      <RotateCcw className="h-4 w-4 mr-2" /> Regenerate
                    </Button>
                  </div>
                </div>
              )}

              {activeTab === 'result' && generatedContent && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium text-gray-900 dark:text-white">Generated Content</h3>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={copyToClipboard}>
                        <Copy className="h-4 w-4 mr-1" /> Copy
                      </Button>
                      <Button variant="ghost" size="sm">
                        <Download className="h-4 w-4 mr-1" /> Save
                      </Button>
                    </div>
                  </div>
                  <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 min-h-[200px] whitespace-pre-wrap font-medium text-gray-900 dark:text-white">
                    {generatedContent}
                  </div>

                  {/* Schedule / Publish Section */}
                  <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                    <h4 className="font-medium text-gray-900 dark:text-white mb-3">Publish or Schedule</h4>

                    {scheduleMode === 'draft' && (
                      <div className="space-y-3">
                        <p className="text-sm text-gray-500 dark:text-gray-400">Content will be saved as draft. You can schedule it later from the Calendar.</p>
                        <Button
                          onClick={() => saveAsDraft()}
                          className="w-full"
                        >
                          <Save className="h-4 w-4 mr-2" /> Save as Draft
                        </Button>
                      </div>
                    )}

                    {scheduleMode === 'immediate' && (
                      <div className="space-y-3">
                        <p className="text-sm text-gray-500 dark:text-gray-400">This will publish immediately to selected accounts.</p>
                        <Button
                          onClick={() => publishNow()}
                          className="w-full"
                        >
                          <Send className="h-4 w-4 mr-2" /> Publish Now
                        </Button>
                      </div>
                    )}

                    {scheduleMode === 'scheduled' && (
                      <div className="space-y-3">
                        <p className="text-sm text-gray-500 dark:text-gray-400">Post will be automatically published at the scheduled time.</p>
                        <Input
                          type="datetime-local"
                          value={scheduledAt}
                          onChange={(e) => setScheduledAt(e.target.value)}
                          className="mb-2"
                        />
                        <Button
                          onClick={() => schedulePost()}
                          className="w-full"
                        >
                          <Calendar className="h-4 w-4 mr-2" /> Schedule Post
                        </Button>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => handleRewrite('Make it more engaging')}>
                      <Sparkles className="h-4 w-4 mr-2" /> Improve
                    </Button>
                    <Button variant="outline" onClick={() => handleRewrite('Shorten this')}>
                      <Type className="h-4 w-4 mr-2" /> Shorten
                    </Button>
                    <Button variant="outline" onClick={() => handleRewrite('Expand with more details')}>
                      <Type className="h-4 w-4 mr-2" /> Expand
                    </Button>
                    <Button variant="outline" onClick={() => handleRewrite(`Translate to ${language}`)}>
                      <Globe className="h-4 w-4 mr-2" /> Translate
                    </Button>
                    <Button variant="outline" onClick={() => handleRewrite('Rewrite with different angle')}>
                      <RotateCcw className="h-4 w-4 mr-2" /> Regenerate
                    </Button>
                  </div>
                </div>
              )}

              {!generatedContent && activeTab === 'result' && (
                <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                  <Sparkles className="h-12 w-12 mx-auto mb-4 text-gray-300 dark:text-gray-600" />
                  <p>Generate content to see results here</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

import { Box, Calendar, Save } from 'lucide-react'