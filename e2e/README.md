# E2E-tests (Playwright)

End-to-end tests die de volledige Classo-stack in een echte browser aansturen:
frontend (Vite, :3000) → `/api`-proxy → backend (NestJS, :3001) → **aparte
test-database** (Postgres, :5433).

De tests raken **nooit** je dev-database (:5432). Ze draaien tegen een losse
test-DB die vóór elke run wordt gewist en opnieuw geseed.

## Eenmalig

```bash
# Playwright + de Chromium-browser installeren
npm install
npx playwright install chromium
```

## Een testrun

Zorg dat **Docker Desktop draait**, dan:

```bash
# 1. Test-DB starten + migreren + seeden (wist de test-DB en vult 'm opnieuw)
npm run e2e:setup

# 2a. Interactief (aanbevolen tijdens ontwikkelen)
npm run e2e:ui

# 2b. of headless (CI-stijl)
npm run e2e
```

`e2e:ui` / `e2e` starten zelf de backend en frontend op (met de test-DB) en
wachten tot ze bereikbaar zijn. Draait je dev-stack al op :3000/:3001? Stop die
eerst, anders botsen de poorten (of de tests praten met je dev-database).

Daarna een HTML-rapport met screenshots/traces:

```bash
npm run e2e:report
```

Test-DB weer afsluiten:

```bash
npm run e2e:db:down
```

## Seed-gebruikers (uit `backend/prisma/seed.ts`)

| Rol     | E-mail             | Wachtwoord     |
| ------- | ------------------ | -------------- |
| User    | user@demo.com      | password123    |
| Trainer | trainer@demo.com   | password123    |

## Opbouw

- `playwright.config.ts` (repo-root) — baseURL :3000, start backend+frontend,
  wijst de backend naar de test-DB.
- `e2e/fixtures.ts` — zet de taal op Nederlands (de app leest taal uit
  localStorage, fallback = Portugees) en biedt een `login()`-helper + `USERS`.
- `e2e/*.spec.ts` — de tests (smoke, navigatie, authenticatie).
