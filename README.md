# Sajid Tamboli — Portfolio

The source for **[sajid-tamboli-portfolio.vercel.app](https://sajid-tamboli-portfolio.vercel.app)**: my projects, writing and toolkit as an AI/ML engineer, plus an agent you can ask about my work.

## What's in it

- **Portfolio agent**: the Developer Pass on the home page flips into a chat. Answers come from Gemini, grounded in `content/agent/*.md`, my public GitHub READMEs and recent posts.
- **Projects**: case studies with canvas-drawn animations for each build.
- **Writing**: a Markdown blog with comments, votes, RSS and email subscriptions (double opt-in).
- **Recommendations**: a leaderboard where visitors add and vote on films and songs.
- **Admin**: a password-protected dashboard for posts, comments, subscribers and agent questions.

## Stack

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS · PostgreSQL + Prisma · Gemini · Playwright · Vercel

## Run it locally

You need Node 20+ and PostgreSQL (or Docker).

```bash
git clone https://github.com/Sajiiidddd/ai-portfolio.git
cd ai-portfolio
npm install
npm run db:up            # starts Postgres in Docker; skip if you have your own
```

Create a `.env` with at least these values:

```env
DATABASE_URL="postgresql://portfolio:portfolio@localhost:5432/portfolio"
DIRECT_URL="postgresql://portfolio:portfolio@localhost:5432/portfolio"
NEXT_PUBLIC_BASE_URL="http://localhost:3000"
IDENTITY_SECRET="a-long-random-string"
ADMIN_PASSWORD="choose-one"
```

Then create the tables, add the sample posts and start the site:

```bash
npx prisma migrate dev
npm run db:seed
npm run dev
```

Email, the agent, movie and song search, bot protection and durable rate limiting are optional, and each turns on when its keys are set. [DEPLOYMENT.md](DEPLOYMENT.md) lists every variable.

## Checks

```bash
npm run typecheck
npm run e2e              # writes test posts and comments, so use a local database
```

## More documentation

- [DEPLOYMENT.md](DEPLOYMENT.md): environment variables and deploying to Vercel
- [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md): email, Turnstile and Upstash setup
- [SETUP.md](SETUP.md): development notes

## License

[MIT](LICENSE)

## Contact

[LinkedIn](https://www.linkedin.com/in/sajid-tamboli-b505022a8/) · [GitHub](https://github.com/Sajiiidddd)
