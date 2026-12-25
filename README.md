# Pleventy

Find plenty of events around you. Currently covers Paris.

## Setup

Requires Node 24+ and Docker.

```bash
npm install
cp .env.example .env
npm run db:setup
npm run import
npm run dev
```

Run `npm run import` daily to refresh events.

## Adding a source

Implement `Source` in `src/sources/` and register it in `src/import.ts`.

## Data

Events come from [Que faire à Paris](https://opendata.paris.fr/explore/dataset/que-faire-a-paris-/), Ville de Paris.

## License

[AGPL-3.0](LICENSE)
