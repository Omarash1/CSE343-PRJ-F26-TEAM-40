# Private-community join requests

Private communities are visible only to members. Nobody can join one alone: a moderator adds members by username (`POST /api/communities/:name/members`). A future join-request flow could use these rules:

1. A non-member submits `POST /api/communities/:name/requests`.
2. The server stores one pending request per user and community.
3. A creator or moderator reviews requests in a protected moderator endpoint.
4. Approving a request adds the user to `members` and increments `memberCount` atomically.
5. Rejecting a request records the decision without adding the user.
6. Private posts remain inaccessible until approval.

This design keeps private content protected while allowing users to discover a community through an invite or approved directory listing.
