# FiveM Community Thailand (FCT)

**FiveM Server Directory & Community Platform in Thailand**

A community-first platform for discovering, comparing, reviewing, and connecting with FiveM roleplay communities in Thailand.

## Tech stack

- React 19 + TypeScript + Vite
- Tailwind CSS v4
- Framer Motion + Lucide React
- Supabase PostgreSQL, Auth, Storage, and Edge Functions (integration in progress)

## Getting started

Requirements: Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Build and type-check:

```bash
npm run typecheck
npm run build
```

## Environment

Copy `.env.example` to `.env.local` and fill in the public Supabase project URL and anon key after provisioning a Supabase project. Never put a service-role key in frontend environment variables or commit secrets.

## Current implementation

- [x] React + TypeScript + Vite scaffold
- [x] Responsive dark-premium directory landing page
- [x] Search, category filters, and sorting
- [x] Server cards with verified/featured UI states
- [x] Sample data is explicitly labeled; no fake live statistics are presented
- [x] Initial PostgreSQL schema and RLS policies
- [x] Auth signup profile trigger with default least-privilege role
- [x] Supabase browser client with publishable-key support
- [x] Email/password sign-up and sign-in UI
- [x] Google and Discord OAuth entry points (provider credentials must be enabled in Supabase)
- [x] Owner dashboard with server create, list, edit, and delete
- [x] Storage bucket and owner-scoped asset policies
- [ ] Upload controls for server branding assets
- [x] Cloudflare Pages deployment configuration (Git integration; dashboard setup required)
- [ ] Trusted server-side FiveM status polling, caching, and history
- [ ] Reviews, favorites, reports, moderation, and subscriptions

## Database migrations

SQL migrations are in `supabase/migrations`. Apply them to a **development Supabase project first**, inspect the policies, then test with separate anonymous, authenticated owner, regular user, and staff accounts before production.

The profile role is not sourced from user-editable auth metadata. New users receive the default `user` role. Staff roles must be assigned only through a trusted administrative process.

## FiveM data integrity and security

The initial UI uses sample server entries and placeholder addresses. Sample entries are not live servers; their connect buttons intentionally do not generate a connection URI. Live server status must be fetched by a trusted server-side worker from Cfx.re endpoints, validated, cached, and displayed with a last-checked timestamp. Do not fetch arbitrary user-supplied URLs from the browser or server without SSRF protections.

## Project structure

```
src/
  App.tsx
  main.tsx
  index.css
supabase/
  migrations/
    202612010001_initial_schema.sql
    202612010002_profile_signup_trigger.sql
.env.example
```

## License

MIT


## Deploy on Cloudflare Pages (Free)

Create a Pages project and connect this GitHub repository:

- Framework preset: **Vite**
- Production branch: `main`
- Build command: `npm run build`
- Build output directory: `dist`
- Root directory: `/`
- Environment variables:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_PUBLISHABLE_KEY`

The Vite base path is `/` for the Pages `*.pages.dev` hostname. Cloudflare builds directly from GitHub, so this deployment does not depend on GitHub Actions runners.

Use the Cloudflare Free plan. Review current plan limits before enabling additional paid products.
