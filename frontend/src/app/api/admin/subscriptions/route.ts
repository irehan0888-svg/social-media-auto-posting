import { NextRequest, NextResponse } from 'next/server'

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8000'

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('access_token')?.value
    const page = request.nextUrl.searchParams.get('page') || '1'
    const per_page = request.nextUrl.searchParams.get('per_page') || '20'
    const status = request.nextUrl.searchParams.get('status') || ''

    let url = `${BACKEND_URL}/api/v1/admin/subscriptions?page=${page}&per_page=${per_page}`
    if (status) url += `&status=${status}`

    const response = await fetch(url, {
      headers: {
        ...(token && { 'Authorization': `Bearer ${token}` }),
      },
    })

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json(
        { detail: data.detail || 'Failed to fetch subscriptions' },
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