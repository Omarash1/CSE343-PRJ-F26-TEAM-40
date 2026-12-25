# Reddit Clone — CSE343 Web Development, Fall 26 (Team 40)

A minimal Reddit clone built with the MERN stack (MongoDB, Express, React, Node).

**Live site:** https://reddit-clone-prj-f26-team-40.up.railway.app (hosted on Railway, see [Deployment](#deployment)). API docs: https://reddit-clone-prj-f26-team-40.up.railway.app/api/docs

## Project structure

```
client/   React app (Vite)          -> http://localhost:5173
server/   Express API + MongoDB     -> http://localhost:5000/api
docs/     Database schema diagram and other documentation
```

## Run it locally

You need Node.js 22.12+ and the team's MongoDB Atlas connection string.

**Server**
```bash
cd server
npm install
cp .env.example .env     # then fill in the values (see below)
npm run dev
```
Open http://localhost:5000/api/health to check it. The API docs (Swagger) are at http://localhost:5000/api/docs.

`server/.env` needs:

| Name | What it is |
|---|---|
| `MONGO_URI` | The team's Atlas connection string |
| `CLIENT_URL` | `http://localhost:5173` |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Two different long random strings. Make one with `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`. Without them, login doesn't work. |
| `AI_API_KEY` | A Google Gemini key, for the AI summary |
| `GOOGLE_CLIENT_ID` | For "Sign in with Google". Ask Member 1 for it, and put the same value as `VITE_GOOGLE_CLIENT_ID` in `client/.env`. Without it the Google button is hidden. |

**Client** (in a second terminal)
```bash
cd client
npm install
npm run dev
```
Open http://localhost:5173.

**Demo data:** `npm run seed:demo` in `server/` adds 8 communities, 32 users, 42 posts with drawn images, 100 comments in threads and votes, so the site looks alive. All of it is made up (`server/src/seed/demoContent.js`). It only adds: if the demo data is already there it changes nothing. `npm run seed:demo:remove` removes exactly that data (plus anything people did on it, like comments on demo posts) and nothing else. The local site and the live site share one database, so seeding fills both.

**Old post images:** images uploaded before they were stored in the database are files on the uploader's laptop. Whoever uploaded them runs `npm run move-images` in `server/` once to move them into MongoDB.

**Tests:** `npm run test:votes` in `server/` sends 50 votes to one post at the same time and checks the score is still right (about 2 minutes, uses a separate test database).

## Deployment

The whole site runs as **one** Node service: in production the Express server also sends the built React app, so the site and the API share one address and the login cookies just work. Images are stored in MongoDB, so nothing is lost when the host restarts.

On [Railway](https://railway.com):

1. **New Project** → **Deploy from GitHub repo** → pick this repo. Railway builds the `main` branch.
2. Railway reads the root `package.json`: it runs `npm run build` (installs both parts and builds React), then `npm start`.
3. In the service → **Variables**, add: `NODE_ENV=production`, `MONGO_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `AI_API_KEY`, `GOOGLE_CLIENT_ID`, `VITE_GOOGLE_CLIENT_ID` (same value), and `CLIENT_URL` (the address from step 4). Railway sets `PORT` itself.
4. **Settings** → **Networking** → **Generate Domain**. Put that `https://…up.railway.app` address in `CLIENT_URL`; Railway redeploys.
5. In MongoDB Atlas → **Network Access**, allow `0.0.0.0/0` (Railway's address changes).
6. For Google sign-in, add the Railway address to **Authorized JavaScript origins** of the Google OAuth client.

Every push to `main` redeploys the site automatically.

## How we work

- Everyone works on their **own branch** and **commits from their own GitHub account**, then opens a pull request into `main`.
- **Before you start working, update your branch:** `git checkout main`, `git pull`, then `git checkout <your-branch>` and `git merge main`.
- Each member owns complete workflows (React page/components + API routes + Mongoose models).
- Routes go in `server/src/routes/<feature>.js`, models in `server/src/models/<Model>.js`, pages and components in `client/src/pages` and `client/src/components`.
- Document every endpoint with an `@openapi` comment above it. It then shows up in Swagger.
- Use the colors in `client/src/styles/theme.css` (`var(--surface)`, `var(--orange)`, ...), not hard-coded colors.
- Protected routes use `requireAuth` from `server/src/middleware/auth.js`: it reads the login cookie and sets `req.user.id`.

## Deliverables

- [x] Codebase on GitHub (this repo)
- [x] Database schema diagram → [docs/schema.md](docs/schema.md)
- [x] API documentation → Swagger at `/api/docs`
- [x] Contributions of each member → table below

## Team and contributions

| Member | Name | Workflows owned |
|---|---|---|
| 1 | Omar Mohamed Serag | Sign up, log in, log out (bcrypt passwords, JWT access + refresh tokens in httpOnly cookies, token rotation), Google sign-in, login rate limiting, viewing and editing profiles, avatar upload. Model: `User` |
| 2 | Shahd Maged | Create post (text / image / link, image upload), feed (Hot / New / Top, cursor pagination, infinite scroll), post page, edit/delete own posts, saved posts. Models: `Post`, `SavedPost` ([schema](docs/schema-posts.md)) |
| 3 | Omar Ashraf | Upvote/downvote (one vote per user, transaction + `$inc`, concurrent votes test), comments and nested replies, edit/delete own comments, moderator removal of comments, comment notifications, notification bell. Integrated all members' branches. Models: `Vote`, `Comment` ([schema](docs/schema-votes-comments.md)) |
| 4 | Ali Elnahrawy | Communities (create, edit, delete), join/leave, private communities with join requests, moderators, removing posts from the feed as a moderator, community page, header and sidebar layout. Model: `Community` |
| 5 | Loujein Fawzy (Logy) | Search (communities and people), AI post summary with Gemini (cached, refreshed after edits), chat between users, notifications. Models: `Summary`, `Message`, `Notification` |

## Features beyond the basic requirements

Chat between users (bonus), notifications with a bell, Google sign-in, refresh tokens with rotation, login rate limiting, avatars, saved posts, image and link posts, Hot sorting and "Top of the day/week/…", infinite scroll, private communities with join requests that moderators approve, multiple moderators per community, AI summaries cached and refreshed after edits, comment sorting and collapsible threads, a concurrent voting test, and a layout that works on phones.

**Who built each one, and what to study for the discussion:** [docs/bonus-features.md](docs/bonus-features.md)
