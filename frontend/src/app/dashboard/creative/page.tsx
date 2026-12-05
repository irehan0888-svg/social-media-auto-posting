'use client'

import { useState } from 'react'
import {
  Image,
  Sparkles,
  Download,
  Copy,
  Loader2,
  AlertCircle,
  Palette,
  Layers,
  Square,
  RectangleVertical,
  RectangleHorizontal,
  Settings,
  Plus,
  Trash2,
  Eye,
  Grid,
  List,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

const STYLES = [
  { id: 'vivid', name: 'Vivid', description: 'Hyper-real and dramatic' },
  { id: 'natural', name: 'Natural', description: 'More natural, less stylized' },
]

const QUALITIES = [
  { id: 'standard', name: 'Standard' },
  { id: 'hd', name: 'HD (Higher quality)' },
]

const ASPECT_RATIOS = [
  { id: '1:1', name: 'Square (1:1)', icon: Square, platforms: ['instagram_post', 'facebook_post', 'linkedin_post'] },
  { id: '4:5', name: 'Portrait (4:5)', icon: RectangleVertical, platforms: ['instagram_post', 'linkedin_post'] },
  { id: '9:16', name: 'Story/Reels (9:16)', icon: RectangleVertical, platforms: ['instagram_story', 'instagram_reels', 'facebook_story', 'linkedin_story'] },
  { id: '16:9', name: 'Landscape (16:9)', icon: RectangleHorizontal, platforms: ['x_post', 'youtube_thumbnail', 'facebook_post'] },
  { id: '3:4', name: 'Pinterest (3:4)', icon: RectangleVertical, platforms: ['pinterest_pin'] },
]

const PLATFORMS = [
  { id: 'instagram_post', name: 'Instagram Post', icon: Image, dimensions: '1080x1080' },
  { id: 'instagram_story', name: 'Instagram Story', icon: Image, dimensions: '1080x1920' },
  { id: 'instagram_reels', name: 'Instagram Reels Cover', icon: Image, dimensions: '1080x1920' },
  { id: 'facebook_post', name: 'Facebook Post', icon: Image, dimensions: '1200x630' },
  { id: 'facebook_story', name: 'Facebook Story', icon: Image, dimensions: '1080x1920' },
  { id: 'linkedin_post', name: 'LinkedIn Post', icon: Image, dimensions: '1200x627' },
  { id: 'linkedin_story', name: 'LinkedIn Story', icon: Image, dimensions: '1080x1920' },
  { id: 'x_post', name: 'X (Twitter) Post', icon: Image, dimensions: '1600x900' },
  { id: 'pinterest_pin', name: 'Pinterest Pin', icon: Image, dimensions: '1000x1500' },
  { id: 'youtube_thumbnail', name: 'YouTube Thumbnail', icon: Image, dimensions: '1280x720' },
  { id: 'youtube_banner', name: 'YouTube Banner', icon: Image, dimensions: '2560x1440' },
]

const PROMPT_TEMPLATES = [
  'Professional product photo of {product}, clean white background, studio lighting',
  'Modern minimalist social media graphic for {topic}, brand colors, clean typography',
  'Lifestyle photo of {scene}, natural lighting, authentic and relatable',
  'Eye-catching promotional banner for {offer}, vibrant colors, clear call-to-action',
  'Educational infographic about {topic}, clean design, easy to read',
  'Behind-the-scenes style photo of {activity}, candid and authentic',
  'Inspirational quote graphic with {theme}, beautiful typography, aesthetic background',
  'Before/after transformation for {service}, professional split layout',
]

export default function CreativeStudioPage() {
  const [activeTab, setActiveTab] = useState('generate')
  const [prompt, setPrompt] = useState('')
  const [brandId, setBrandId] = useState('')
  const [platform, setPlatform] = useState('instagram_post')
  const [aspectRatio, setAspectRatio] = useState('1:1')
  const [style, setStyle] = useState('vivid')
  const [quality, setQuality] = useState('standard')
  const [generatedImages, setGeneratedImages] = useState<Array<{id: number, url: string, revised_prompt?: string}>>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  const selectedPlatform = PLATFORMS.find(p => p.id === platform)
  const platformDimensions = selectedPlatform?.dimensions || '1024x1024'

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('Please enter a prompt')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/creative/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          brand_id: brandId || undefined,
          platform,
          aspect_ratio: aspectRatio,
          style,
          quality,
          n: 1,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Generation failed')
      }

      setGeneratedImages(data.images)
      setActiveTab('gallery')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const applyTemplate = (template: string) => {
    setPrompt(template.replace('{product}', 'our new product').replace('{topic}', 'our service').replace('{scene}', 'our workspace').replace('{offer}', 'limited offer').replace('{activity}', 'content creation').replace('{theme}', 'growth mindset').replace('{service}', 'our service'))
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Creative Studio</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Generate stunning AI images for your social media content
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <Layers className="h-4 w-4 mr-2" /> My Templates
          </Button>
          <Button variant="outline" size="sm">
            <Palette className="h-4 w-4 mr-2" /> Brand Kit
          </Button>
          <Button variant="outline" size="sm">
            <Settings className="h-4 w-4 mr-2" /> Settings
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="generate">
            <Sparkles className="h-4 w-4 mr-2" /> Generate
          </TabsTrigger>
          <TabsTrigger value="gallery">
            <Grid className="h-4 w-4 mr-2" /> Gallery
          </TabsTrigger>
          <TabsTrigger value="templates">
            <Layers className="h-4 w-4 mr-2" /> Templates
          </TabsTrigger>
        </TabsList>

        {/* Generate Tab */}
        <TabsContent value="generate" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Panel - Controls */}
            <div className="lg:col-span-1 space-y-4">
              {/* Prompt Input */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Describe Your Image</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Textarea
                    placeholder="Describe the image you want to create..."
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    rows={4}
                  />

                  {/* Prompt Templates */}
                  <div>
                    <Label className="text-sm font-medium">Prompt Templates</Label>
                    <div className="space-y-2 mt-2 max-h-60 overflow-y-auto">
                      {PROMPT_TEMPLATES.map((template, i) => (
                        <Button
                          key={i}
                          variant="ghost"
                          size="sm"
                          className="w-full justify-start text-left p-2 hover:bg-gray-100 dark:hover:bg-gray-800"
                          onClick={() => applyTemplate(template)}
                        >
                          <span className="text-xs text-gray-600 dark:text-gray-400">{template}</span>
                        </Button>
                      ))}
                    </div>
                  </div>

                  <Button
                    onClick={handleGenerate}
                    disabled={loading || !prompt.trim()}
                    className="w-full py-3"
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
                        Generate Image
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

              {/* Settings */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label>Brand</Label>
                    <Select value={brandId} onValueChange={setBrandId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select brand (optional)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">None</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Platform Preset</Label>
                    <Select value={platform} onValueChange={setPlatform}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select platform" />
                      </SelectTrigger>
                      <SelectContent>
                        {PLATFORMS.map(p => (
                          <SelectItem key={p.id} value={p.id}>
                            <div className="flex items-center gap-2">
                              <p className="font-medium">{p.name}</p>
                              <p className="text-xs text-gray-500">{p.dimensions}</p>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Aspect Ratio</Label>
                    <div className="grid grid-cols-2 gap-2">
                      {ASPECT_RATIOS.map(ratio => (
                        <button
                          key={ratio.id}
                          onClick={() => setAspectRatio(ratio.id)}
                          className={cn(
                            'p-3 rounded-lg border-2 text-center transition-all',
                            aspectRatio === ratio.id
                              ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                              : 'border-gray-200 dark:border-gray-700 hover:border-primary-300'
                          )}
                        >
                          <ratio.icon className="h-5 w-5 mx-auto mb-1 text-gray-600 dark:text-gray-400" />
                          <p className="text-xs font-medium">{ratio.name}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <Label>Style</Label>
                    <Select value={style} onValueChange={setStyle}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select style" />
                      </SelectTrigger>
                      <SelectContent>
                        {STYLES.map(s => (
                          <SelectItem key={s.id} value={s.id}>
                            <div>
                              <p className="font-medium">{s.name}</p>
                              <p className="text-xs text-gray-500">{s.description}</p>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Quality</Label>
                    <Select value={quality} onValueChange={setQuality}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select quality" />
                      </SelectTrigger>
                      <SelectContent>
                        {QUALITIES.map(q => <SelectItem key={q.id} value={q.id}>{q.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">Output Dimensions</p>
                    <p className="text-lg font-mono text-primary-600 dark:text-primary-400">{platformDimensions}</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Panel - Preview */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>Preview</CardTitle>
                </CardHeader>
                <CardContent>
                  {generatedImages.length > 0 ? (
                    <div className="space-y-4">
                      {generatedImages.map((img, index) => (
                        <div key={index} className="relative group">
                          <div className="aspect-square rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800">
                            <img
                              src={img.url}
                              alt={`Generated image ${index + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="absolute bottom-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button variant="default" size="icon" className="bg-white/90 dark:bg-gray-800/90">
                              <Copy className="h-4 w-4" />
                            </Button>
                            <Button variant="default" size="icon" className="bg-white/90 dark:bg-gray-800/90">
                              <Download className="h-4 w-4" />
                            </Button>
                          </div>
                          {img.revised_prompt && (
                            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                              Revised: {img.revised_prompt}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="aspect-square rounded-xl bg-gray-50 dark:bg-gray-800 border-2 border-dashed border-gray-300 dark:border-gray-700 flex flex-col items-center justify-center">
                      <Image className="h-16 w-16 text-gray-300 dark:text-gray-600 mb-4" />
                      <p className="text-gray-600 dark:text-gray-400 text-center px-8">
                        Your generated images will appear here. Enter a prompt and click "Generate Image" to create.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* Gallery Tab */}
        <TabsContent value="gallery" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Generated Images</h2>
            <div className="flex items-center gap-2">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'outline'}
                size="icon"
                onClick={() => setViewMode('grid')}
              >
                <Grid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'outline'}
                size="icon"
                onClick={() => setViewMode('list')}
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {generatedImages.length > 0 ? (
            <div className={cn(
              viewMode === 'grid'
                ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'
                : 'space-y-4'
            )}>
              {generatedImages.map((img, index) => (
                <Card key={index} className="overflow-hidden">
                  <div className="aspect-square relative">
                    <img
                      src={img.url}
                      alt={`Generated image ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <Button variant="default" size="icon" className="bg-white/90">
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button variant="default" size="icon" className="bg-white/90">
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button variant="default" size="icon" className="bg-white/90 text-red-600 hover:text-red-700">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <CardContent className="p-3">
                    <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-1">
                      {img.revised_prompt || prompt}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="py-12 text-center">
                <Image className="h-16 w-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <p className="text-gray-600 dark:text-gray-400">No generated images yet. Go to the Generate tab to create some!</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Templates Tab */}
        <TabsContent value="templates" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Design Templates</h2>
            <Button>
              <Plus className="h-4 w-4 mr-2" /> Create Template
            </Button>
          </div>

          <Card>
            <CardContent className="py-12 text-center">
              <Layers className="h-16 w-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
              <p className="text-gray-600 dark:text-gray-400 mb-4">Design templates coming soon!</p>
              <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md mx-auto">
                Create reusable design templates with your brand colors, logos, and layouts. Use them to quickly generate consistent social media graphics.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}