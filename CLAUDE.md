# Classbooking ("Classo")

## Hoe te antwoorden
- Antwoord in het Nederlands.
- Houd het kort en concreet. Geen samenvatting of recap achteraf tenzij ik erom vraag.
- Geef een aanbeveling, niet een lange lijst met opties. Als je twijfelt, kies de
  meest voor de hand liggende aanpak en zeg welke.
- Leg bij code kort uit *waarom*, niet alleen *wat*.
- Als ik iets wil leren, mag je uitgebreider uitleggen (voorbeelden, vergelijkingen).

## Werkwijze met code
- Draai de relevante tests/linters voordat je zegt dat iets werkt. Faalt iets, meld
  dat eerlijk met de output.
- Commit en push alleen als ik erom vraag.
- Nooit direct naar `main` committen of pushen. Werk op een aparte branch en open
  een PR.
- Geen bestanden met secrets committen (.env, credentials, settings.local.json).

## Toon
- Wees direct. Zeg het als iets een slecht idee is of als er een betere aanpak is.
- Verzin geen resultaten; als je iets niet hebt gecontroleerd, zeg dat.

## Stack
- Monorepo met npm workspaces: `backend` (NestJS + Prisma + Postgres) en
  `frontend` (Vite + React + TypeScript).
- Frontend draait op poort **3000** (strictPort) en proxiet `/api` naar de
  backend op **3001**.

## Commando's
- `npm run dev` — backend + frontend tegelijk (concurrently).
- `npm run db:up` / `db:down` — dev-database (docker compose).
- `npm run e2e:setup` — test-DB starten + resetten/seeden (vereist vóór e2e).
- `npm run e2e` — Playwright-suite headless. `npm run e2e:ui` voor de UI-mode,
  `npm run e2e:report` voor het laatste rapport.

## E2E-tests (Playwright) — let op
- Eigen test-database in `docker-compose.test.yml` op poort **5433**, los van dev.
- Er wordt één keer per rol echt ingelogd in `e2e/auth.setup.ts`; de sessie wordt
  opgeslagen (`storageState`) en hergebruikt. **Niet** in elke test opnieuw
  inloggen: de login is bewust gelimiteerd op 5 pogingen/min en die limiet is een
  security-control die we niet verzwakken.
- i18next detecteert de taal alleen uit localStorage (`classbooking_lang`) en valt
  anders terug op Portugees. De test-fixture forceert daarom Nederlands; asserts
  zijn op Nederlandse teksten.
- Tests delen de DB en resetten niet tussen specs: assert niet op absolute totalen
  (bv. "4 trainingen"), maar op zichtbaar/afwezig.

## Conventies
- GitHub-issues en pull requests (titel én body) altijd in het Engels.
- Security-werk heet "Security issue N" (oplopend) in issues/PR-titels.
- Access token in localStorage; refresh token in HttpOnly-cookie + CSRF.
