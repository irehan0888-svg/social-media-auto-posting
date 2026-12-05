'use client'

import { useState, useEffect } from 'react'
import {
  Plus,
  Zap,
  Clock,
  Play,
  Trash2,
  Edit2,
  ChevronDown,
  ChevronUp,
  Workflow,
  ExternalLink,
  Calendar,
  Activity,
  Settings,
  CheckCircle,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

interface Workflow {
  id: number
  name: string
  description: string | null
  trigger_type: string
  trigger_config: Record<string, any>
  workflow_data: Record<string, any>
  is_active: boolean
  last_run_at: string | null
  next_run_at: string | null
  run_count: number
  created_at: string
}

interface Execution {
  id: number
  status: string
  trigger_data: Record<string, any>
  result_data: Record<string, any> | null
  error_message: string | null
  started_at: string
  completed_at: string | null
}

const TRIGGER_TYPES = [
  { id: 'schedule', name: 'Schedule (Cron)', icon: Calendar, description: 'Run at specific times' },
  { id: 'webhook', name: 'Webhook', icon: ExternalLink, description: 'Trigger via HTTP request' },
  { id: 'social_event', name: 'Social Event', icon: Activity, description: 'Trigger on social media events' },
  { id: 'manual', name: 'Manual', icon: Settings, description: 'Run on demand' },
]

export default function AutomationPage() {
  const [workflows, setWorkflows] = useState<Workflow[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingWorkflow, setEditingWorkflow] = useState<Workflow | null>(null)
  const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow | null>(null)
  const [executions, setExecutions] = useState<Execution[]>([])
  const [showExecutions, setShowExecutions] = useState(false)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    trigger_type: 'schedule',
    trigger_config: { cron: '0 9 * * *' }, // Daily at 9 AM
    workflow_data: { nodes: [], edges: [] },
    brand_id: null,
  })

  const fetchWorkflows = async () => {
    try {
      const response = await fetch('/api/automation/workflows')
      const data = await response.json()
      if (response.ok) setWorkflows(data)
    } catch (err) {
      console.error('Failed to fetch workflows:', err)
    } finally {
      setLoading(false)
    }
  }

  const fetchExecutions = async (workflowId: number) => {
    try {
      const response = await fetch(`/api/automation/workflows/${workflowId}/executions`)
      const data = await response.json()
      if (response.ok) setExecutions(data.executions)
    } catch (err) {
      console.error('Failed to fetch executions:', err)
    }
  }

  useEffect(() => {
    fetchWorkflows()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    try {
      const url = editingWorkflow ? `/api/automation/workflows/${editingWorkflow.id}` : '/api/automation/workflows'
      const method = editingWorkflow ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Operation failed')
      }

      fetchWorkflows()
      setShowModal(false)
      setEditingWorkflow(null)
      resetForm()
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleEdit = (workflow: Workflow) => {
    setEditingWorkflow(workflow)
    setFormData({
      name: workflow.name,
      description: workflow.description || '',
      trigger_type: workflow.trigger_type,
      trigger_config: workflow.trigger_config,
      workflow_data: workflow.workflow_data,
      brand_id: null,
    })
    setShowModal(true)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this workflow?')) return

    try {
      const response = await fetch(`/api/automation/workflows/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete')
      fetchWorkflows()
    } catch (err) {
      console.error('Delete failed:', err)
    }
  }

  const handleExecute = async (id: number) => {
    try {
      const response = await fetch(`/api/automation/workflows/${id}/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })

      const data = await response.json()
      if (!response.ok) throw new Error(data.detail || 'Execution failed')
      alert('Workflow execution started!')
    } catch (err: any) {
      alert(err.message)
    }
  }

  const handleViewExecutions = (workflow: Workflow) => {
    setSelectedWorkflow(workflow)
    setShowExecutions(true)
    fetchExecutions(workflow.id)
  }

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      trigger_type: 'schedule',
      trigger_config: { cron: '0 9 * * *' },
      workflow_data: { nodes: [], edges: [] },
      brand_id: null,
    })
  }

  const openCreateModal = () => {
    setEditingWorkflow(null)
    resetForm()
    setShowModal(true)
  }

  const getTriggerIcon = (type: string) => {
    const t = TRIGGER_TYPES.find(tt => tt.id === type)
    return t ? t.icon : Workflow
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Automation Builder</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Create automated workflows for social media</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-4" />
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full mb-2" />
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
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
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Automation Builder</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Create automated workflows to save time and scale your social media
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4 mr-2" /> New Workflow
        </Button>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 flex items-center gap-2">
          <AlertCircle className="h-5 w-5" />
          {error}
        </div>
      )}

      {/* Workflows Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {workflows.length === 0 ? (
          <div className="col-span-full">
            <Card>
              <CardContent className="py-16 text-center">
                <Workflow className="h-16 w-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No workflows yet</h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-md mx-auto">
                  Create automated workflows to publish content on schedule, respond to events, or run repetitive tasks automatically.
                </p>
                <Button onClick={openCreateModal}>
                  <Plus className="h-4 w-4 mr-2" /> Create Your First Workflow
                </Button>
              </CardContent>
            </Card>
          </div>
        ) : (
          workflows.map((workflow) => {
            const TriggerIcon = getTriggerIcon(workflow.trigger_type)
            const isActive = workflow.is_active

            return (
              <Card key={workflow.id} className="hover:shadow-lg transition-shadow">
                <CardHeader className="flex flex-row items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-primary-100 dark:bg-primary-900 flex items-center justify-center">
                      <TriggerIcon className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">{workflow.name}</h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">{workflow.trigger_type.replace('_', ' ')}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className={cn(
                      'px-2 py-0.5 rounded-full text-xs font-medium',
                      isActive ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                      'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400'
                    )}>
                      {isActive ? 'Active' : 'Paused'}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {workflow.description && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">{workflow.description}</p>
                  )}

                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-gray-500 dark:text-gray-400">Runs</p>
                      <p className="font-medium text-gray-900 dark:text-white">{workflow.run_count}</p>
                    </div>
                    <div>
                      <p className="text-gray-500 dark:text-gray-400">Last Run</p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {workflow.last_run_at ? new Date(workflow.last_run_at).toLocaleDateString() : 'Never'}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500 dark:text-gray-400">Next Run</p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {workflow.next_run_at ? new Date(workflow.next_run_at).toLocaleDateString() : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500 dark:text-gray-400">Created</p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {new Date(workflow.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <Button
                      variant={isActive ? 'outline' : 'default'}
                      size="sm"
                      className="flex-1"
                      onClick={() => handleExecute(workflow.id)}
                    >
                      <Play className="h-4 w-4 mr-2" /> Run Now
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleEdit(workflow)}>
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleViewExecutions(workflow)}>
                      <Clock className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-red-600 hover:text-red-700" onClick={() => handleDelete(workflow.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <CardHeader className="border-b border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <CardTitle>{editingWorkflow ? 'Edit Workflow' : 'Create New Workflow'}</CardTitle>
                <button onClick={() => { setShowModal(false); setEditingWorkflow(null); resetForm(); }} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                  <ChevronDown className="h-6 w-6" />
                </button>
              </div>
            </CardHeader>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  {error}
                </div>
              )}

              <div>
                <Label htmlFor="name">Workflow Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Daily Morning Posts"
                  required
                />
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="What does this workflow do?"
                  rows={3}
                />
              </div>

              <div>
                <Label>Trigger Type</Label>
                <Select value={formData.trigger_type} onValueChange={(v) => setFormData({ ...formData, trigger_type: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select trigger type" />
                  </SelectTrigger>
                  <SelectContent>
                    {TRIGGER_TYPES.map(t => (
                      <SelectItem key={t.id} value={t.id}>
                        <div className="flex items-center gap-2">
                          <t.icon className="h-4 w-4" />
                          <div>
                            <p className="font-medium">{t.name}</p>
                            <p className="text-xs text-gray-500">{t.description}</p>
                          </div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {formData.trigger_type === 'schedule' && (
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                  <Label htmlFor="cron">Cron Expression</Label>
                  <Input
                    id="cron"
                    value={formData.trigger_config.cron}
                    onChange={(e) => setFormData({ ...formData, trigger_config: { ...formData.trigger_config, cron: e.target.value } })}
                    placeholder="e.g., 0 9 * * * (Daily at 9 AM)"
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Format: minute hour day month weekday. <a href="https://crontab.guru" target="_blank" className="text-primary-600 underline">crontab.guru</a>
                  </p>
                </div>
              )}

              {formData.trigger_type === 'webhook' && (
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                  <Label htmlFor="webhook_url">Webhook URL</Label>
                  <Input
                    id="webhook_url"
                    value={formData.trigger_config.url || ''}
                    onChange={(e) => setFormData({ ...formData, trigger_config: { ...formData.trigger_config, url: e.target.value } })}
                    placeholder="https://your-app.com/webhook"
                  />
                </div>
              )}

              <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                <Label>Workflow Logic (JSON)</Label>
                <Textarea
                  value={JSON.stringify(formData.workflow_data, null, 2)}
                  onChange={(e) => {
                    try {
                      setFormData({ ...formData, workflow_data: JSON.parse(e.target.value) })
                    } catch {}
                  }}
                  placeholder='{ "nodes": [], "edges": [] }'
                  rows={6}
                  className="font-mono text-sm"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Define your workflow nodes and connections. Visual builder coming soon!
                </p>
              </div>

              <div className="flex gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => { setShowModal(false); setEditingWorkflow(null); resetForm(); }} className="flex-1">
                  Cancel
                </Button>
                <Button type="submit" className="flex-1">
                  {editingWorkflow ? 'Save Changes' : 'Create Workflow'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Executions Modal */}
      {showExecutions && selectedWorkflow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <CardHeader className="border-b border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Execution History: {selectedWorkflow.name}</CardTitle>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Last 50 executions</p>
                </div>
                <button onClick={() => setShowExecutions(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                  <ChevronDown className="h-6 w-6" />
                </button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Status</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Started</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Completed</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Duration</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Error</th>
                    </tr>
                  </thead>
                  <tbody>
                    {executions.map((exec) => {
                      const duration = exec.completed_at
                        ? Math.round((new Date(exec.completed_at).getTime() - new Date(exec.started_at).getTime()) / 1000)
                        : null

                      return (
                        <tr key={exec.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                          <td className="py-3 px-4">
                            <span className={cn(
                              'px-2 py-0.5 rounded-full text-xs font-medium',
                              exec.status === 'success' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                              exec.status === 'failed' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                              exec.status === 'running' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                              'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400'
                            )}>
                              {exec.status.toUpperCase()}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">
                            {new Date(exec.started_at).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">
                            {exec.completed_at ? new Date(exec.completed_at).toLocaleString() : '—'}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-500 dark:text-gray-400">
                            {duration !== null ? `${duration}s` : '—'}
                          </td>
                          <td className="py-3 px-4 text-sm">
                            {exec.error_message ? (
                              <span className="text-red-600 dark:text-red-400 truncate max-w-xs block">{exec.error_message}</span>
                            ) : (
                              <span className="text-gray-400">—</span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                    {executions.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-12 text-center text-gray-500 dark:text-gray-400">
                          No executions yet
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </div>
        </div>
      )}
    </div>
  )
}