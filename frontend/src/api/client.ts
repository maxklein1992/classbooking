import axios, { AxiosError } from 'axios'
import i18n from '../i18n'
import type { ApiError } from './types'

export const API_URL = import.meta.env.VITE_API_URL ?? '/api'

// Dummy-data modus: standaard AAN zodat de app werkt zonder backend.
// Zet VITE_USE_MOCKS=false om de echte NestJS-API te gebruiken.
export const USE_MOCKS = (import.meta.env.VITE_USE_MOCKS ?? 'true') !== 'false'

export const TOKEN_KEY = 'classbooking_token'

// Alleen de kortlevende access-token staat (nog) in localStorage. De
// refresh-token zit in een HttpOnly-cookie die de browser automatisch
// meestuurt; JavaScript kan hem niet lezen (bescherming tegen XSS-diefstal).
export const getToken = (): string | null => localStorage.getItem(TOKEN_KEY)
export const setToken = (token: string): void =>
  localStorage.setItem(TOKEN_KEY, token)
export const clearToken = (): void => localStorage.removeItem(TOKEN_KEY)

// CSRF double-submit: de server zet een (niet-HttpOnly) csrf-cookie; wij lezen
// die en echoën 'm in de X-CSRF-Token-header op /auth/refresh en /auth/logout.
const CSRF_COOKIE = 'csrf_token'
export const getCsrfToken = (): string | null => {
  const match = document.cookie.match(
    new RegExp('(?:^|; )' + CSRF_COOKIE + '=([^;]*)'),
  )
  return match ? decodeURIComponent(match[1]) : null
}

export const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  // Stuur de auth-cookies (refresh + csrf) mee bij elk verzoek.
  withCredentials: true,
})

// Attach bearer (access) token + CSRF-header
api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }
  const csrf = getCsrfToken()
  if (csrf) {
    config.headers.set('X-CSRF-Token', csrf)
  }
  return config
})

function redirectToLogin(): void {
  const path = window.location.pathname
  if (path !== '/login' && path !== '/register') {
    window.location.assign('/login')
  }
}

// Eén gedeelde refresh-call: gelijktijdige 401's wachten op dezelfde belofte,
// zodat we niet meerdere keren tegelijk roteren (dat zou de rotatie-detectie
// vals laten afgaan).
let refreshPromise: Promise<string> | null = null

async function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    // Kale axios-call (buiten de interceptor) om recursie te vermijden. De
    // refresh-token gaat automatisch mee als HttpOnly-cookie; we sturen alleen
    // de CSRF-header mee. withCredentials zorgt dat de cookie wordt verstuurd.
    refreshPromise = axios
      .post<{ accessToken: string }>(
        `${API_URL}/auth/refresh`,
        {},
        {
          withCredentials: true,
          headers: { 'X-CSRF-Token': getCsrfToken() ?? '' },
        },
      )
      .then(({ data }) => {
        setToken(data.accessToken)
        return data.accessToken
      })
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

// Op 401: probeer één keer stilletjes te verversen met de refresh-token en
// herhaal het verzoek. Lukt dat niet, dan tokens wissen + naar login.
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiError>) => {
    const original = error.config as (typeof error.config & {
      _retry?: boolean
    }) | undefined
    const status = error.response?.status
    const url = original?.url ?? ''
    const isAuthCall =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/refresh')

    if (
      status === 401 &&
      original &&
      !original._retry &&
      !isAuthCall &&
      getToken()
    ) {
      original._retry = true
      try {
        const newAccess = await refreshAccessToken()
        original.headers?.set('Authorization', `Bearer ${newAccess}`)
        return api(original)
      } catch {
        clearToken()
        redirectToLogin()
        return Promise.reject(error)
      }
    }

    if (status === 401) {
      clearToken()
      redirectToLogin()
    }
    return Promise.reject(error)
  },
)

// Helper: turn an axios error into a friendly Dutch message.
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const err = error as AxiosError<ApiError>
    const status = err.response?.status
    const data = err.response?.data

    // Prefer specific known cases. Messages are translated into the active
    // language via the i18next singleton (works outside React components).
    const t = i18n.t.bind(i18n)
    if (status === 409) {
      const msg = normalizeMessage(data?.message)
      if (msg && /vol|full|cheio|complet|capacity|capacidade/i.test(msg))
        return t('errors.full')
      return t('errors.alreadyBooked')
    }
    if (status === 400) {
      const msg = normalizeMessage(data?.message)
      if (msg && /verleden|past|passado|pasado/i.test(msg))
        return t('errors.past')
      return t('errors.badRequest')
    }
    if (status === 401) return t('errors.unauthorized')
    if (status === 403) return t('errors.forbidden')
    if (status === 404) return t('errors.notFound')

    return t('errors.generic')
  }
  return i18n.t('errors.generic')
}

function normalizeMessage(message?: string | string[]): string | undefined {
  if (!message) return undefined
  return Array.isArray(message) ? message.join(' ') : message
}

// Raw backend validation message for a 400 response (e.g. class-validator
// output), for callers that want to show more specific feedback than the
// generic translated text from getErrorMessage.
export function getValidationDetail(error: unknown): string | undefined {
  if (!axios.isAxiosError(error)) return undefined
  const err = error as AxiosError<ApiError>
  if (err.response?.status !== 400) return undefined
  return normalizeMessage(err.response?.data?.message)
}
