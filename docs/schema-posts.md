# Database schema: Posts (Member 2)

Member 2's models and how they link to the other members' models.
GitHub draws this diagram from the code below. `schema-posts.png` is the same diagram as an image.

```mermaid
erDiagram
    USER ||--o{ POST : "writes (author)"
    COMMUNITY ||--o{ POST : "contains (community)"
    USER ||--o{ SAVED_POST : "saves (user)"
    POST ||--o{ SAVED_POST : "is saved in (post)"

    POST {
        ObjectId _id PK
        string title "required, max 300"
        string type "text | image | link"
        string body "text posts, max 40000"
        string imageUrl "image posts"
        string linkUrl "link posts, http(s) only"
        ObjectId author FK "User (Member 1)"
        ObjectId community FK "Community (Member 4)"
        number score "upvotes - downvotes (Member 3 updates it)"
        number commentCount "Member 3 updates it"
        number hotScore "Reddit hot formula, for Hot sorting"
        boolean isDeleted "author deleted it (soft delete)"
        boolean isRemoved "a moderator removed it (Member 4)"
        date editedAt "shows (edited)"
        date createdAt
        date updatedAt
    }

    SAVED_POST {
        ObjectId _id PK
        ObjectId user FK "User who saved it"
        ObjectId post FK "the saved Post"
        date createdAt "when it was saved"
    }

    USER {
        ObjectId _id PK
        string username
    }

    COMMUNITY {
        ObjectId _id PK
        string name
        boolean isPrivate
    }
```

## Indexes

| Collection | Index | Why |
|---|---|---|
| posts | `{ createdAt: -1, _id: -1 }` | Sort by **New** |
| posts | `{ score: -1, _id: -1 }` | Sort by **Top** |
| posts | `{ hotScore: -1, _id: -1 }` | Sort by **Hot** |
| posts | the same 3, starting with `community: 1` | The same sorts on one community's page |
| savedposts | `{ user: 1, post: 1 }` **unique** | A user can't save the same post twice |
| savedposts | `{ user: 1, createdAt: -1, _id: -1 }` | "My saved posts", newest first |

`_id` is the last field of every sort index. It breaks ties between posts with the same value, so the order is always the same and cursor pagination never skips or repeats a post.
