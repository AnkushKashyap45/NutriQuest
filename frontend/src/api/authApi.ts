import { apiRequest, clearStoredToken, setStoredToken } from './client'
import type { User } from '@/types/api'

interface AuthPayload {
  user: User
  token: string
}

export async function registerUser(input: {
  name: string
  email: string
  password: string
  confirmPassword: string
}) {
  const res = await apiRequest<AuthPayload>('/auth/register', {
    method: 'POST',
    body: input,
    auth: false,
  })
  setStoredToken(res.data.token)
  return res.data
}

export async function loginUser(input: { email: string; password: string }) {
  const res = await apiRequest<AuthPayload>('/auth/login', {
    method: 'POST',
    body: input,
    auth: false,
  })
  setStoredToken(res.data.token)
  return res.data
}

export async function logoutUser() {
  try {
    await apiRequest<null>('/auth/logout', { method: 'POST' })
  } finally {
    clearStoredToken()
  }
}

export async function getCurrentUser() {
  const res = await apiRequest<{ user: User }>('/auth/me')
  return res.data.user
}

export async function updateUserProfile(input: {
  name?: string
  email?: string
  currentPassword?: string
  newPassword?: string
  confirmPassword?: string
}) {
  const res = await apiRequest<{ user: User }>('/users/profile', {
    method: 'PUT',
    body: input,
  })
  return res
}
