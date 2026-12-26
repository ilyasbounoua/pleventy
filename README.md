<div align="center">
  <img src="docs/images/banner.png" width="640" alt="Pleventy: find plenty of events around you" />
</div>

<div align="center">

[![Live: pleventy.vercel.app](https://img.shields.io/badge/live-pleventy.vercel.app-1857B8?style=for-the-badge&labelColor=0F5A3D)](https://pleventy.vercel.app)
[![CI](https://img.shields.io/github/actions/workflow/status/ilyasbounoua/pleventy/ci.yml?branch=master&label=CI&style=for-the-badge&labelColor=0F5A3D)](https://github.com/ilyasbounoua/pleventy/actions/workflows/ci.yml)
[![Licence: AGPL-3.0](https://img.shields.io/badge/licence-AGPL--3.0-C8161D?style=for-the-badge&labelColor=0F5A3D)](LICENSE)
![Coverage: 17 French cities](https://img.shields.io/badge/coverage-17_French_cities-E8C95A?style=for-the-badge&labelColor=0F5A3D)

</div>

A free and open source website that gathers the events around you in one place, starting with Paris, its region and 16 other big French cities.

No ads, no account.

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
- Requests for cities not covered yet
- French and English, with event texts translated automatically
- Light and dark themes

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

The site opens on <http://localhost:3000>. Before a pull request, run `npm run lint`, `npm run typecheck` and `npm test`.

Shared events stay hidden until AI models approve them. Locally, run `ollama pull qwen3:4b` once, then `npm run review -- auto`. `npm run translate` translates events into English.

### Adding a source

1. Copy [`example.ts`](src/sources/example.ts) and [its test](src/sources/example.test.ts) in `src/sources/`, then adapt them to your source.
2. Add it to the list in [`src/lib/import-events.ts`](src/lib/import-events.ts).
3. Add its name, link and licence to [`catalog.ts`](src/sources/catalog.ts), so it is credited on the site.

Only use sources whose licence allows reuse.

## Credits

Events:

- [Que faire à Paris](https://opendata.paris.fr/explore/dataset/que-faire-a-paris-/), Ville de Paris, ODbL
- [OpenAgenda, Île-de-France](https://data.iledefrance.fr/explore/dataset/evenements-publics-cibul/), Licence Ouverte 2.0
- [OpenAgenda, France](https://public.opendatasoft.com/explore/dataset/evenements-publics-openagenda/), Licence Ouverte 1.0

Maps and places:

- [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL, served by [OpenFreeMap](https://openfreemap.org)
- [Base Adresse Nationale](https://adresse.data.gouv.fr/), Licence Ouverte 2.0
- [GeoNames](https://www.geonames.org/), CC BY 4.0, through [Open-Meteo](https://open-meteo.com)

Font: [Gabarito](https://fonts.google.com/specimen/Gabarito), SIL Open Font License 1.1
