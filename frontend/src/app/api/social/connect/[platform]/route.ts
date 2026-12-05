import { NextRequest, NextResponse } from 'next/server'

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8000'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ platform: string }> }
) {
  try {
    const { platform } = await params
    const token = request.cookies.get('access_token')?.value
    const redirectUri = request.nextUrl.searchParams.get('redirect_uri')

    if (!redirectUri) {
      return NextResponse.json(
        { detail: 'redirect_uri is required' },
        { status: 400 }
      )
    }

    const response = await fetch(`${BACKEND_URL}/api/v1/social/connect/${platform}?redirect_uri=${encodeURIComponent(redirectUri)}`, {
      headers: {
        ...(token && { 'Authorization': `Bearer ${token}` }),
      },
    })

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json(
        { detail: data.detail || 'Failed to generate auth URL', requires_credentials: data.requires_credentials },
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