# Database schema: Votes and Comments (Member 3)

Member 3's models and how they link to the other members' models.
GitHub draws this diagram from the code below.

```mermaid
erDiagram
    USER ||--o{ VOTE : "votes (user)"
    POST ||--o{ VOTE : "gets (post)"
    USER ||--o{ COMMENT : "writes (author)"
    POST ||--o{ COMMENT : "has (post)"
    COMMENT ||--o{ COMMENT : "has replies (parent)"

    VOTE {
        ObjectId _id PK
        ObjectId user FK "User who voted"
        ObjectId post FK "the Post"
        number value "1 = upvote, -1 = downvote"
        date createdAt
        date updatedAt
    }

    COMMENT {
        ObjectId _id PK
        ObjectId post FK "the Post it belongs to"
        ObjectId author FK "User who wrote it"
        ObjectId parent FK "the Comment it replies to, null = top-level"
        string body "required, max 10000"
        boolean isDeleted "author deleted it -> [deleted]"
        boolean isRemoved "a moderator removed it -> [removed]"
        date editedAt "shows (edited)"
        date createdAt
        date updatedAt
    }

    POST {
        ObjectId _id PK
        number score "sum of all vote values, changed with $inc"
        number commentCount "changed with $inc"
    }

    USER {
        ObjectId _id PK
        string username
    }
```

## Indexes

| Collection | Index | Why |
|---|---|---|
| votes | `{ user: 1, post: 1 }` **unique** | A user has at most one vote on a post, even if two requests arrive together |
| comments | `{ post: 1, createdAt: 1 }` | Load all comments of a post in one query, already in order |

## How a vote changes the score

`PUT /api/posts/:id/vote` with `{ value: 1 | -1 | 0 }` runs one MongoDB transaction:

1. Read the user's old vote (0 if there is none).
2. Save the new vote, or delete it when `value` is 0.
3. `$inc` the post's score by `new - old` (for example, switching from +1 to -1 is -2), then update `hotScore`.

If two transactions change the same vote or post at the same time, MongoDB reports a write conflict
and `withTransaction()` runs the losing one again with fresh data. So the score always equals the sum of the votes.
`server/test/votes.test.js` checks this by sending 50 votes at once (`npm run test:votes`).

## How the comment tree is loaded

Each comment stores only its `parent`. `GET /api/posts/:postId/comments` reads all the post's comments
with one query, then builds the tree in memory: every comment is put in an object by id, and each one is
added to its parent's `replies`. This works for any depth and needs no extra queries.
