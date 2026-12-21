# Reddit Clone — CSE343 Web Development, Fall 26 (Team 40)

A minimal Reddit clone built with the MERN stack (MongoDB, Express, React, Node).

## Project structure

```
client/   React app (Vite)          -> http://localhost:5173
server/   Express API + MongoDB     -> http://localhost:5000/api
docs/     Database schema diagram and other documentation
```

## Run it locally

You need Node.js 20+ and a MongoDB Atlas connection string (ask the team for it).

**Server**
```bash
cd server
npm install
cp .env.example .env     # then put the real MONGO_URI in .env
npm run dev
```
Open http://localhost:5000/api/health to check it. The API docs (Swagger) are at http://localhost:5000/api/docs.

The concurrent voting test (sends 50 votes at the same time and checks the score) runs with `npm run test:votes` in `server/`.

**Client** (in a second terminal)
```bash
cd client
npm install
npm run dev
```
Open http://localhost:5173.

## How we work

- Everyone works on their **own branch** (`member1-auth`, `member2-posts`, ...) and **commits from their own GitHub account**.
- Open a pull request into `main` every few days. Don't push directly to `main`.
- Each member owns complete workflows (React page/components + API routes + Mongoose models).
- Put your routes in `server/src/routes/<feature>.js`, your models in `server/src/models/<Model>.js`, and your pages/components in `client/src/pages` and `client/src/components`.
- Document every endpoint you write with an `@openapi` comment above it (see `server/src/routes/health.js`). It then shows up in Swagger.
- Use the colors in `client/src/styles/theme.css` (`var(--surface)`, `var(--orange)`, ...), not hard-coded colors.
- Until real login is done, protected routes use `requireAuth` from `server/src/middleware/auth.js`. Send the header `x-user-id: <a user id>` to act as that user.

## Deliverables

- [ ] Codebase on GitHub (this repo)
- [ ] Database schema diagram → `docs/`
- [ ] API documentation → Swagger at `/api/docs`
- [ ] Contributions of each member → table below

## Team and contributions

| Member | Name | Workflows owned |
|---|---|---|
| 1 | | Sign up / log in / log out, Google sign-in, profile, deployment |
| 2 | Shahd Maged | Create post (text / image / link, image upload), feed (Hot / New / Top, cursor pagination, infinite scroll), post page, edit/delete own posts, saved posts. Models: `Post`, `SavedPost` ([schema](docs/schema-posts.md)) |
| 3 | | Upvote/downvote, comments + nested replies, edit/delete comments |
| 4 | | Communities, join/leave, moderation, header and sidebar layout |
| 5 | | Search, AI post summary, chat, notifications |
