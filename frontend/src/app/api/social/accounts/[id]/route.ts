import { NextRequest, NextResponse } from 'next/server'

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8000'

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const token = request.cookies.get('access_token')?.value

    const response = await fetch(`${BACKEND_URL}/api/v1/social/accounts/${id}`, {
      method: 'DELETE',
      headers: {
        ...(token && { 'Authorization': `Bearer ${token}` }),
      },
    })

    if (!response.ok) {
      const data = await response.json()
      return NextResponse.json(
        { detail: data.detail || 'Failed to disconnect account' },
        { status: response.status }
      )
    }

    return NextResponse.json({ message: 'Account disconnected successfully' })
  } catch (error) {
    return NextResponse.json(
      { detail: 'Internal server error' },
      { status: 500 }
    )
  }
}