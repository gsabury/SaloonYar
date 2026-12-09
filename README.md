# SaloonYar

MIS for futsal saloon management.

Built with Next.js 16 (App Router), Tailwind CSS 4, PostgreSQL with Drizzle ORM, and next-intl
(English, Persian and Pashto; Persian and Pashto are right to left).

## Getting started

1. Copy `.env.example` to `.env` and fill in the database URL and the Super Admin account.
2. Install and set up the database (creates it if missing, runs migrations, creates the Super Admin):

   ```bash
   npm install
   npm run db:setup
   ```

3. Start the app and open http://localhost:3000/login

   ```bash
   npm run dev
   ```

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run db:generate` | Create a migration after changing `src/db/schema.ts` |
| `npm run db:migrate` | Apply migrations |
| `npm run db:seed` | Create the Super Admin from `.env` (skipped if one exists) |
| `npm run db:studio` | Browse the database in Drizzle Studio |

## Project layout

- `src/app/[locale]/admin` – Super Admin area (dashboard, saloons, users)
- `src/app/[locale]/saloon` – Saloon panel (placeholder until the next section)
- `src/db/schema.ts` – database tables
- `src/lib/auth.ts` – sessions and access checks; `src/lib/roles.ts` – roles and permissions
- `messages/*.json` – translations; `src/i18n/config.ts` – the language list

## Adding a language

1. Add it to `src/i18n/config.ts` (code, name, `ltr` or `rtl`).
2. Copy `messages/en.json` to `messages/<code>.json` and translate it.
3. Add the province names for it in `src/lib/provinces.ts`.

## Accounts and roles

Every account is a row in `users` with a role: `super_admin`, `system_user`, `saloon_admin`,
`saloon_user`, `customer` or `player`. Adding a saloon also creates its `saloon_admin` login
(username defaults to the phone number, password defaults to `mySaloon@248`). Deactivating a
saloon or a user signs it out immediately and blocks sign-in. Passwords are hashed with Argon2id.

Uploaded profile photos are stored in `storage/` (set `UPLOAD_DIR` to change it) and are only
served to signed-in users.
