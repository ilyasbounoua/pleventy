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

## Reviewing shared events

Shared events stay hidden until approved.

```bash
npm run review
npm run review -- approve <id> <reason>
npm run review -- reject <id> <reason>
```

`npm run review -- places` lists the places visitors asked for.

`npm run review -- auto` reviews them with a local model through [Ollama](https://ollama.com) (`ollama pull qwen3:4b`, or set `REVIEW_MODEL`). Doubtful events stay hidden for a person to decide. Run it regularly.

## Adding a source

Implement `Source` in `src/sources/`, register it in `src/import.ts` and describe it in `src/sources/catalog.ts`.

## Data

Events come from [Que faire à Paris](https://opendata.paris.fr/explore/dataset/que-faire-a-paris-/), Ville de Paris.

## License

Copyright (C) 2026 [Ilyas Bounoua](https://github.com/ilyasbounoua)

[AGPL-3.0](LICENSE)
