# Database schema (whole project)

All collections in MongoDB Atlas and how they link. GitHub draws the diagram from the code below.
Each member's detailed notes: [Posts (Member 2)](schema-posts.md), [Votes and comments (Member 3)](schema-votes-comments.md).

![Database schema diagram](schema.png)

The same diagram with every field:

```mermaid
erDiagram
    USER ||--o{ COMMUNITY : "creates (creator)"
    USER }o--o{ COMMUNITY : "joins (members) / moderates (moderators)"
    USER ||--o{ POST : "writes (author)"
    COMMUNITY ||--o{ POST : "contains (community)"
    USER ||--o{ SAVED_POST : "saves (user)"
    POST ||--o{ SAVED_POST : "is saved in (post)"
    USER ||--o{ VOTE : "votes (user)"
    POST ||--o{ VOTE : "gets (post)"
    USER ||--o{ COMMENT : "writes (author)"
    POST ||--o{ COMMENT : "has (post)"
    COMMENT ||--o{ COMMENT : "has replies (parent)"
    POST ||--o| SUMMARY : "has (post)"
    POST ||--o| IMAGE : "shows (imageUrl)"
    USER ||--o{ IMAGE : "uploads (uploader)"
    USER ||--o{ MESSAGE : "sends (sender) / gets (recipient)"
    USER ||--o{ NOTIFICATION : "gets (recipient) / causes (actor)"

    USER {
        ObjectId _id PK
        string username "unique, 3-20 chars"
        string email "unique"
        string password "bcrypt hash, never sent"
        string googleId "Google sign-in, unique"
        string displayName
        string bio
        string avatarUrl "data: URL"
        string refreshToken "sha256 hash, never sent"
    }

    COMMUNITY {
        ObjectId _id PK
        string name "unique, lowercase"
        string description
        ObjectId creator FK "User"
        boolean isPrivate
        ObjectId_array members FK "Users"
        ObjectId_array moderators FK "Users"
        array joinRequests "user, status pending|approved|rejected, requestedAt, reviewedAt"
        number memberCount
    }

    POST {
        ObjectId _id PK
        string title
        string type "text | image | link"
        string body
        string imageUrl "/api/uploads/images/id"
        string linkUrl
        ObjectId author FK "User"
        ObjectId community FK "Community"
        number score "changed by votes ($inc)"
        number commentCount "changed by comments ($inc)"
        number hotScore "for Hot sorting"
        boolean isDeleted "author deleted it"
        boolean isRemoved "a moderator removed it"
        date editedAt
    }

    SAVED_POST {
        ObjectId _id PK
        ObjectId user FK "User"
        ObjectId post FK "Post"
    }

    VOTE {
        ObjectId _id PK
        ObjectId user FK "User"
        ObjectId post FK "Post"
        number value "1 or -1"
    }

    COMMENT {
        ObjectId _id PK
        ObjectId post FK "Post"
        ObjectId author FK "User"
        ObjectId parent FK "Comment, null = top-level"
        string body "max 10000"
        string requestId "stops duplicate comments"
        boolean isDeleted "shows [deleted]"
        boolean isRemoved "shows [removed]"
        date editedAt
    }

    SUMMARY {
        ObjectId _id PK
        ObjectId post FK "Post, unique"
        string summary "AI text"
        string aiModel
        date sourceUpdatedAt "post version it summarizes"
    }

    IMAGE {
        ObjectId _id PK
        binary data "image bytes, max 5 MB"
        string contentType
        ObjectId uploader FK "User"
    }

    MESSAGE {
        ObjectId _id PK
        string conversationKey "both user ids, sorted"
        ObjectId sender FK "User"
        ObjectId recipient FK "User"
        string text "max 1000"
    }

    NOTIFICATION {
        ObjectId _id PK
        ObjectId recipient FK "User"
        ObjectId actor FK "User"
        string type "comment | reply | message"
        ObjectId post FK "Post, for comment / reply"
        string text
        boolean read
    }
```

Every collection also has `createdAt` and `updatedAt` (Mongoose `timestamps`).

## Indexes

| Collection | Index | Why |
|---|---|---|
| users | `username` unique, `email` unique, `googleId` unique sparse | No two accounts with the same name, email or Google account |
| communities | `name` unique | One community per name |
| posts | `{ createdAt: -1, _id: -1 }`, `{ score: -1, _id: -1 }`, `{ hotScore: -1, _id: -1 }`, and the same with `community: 1` first | New, Top and Hot sorting with cursor pagination |
| savedposts | `{ user: 1, post: 1 }` unique | A post is saved once per user |
| votes | `{ user: 1, post: 1 }` unique | One vote per user per post, even under concurrent requests |
| comments | `{ post: 1, createdAt: 1 }` | Load a post's whole thread with one query |
| comments | `{ author: 1, requestId: 1 }` unique, partial | A double click does not save the comment twice |
| summaries | `post` unique | One cached summary per post |
| messages | `{ conversationKey: 1, _id: -1 }` | Load a conversation, newest first |
| notifications | `{ recipient: 1, _id: -1 }`, `{ recipient: 1, read: 1 }` | My newest notifications, and the unread count |
