/**
 * Valideert de JWT_SECRET bij het opstarten.
 *
 * De secret ondertekent elk access-token. Is hij zwak of een bekende default,
 * dan kan iemand die hem kent zelf geldige tokens "bakken" voor elke gebruiker
 * (account-overname zonder wachtwoord). Daarom:
 *   - in productie: weigeren op te starten bij een zwakke/ontbrekende secret;
 *   - daarbuiten (dev/test): toestaan, maar luid waarschuwen.
 */

const MIN_LENGTH = 32;

// Bekende default-/voorbeeldwaarden die nooit in productie thuishoren.
const KNOWN_WEAK = new Set([
  'change-me',
  'change-me-in-production',
  'local-dev-secret-change-me',
  'secret',
  'jwt-secret',
  'changeme',
  'please-change-me',
]);

export function assertJwtSecret(
  secret: string | undefined,
  isProduction: boolean,
): string {
  const reason = weaknessReason(secret);

  if (!reason) {
    return secret as string;
  }

  const message =
    `Onveilige JWT_SECRET: ${reason}. ` +
    `Stel een lange, willekeurige waarde in, bv. \`openssl rand -base64 48\`.`;

  if (isProduction) {
    // Hard falen: liever niet opstarten dan met een te kraken secret draaien.
    throw new Error(message);
  }

  // Dev/test: niet blokkeren, wel zichtbaar waarschuwen.
  // eslint-disable-next-line no-console
  console.warn(`[security] ${message}`);
  return secret as string;
}

function weaknessReason(secret: string | undefined): string | null {
  if (!secret || secret.trim() === '') {
    return 'ontbreekt of is leeg';
  }
  if (KNOWN_WEAK.has(secret.toLowerCase())) {
    return 'het is een bekende voorbeeld-/default-waarde';
  }
  if (secret.length < MIN_LENGTH) {
    return `te kort (minimaal ${MIN_LENGTH} tekens)`;
  }
  return null;
}
