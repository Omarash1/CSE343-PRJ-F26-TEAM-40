# Private-community join requests

Private communities show their posts only to members. Joining directly is refused; instead the flow below is implemented (`POST /:name/join-request`, `GET /:name/join-requests`, `PATCH /:name/join-requests/:userId`):

1. A non-member submits `POST /api/communities/:name/requests`.
2. The server stores one pending request per user and community.
3. A creator or moderator reviews requests in a protected moderator endpoint.
4. Approving a request adds the user to `members` and increments `memberCount` atomically.
5. Rejecting a request records the decision without adding the user.
6. Private posts remain inaccessible until approval.

This design keeps private content protected while allowing users to discover a community through an invite or approved directory listing.
