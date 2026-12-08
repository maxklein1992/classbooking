import { api, USE_MOCKS } from './client'
import { mock } from '../mocks/data'
import type {
  AuthResponse,
  LoginPayload,
  RegisterPayload,
  User,
} from './types'

export async function login(payload: LoginPayload): Promise<AuthResponse> {
  if (USE_MOCKS) return mock.login(payload)
  const { data } = await api.post<AuthResponse>('/auth/login', payload)
  return data
}

export async function register(
  payload: RegisterPayload,
): Promise<AuthResponse> {
  if (USE_MOCKS) return mock.register(payload)
  const { data } = await api.post<AuthResponse>('/auth/register', payload)
  return data
}

export async function getMe(): Promise<User> {
  if (USE_MOCKS) return mock.getMe()
  const { data } = await api.get<User>('/auth/me')
  return data
}

// Trekt de refresh-token-familie op de server in. Best-effort: de lokale
// tokens worden hoe dan ook gewist door de aanroeper.
export async function logout(refreshToken: string | null): Promise<void> {
  if (USE_MOCKS || !refreshToken) return
  await api.post('/auth/logout', { refreshToken })
}
