import { ForbiddenException } from '@nestjs/common';
import { randomBytes } from 'crypto';
import type { Request, Response, CookieOptions } from 'express';

// --- Cookie-gebaseerde refresh-token + CSRF (double-submit) ---------------
//
// De refresh-token leeft in een HttpOnly-cookie: JavaScript kan hem niet
// lezen, dus een XSS-lek kan hem niet exfiltreren (in tegenstelling tot
// localStorage). De access-token blijft kortlevend en gaat via de
// Authorization-header.
//
// Omdat de refresh-cookie automatisch door de browser wordt meegestuurd,
// beschermen we /auth/refresh en /auth/logout tegen CSRF met het
// "double-submit cookie"-patroon: naast de HttpOnly refresh-cookie zetten we
// een NIET-HttpOnly csrf-cookie met een willekeurige waarde. De client leest
// die waarde en echoot 'm in de X-CSRF-Token-header. De server eist dat
// header en cookie overeenkomen. Een andere site kan onze cookie niet lezen
// en dus de header niet matchen -> cross-site verzoeken worden geweigerd.

export const REFRESH_COOKIE = 'refresh_token';
export const CSRF_COOKIE = 'csrf_token';
export const CSRF_HEADER = 'x-csrf-token';

// Moet gelijklopen met REFRESH_TOKEN_TTL_DAYS in auth.service.ts (7 dagen),
// zodat beide cookies even lang geldig blijven.
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const isProd = process.env.NODE_ENV === 'production';

// SameSite=strict + Secure (in prod) + HttpOnly voor de refresh-token.
// Pad beperkt tot /api/auth zodat de cookie alleen naar de auth-endpoints gaat.
const refreshCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: 'strict',
  path: '/api/auth',
  maxAge: MAX_AGE_MS,
};

// Csrf-cookie is bewust leesbaar voor JS (geen httpOnly) en op pad '/' zodat
// de frontend hem kan uitlezen en in de header kan meesturen.
const csrfCookieOptions: CookieOptions = {
  httpOnly: false,
  secure: isProd,
  sameSite: 'strict',
  path: '/',
  maxAge: MAX_AGE_MS,
};

export function generateCsrfToken(): string {
  return randomBytes(32).toString('hex');
}

/** Zet de refresh- en csrf-cookies op de response. */
export function setAuthCookies(
  res: Response,
  refreshToken: string,
  csrfToken: string,
): void {
  res.cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions);
  res.cookie(CSRF_COOKIE, csrfToken, csrfCookieOptions);
}

/** Wis de refresh- en csrf-cookies (bij logout). Pad moet overeenkomen. */
export function clearAuthCookies(res: Response): void {
  res.clearCookie(REFRESH_COOKIE, { path: refreshCookieOptions.path });
  res.clearCookie(CSRF_COOKIE, { path: csrfCookieOptions.path });
}

export function getRefreshCookie(req: Request): string | undefined {
  return (req.cookies as Record<string, string> | undefined)?.[REFRESH_COOKIE];
}

/**
 * Double-submit CSRF-controle: de csrf-cookie moet bestaan en exact gelijk
 * zijn aan de X-CSRF-Token-header. Zo niet -> 403.
 */
export function assertCsrf(req: Request): void {
  const cookies = req.cookies as Record<string, string> | undefined;
  const cookieToken = cookies?.[CSRF_COOKIE];
  const headerToken = req.headers[CSRF_HEADER];
  const header = Array.isArray(headerToken) ? headerToken[0] : headerToken;

  if (!cookieToken || !header || cookieToken !== header) {
    throw new ForbiddenException('CSRF validation failed');
  }
}
