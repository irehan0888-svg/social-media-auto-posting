import { NextRequest, NextResponse } from 'next/server'

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8000'

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('access_token')?.value
    const platform = request.nextUrl.searchParams.get('platform')
    const account_id = request.nextUrl.searchParams.get('account_id')
    const days = request.nextUrl.searchParams.get('days') || '30'

    let url = `${BACKEND_URL}/api/v1/automation/analytics/social?days=${days}`
    if (platform) url += `&platform=${platform}`
    if (account_id) url += `&account_id=${account_id}`

    const response = await fetch(url, {
      headers: {
        ...(token && { 'Authorization': `Bearer ${token}` }),
      },
    })

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json(
        { detail: data.detail || 'Failed to fetch social analytics' },
        { status: response.status }
      )
    }

    return NextResponse.json(data)
  } catch (error) {
    return NextResponse.json(
      { detail: 'Internal server error' },
      { status: 500 }
    )
  }
}