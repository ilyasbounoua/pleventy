<div align="center">
  <img src="docs/images/banner.png" width="640" alt="Pleventy: find plenty of events around you" />
</div>

<div align="center">

[![CI](https://img.shields.io/github/actions/workflow/status/ilyasbounoua/pleventy/ci.yml?branch=master&label=CI&style=for-the-badge&labelColor=0F5A3D)](https://github.com/ilyasbounoua/pleventy/actions/workflows/ci.yml)
[![Licence: AGPL-3.0](https://img.shields.io/badge/licence-AGPL--3.0-C8161D?style=for-the-badge&labelColor=0F5A3D)](LICENSE)
![Coverage: Paris and its region](https://img.shields.io/badge/coverage-Paris_and_its_region-E8C95A?style=for-the-badge&labelColor=0F5A3D)

</div>

A free and open source website that gathers the events around you in one place, starting with Paris and its region.

No ads, no account.

**Try it: [pleventy.vercel.app](https://pleventy.vercel.app)**

## Screenshots

<div align="center">
  <img src="docs/images/home.png" width="41%" alt="Home page with search, filters, events and map" />
  <img src="docs/images/dark.png" width="41%" alt="Search for jazz in Paris under 20 euros, in dark mode" />
  <img src="docs/images/mobile.png" width="13%" alt="Home page on a phone" />
</div>

## Features

- Search in plain words, in French or English: "free jazz concert this weekend"
- Filters by place, distance, date, price, age and category
- Map of all matching events
- Repeats between sources hidden
- Source and last check date on every event
- Event sharing: paste a link, and it is published after review
- Friday email with free events for the weekend, by place and category
- Requests for cities not covered yet
- French and English, light and dark themes

### Planned

- More sources and more cities

## Development

Built with [Next.js](https://nextjs.org), TypeScript and [PostGIS](https://postgis.net). Requires Node 24+ and Docker.

```sh
npm install
cp .env.example .env
npm run db:setup
npm run import
npm run dev
```

The site opens on <http://localhost:3000>.

| Command | Use |
|---|---|
| `npm run import` | Fetch events from all sources, to run daily |
| `npm run email` | Send the weekend email, to run every Friday |
| `npm run review` | List shared events waiting for review |
| `npm test` | Tests |
| `npm run lint` | Linter |
| `npm run typecheck` | Type check |

### Reviewing shared events

Shared events stay hidden until open models approve them. Online, two models on [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/) must agree, right after the event is shared. Set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in `.env` to use them.

Without these, one local model does it through [Ollama](https://ollama.com):

```sh
ollama pull qwen3:4b
npm run review -- auto
```

When the model is unsure, the event waits for a person:

| Command | Use |
|---|---|
| `npm run review -- approve <id> <reason>` | Publish an event |
| `npm run review -- reject <id> <reason>` | Refuse an event |
| `npm run review -- places` | List the cities visitors asked for |

`REVIEW_MODEL` and `OLLAMA_URL` in `.env` change the local model and its address.

### Sending emails

Without `SMTP_URL`, emails are written to `.mail/` instead of being sent. To send them for real, set these in `.env`:

| Variable | Use |
|---|---|
| `SITE_URL` | Public address of the site, used in links |
| `MAIL_FROM` | Sender name and address |
| `SMTP_URL` | Mail server, such as `smtps://user:password@host` |

Each subscriber gets at most one email per weekend, even if the command runs twice.

### Hosting

The site runs on [Vercel](https://vercel.com) with a [Neon](https://neon.com) database. `vercel.json` schedules the import every night, which also retries failed reviews.

### Adding a source

1. Create a file in `src/sources/` that exports a `Source`, described in [`types.ts`](src/sources/types.ts). [`paris.ts`](src/sources/paris.ts) is a good example.
2. Add it to the list in [`src/lib/import-events.ts`](src/lib/import-events.ts).
3. Add its name, link and licence to [`catalog.ts`](src/sources/catalog.ts), so it is credited on the site.

Only use sources whose licence allows reuse.

## Credits

Events:

- [Que faire à Paris](https://opendata.paris.fr/explore/dataset/que-faire-a-paris-/), Ville de Paris, ODbL
- [OpenAgenda, Île-de-France](https://data.iledefrance.fr/explore/dataset/evenements-publics-cibul/), Licence Ouverte 2.0

Maps and places:

- [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL, served by [OpenFreeMap](https://openfreemap.org)
- [Base Adresse Nationale](https://adresse.data.gouv.fr/), Licence Ouverte 2.0
- [GeoNames](https://www.geonames.org/), CC BY 4.0, through [Open-Meteo](https://open-meteo.com)

Font: [Gabarito](https://fonts.google.com/specimen/Gabarito), SIL Open Font License 1.1

## Licence

Copyright (C) 2026 [Ilyas Bounoua](https://github.com/ilyasbounoua)

[AGPL-3.0](LICENSE)
