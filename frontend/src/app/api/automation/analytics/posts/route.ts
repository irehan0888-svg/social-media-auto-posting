import { NextRequest, NextResponse } from 'next/server'

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8000'

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('access_token')?.value
    const platform = request.nextUrl.searchParams.get('platform')
    const days = request.nextUrl.searchParams.get('days') || '30'

    let url = `${BACKEND_URL}/api/v1/automation/analytics/posts?days=${days}`
    if (platform) url += `&platform=${platform}`

    const response = await fetch(url, {
      headers: {
        ...(token && { 'Authorization': `Bearer ${token}` }),
      },
    })

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json(
        { detail: data.detail || 'Failed to fetch post analytics' },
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