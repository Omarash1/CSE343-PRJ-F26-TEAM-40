# Bonus and extra features: who built what

The PDF gives **5% for chat**, **5% for deployment**, and **2 marks for each extra feature** (team grade capped at 80%).
Everyone is asked about their own features in the discussion, so study yours from the files listed: what each line does and why it's built that way.

## Bonus items from the PDF

| Bonus | Who | Files | Study this |
|---|---|---|---|
| Chatting feature (5%) | Logy (Member 5) | `server/src/routes/chat.js`, `server/src/services/chat.js`, `server/src/models/Message.js`, `client/src/pages/ChatPage.jsx`, `client/src/pages/ChatList.jsx` | `conversationKey` (both ids sorted, so A→B and B→A share one key), the `$group` aggregation for the conversation list, why the page polls every 3 s and what WebSockets would change, validation (no messages to yourself, max 1000 chars) |
| Deployment (5%) | Omar Ashraf (Member 3) prepared it and deploys it on Railway | `package.json` (root), `server/src/app.js` (production part), `server/src/models/Image.js`, `README.md` → Deployment | One service serves React and the API (same-site cookies), `NODE_ENV=production`, `secure` cookies, `trust proxy`, environment variables instead of secrets in code, Atlas Network Access, why images are stored in MongoDB, why the build installs Vite with `--include=dev` |

## Extra features (+2 marks each)

| Extra feature | Who | Files | Study this |
|---|---|---|---|
| Google sign-in | Omar Mohamed (Member 1) | `server/src/controllers/authController.js` (`googleLogin`), `client/src/pages/LoginPage.jsx` | OAuth: Google gives the client an ID token, the server verifies it with `google-auth-library` and the `GOOGLE_CLIENT_ID` audience, then logs the user in with our own cookies |
| Refresh tokens with rotation | Omar Mohamed (Member 1) | `authController.js` (`refresh`), `server/src/utils/tokens.js`, `client/src/api.js` | Short access token (15 min) + long refresh token (7 days); the refresh token is stored hashed and replaced on every use; `api.js` retries once after a 401 |
| Login rate limiting | Omar Mohamed (Member 1) | `server/src/routes/auth.js` (`loginLimiter`) | 5 attempts per 15 minutes per IP, why (brute-force passwords), `express-rate-limit` |
| Avatar upload | Omar Mohamed (Member 1) | `server/src/routes/users.js`, `server/src/middleware/upload.js`, `userController.js` | multer memory storage, 1 MB limit, image types only, stored as a `data:` URL |
| Saved posts | Shahd Maged (Member 2) | `server/src/models/SavedPost.js`, `posts.js` (`/save`, `/saved`), `client/src/pages/SavedPostsPage.jsx` | Separate collection, unique `{ user, post }` index, duplicate key error 11000 handled as "already saved" |
| Image and link posts | Shahd Maged (Member 2) | `posts.js` (`/images`, create), `client/src/pages/CreatePostPage.jsx` | Three post types, upload first then create the post, URL checks, images stored in MongoDB |
| Hot sorting and "Top of the hour/day/week…" | Shahd Maged (Member 2) | `server/src/utils/hot.js`, `posts.js` (`SORT_FIELDS`, `TIME_RANGES`), `client/src/components/SortMenu.jsx` | Reddit's hot formula (log10 of the score + time), why `hotScore` is stored and indexed, the time filter on `createdAt` |
| Infinite scroll | Shahd Maged (Member 2) | `client/src/components/PostList.jsx`, `server/src/utils/cursor.js` | `IntersectionObserver` on an empty div at the end of the list, loading the next page with `nextCursor`, why cursor pagination never skips or repeats posts |
| Private communities with join requests | Ali Elnahrawy (Member 4) | `server/src/controllers/communityController.js` (`requestToJoin`, `getJoinRequests`, `reviewJoinRequest`), `server/src/models/Community.js` (`joinRequests`), `posts.js` (`canSee`), `client/src/pages/CommunityPage.jsx` | Private communities are listed and found in search like Reddit, with a lock badge, but only members see their posts; joining directly is refused (`isPrivate: { $ne: true }` in the join query), so outsiders send a request that a moderator approves or rejects; `$elemMatch` and the positional `$` update |
| Multiple moderators, removing posts from the feed | Ali Elnahrawy (Member 4) | `communityController.js` (`addModerator`, `removeModerator`), `server/src/middleware/communityModeration.js`, `client/src/components/PostCard.jsx` (`removePost`), `client/src/pages/CommunityPage.jsx` | Creator vs moderators, a member must join before becoming a moderator, the middleware that checks moderator rights, the "Remove post" menu item |
| Editing and deleting a community | Ali Elnahrawy (Member 4) | `communityController.js` (`updateCommunity`, `deleteCommunity`) | Renaming checks the new name is free; deleting hides the community's posts |
| Notifications | Logy (Member 5), connected to comments by Omar Ashraf (Member 3) | `server/src/routes/notifications.js`, `server/src/services/notifications.js`, `server/src/models/Notification.js`, `comments.js` (`createNotification`) | No notification to yourself, one unread "new message" per sender, the unread count index, why a failed notification never breaks the comment or message |
| AI summary cache and refresh after edits | Logy (Member 5) | `server/src/routes/summary.js`, `server/src/services/ai.js`, `server/src/models/Summary.js` | First call asks Gemini and saves; later calls return the saved one unless the post changed (`sourceUpdatedAt`); retries and a fallback model |
| Notification bell and Messages link | Omar Ashraf (Member 3) | `client/src/components/NotificationBell.jsx`, `client/src/components/Header.jsx` | Polling the unread count every 30 s, `clearInterval` in the `useEffect` cleanup, marking as read when opened |
| Concurrent voting test | Omar Ashraf (Member 3) | `server/test/votes.test.js` | `Promise.all` sends 50 votes at once; the score must equal the sum of the saved votes |
| Comment sorting and collapsible threads | Omar Ashraf (Member 3) | `server/src/routes/comments.js` (`sort`), `client/src/components/Comment.jsx` | `?sort=new|old`, collapse state in each `Comment` |
| Instant vote feedback | Omar Ashraf (Member 3) | `client/src/components/VoteButtons.jsx` | Optimistic update under 0.1 s (HCI), undo on error |
| Phone layout | Omar Ashraf (Member 3) | `client/src/styles/theme.css` (end of file) | Media query at 760px, why it sits at the end of the file (later CSS rules win) |
