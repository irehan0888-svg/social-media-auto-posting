export interface User {
  id: number
  email: string
  full_name: string | null
  is_active: boolean
  is_verified: boolean
  is_superuser: boolean
}

export interface Brand {
  id: number
  name: string
  description: string | null
  website: string | null
  tone: string | null
  target_audience: string | null
  keywords: string | null
  logo_url: string | null
  owner_id: number
  organization_id: number | null
}

export interface Organization {
  id: number
  name: string
  slug: string
  subscription_plan: string
}