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
- Merge PR's nooit zelf; dat doe ik. Open de PR en laat 'm staan voor review.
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

## Database (Prisma)
- Schema: `backend/prisma/schema.prisma`. Draai vanuit `backend/`.
- Migratie maken: `npm run prisma:migrate -- --name <beschrijving>` (= `prisma
  migrate dev`); genereert de client en past de dev-DB aan. Daarna
  `npm run prisma:generate` als de types niet automatisch bijwerken.
- Demo-data: `npm run db:seed` (`prisma/seed.ts`). De e2e-reset seedt apart tegen
  de test-DB (zie hieronder).
- Commit de gegenereerde migratiemap (`prisma/migrations/`) mee in de PR.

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

## Domein & rollen
- Twee rollen (`Role`): `USER` boekt trainingen, `TRAINER` maakt ze aan en beheert
  ze. Trainersroutes/-acties zijn alleen voor `TRAINER`.
- Kernbegrippen: een **training** (los of in een `TrainingSeries`) met een `Sport`
  (`BOXING`, `FOOTVOLLEY`, `YOGA`, `HIIT`, `SPINNING`, `OTHER`) en optioneel
  `Level`; een **boeking** (`Booking`) met status `CONFIRMED` of `CANCELLED`.
- Gebruik deze Engelse enum-waarden in code/queries; de UI-teksten zijn vertaald
  (NL/EN/PT via i18next), de data niet.

## Deploy (productie)
- Backend draait in Docker op een gedeelde Hetzner-VPS (naast een ander project).
  Redeploy = rsync naar de serverdir (zonder node_modules/dist/.git/.env) +
  `docker compose -f docker-compose.prod.yml up -d --build`. **Raak de containers
  van het andere project en poort 80 nooit aan.** Secrets staan in de server-`.env`,
  niet in de repo.
- Frontend draait op Vercel; deploy vanuit `frontend/` met
  `npx vercel deploy --prod`. `/api` wordt via DuckDNS + Caddy (TLS) doorgezet naar
  de backend.
- Host, IP, SSH- en domeindetails staan niet in de repo; zie de ops-notities /
  projectgeheugen.

## Conventies
- GitHub-issues en pull requests (titel én body) altijd in het Engels.
- Security-werk heet "Security issue N" (oplopend) in issues/PR-titels.
- Access token in localStorage; refresh token in HttpOnly-cookie + CSRF.
