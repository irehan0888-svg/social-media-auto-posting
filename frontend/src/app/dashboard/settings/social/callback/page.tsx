'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Loader2, CheckCircle, AlertCircle, ArrowRight } from 'lucide-react'

export default function SocialCallbackPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState('Processing authorization...')

  useEffect(() => {
    const handleCallback = async () => {
      const code = searchParams.get('code')
      const state = searchParams.get('state')
      const error = searchParams.get('error')
      const errorDescription = searchParams.get('error_description')

      if (error) {
        setStatus('error')
        setMessage(`${error}: ${errorDescription || 'Authorization failed'}`)
        return
      }

      if (!code || !state) {
        setStatus('error')
        setMessage('Invalid callback: missing code or state')
        return
      }

      try {
        // Extract platform from state (format: userId:uuid)
        // We need to know which platform this callback is for
        // Since we don't have it in state, we'll try to detect from the redirect or use a sessionStorage value
        const platform = sessionStorage.getItem('oauth_platform')

        if (!platform) {
          setStatus('error')
          setMessage('Could not determine platform. Please try connecting again.')
          return
        }

        const redirectUri = `${window.location.origin}/dashboard/settings/social/callback`

        const response = await fetch(`/api/social/callback/${platform}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code, redirect_uri: redirectUri }),
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.detail || 'Failed to connect account')
        }

        setStatus('success')
        setMessage(data.message || 'Account connected successfully!')

        // Clear the stored platform
        sessionStorage.removeItem('oauth_platform')

        // Redirect back to social accounts page after 2 seconds
        setTimeout(() => {
          router.push('/dashboard/settings/social')
          router.refresh()
        }, 2000)
      } catch (err: any) {
        setStatus('error')
        setMessage(err.message)
      }
    }

    handleCallback()
  }, [searchParams, router])

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 px-4">
      <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 text-center">
        {status === 'loading' && (
          <>
            <div className="relative mx-auto mb-6">
              <div className="h-16 w-16 rounded-full border-4 border-primary-200 dark:border-primary-800" />
              <div className="absolute top-0 left-0 h-16 w-16 rounded-full border-4 border-primary-600 border-t-transparent animate-spin" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Connecting Account</h2>
            <p className="text-gray-600 dark:text-gray-400">{message}</p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="mx-auto mb-6 h-16 w-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
              <CheckCircle className="h-8 w-8 text-green-600 dark:text-green-400" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Successfully Connected!</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">{message}</p>
            <div className="flex items-center justify-center gap-2 text-sm text-primary-600 dark:text-primary-400">
              <span>Redirecting to settings...</span>
              <ArrowRight className="h-4 w-4 animate-bounce" />
            </div>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="mx-auto mb-6 h-16 w-16 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
              <AlertCircle className="h-8 w-8 text-red-600 dark:text-red-400" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Connection Failed</h2>
            <p className="text-red-600 dark:text-red-400 mb-6">{message}</p>
            <button
              onClick={() => router.push('/dashboard/settings/social')}
              className="text-primary-600 hover:text-primary-700 dark:hover:text-primary-400 font-medium"
            >
              Go back to settings
            </button>
          </>
        )}
      </div>
    </div>
  )
}