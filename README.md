# Open Source Developer Portfolio Generator

Self-hosted Next.js app that generates a polished developer portfolio from a GitHub username. It fetches public GitHub profile and repository data, parses the public contribution calendar, and caches generated portfolios locally with SQLite.

## Stack

- Next.js 15
- React 19
- TypeScript
- SQLite via `better-sqlite3`
- GitHub REST API + public contribution calendar endpoint

## MVP Features

- GitHub username input on the homepage
- Profile card with avatar, bio, company, location, followers, and repo count
- Featured repositories ranked by stars and freshness
- Language mix visualization
- Contribution summary for the last year plus recent weekly activity
- SQLite cache for generated portfolios and recent search history
- Runs with either `npm` or Docker

## Run With npm

```bash
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:3000`.

## Run With Docker

```bash
docker build -t oss-portfolio-generator .
docker run --rm -p 3000:3000 \
  -e GITHUB_TOKEN=your_token_here \
  -e DATABASE_PATH=/app/data/portfolio-cache.db \
  -v $(pwd)/data:/app/data \
  oss-portfolio-generator
```

Open `http://localhost:3000`.

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `GITHUB_TOKEN` | empty | Optional GitHub token for higher rate limits |
| `DATABASE_PATH` | `./portfolio-cache.db` | SQLite database path |
| `CACHE_TTL_MINUTES` | `30` | Cache lifetime for saved portfolio payloads |

## How It Works

1. Enter a GitHub username on the homepage.
2. The server fetches the user profile and owner repositories from the GitHub API.
3. The server fetches and parses the public contribution calendar SVG.
4. The result is cached in SQLite and rendered as a responsive portfolio page.

## Notes

- Contribution totals are based on GitHub's public contribution calendar, so private contributions are excluded.
- Language mix uses GitHub's primary language per repository for a lightweight MVP.
- The app requests up to 100 owner repositories from GitHub for each portfolio build.

## Scripts

```bash
npm run dev
npm run build
npm run start
```

## License

MIT. See [LICENSE](LICENSE).
