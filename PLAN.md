# TeamPulse — Implementation Plan (internal employee platform)

## What it is
An internal web app for any organization's employees to: give/receive feedback (with
recipient-controlled visibility), and — in later phases — post updates, follow
colleagues, like/share/reshare posts, and organize into groups. The organization's
name and email domain are configurable via `NEXT_PUBLIC_ORG_NAME` and
`NEXT_PUBLIC_ORG_EMAIL_DOMAIN` (see README).

## Tech stack (MVP)
- Next.js 14 (App Router, TypeScript) — single app for frontend + API routes
- MongoDB + Mongoose
- NextAuth.js, Credentials provider, JWT sessions, bcrypt password hashing
  (AWS SSO is deferred — see Phase 5)
- Tailwind CSS, hand-rolled shadcn-style UI primitives

## Phase roadmap
1. **Phase 1 (this build):** Registration/login, employee profiles, feedback
   (give, receive, sender can delete, recipient can hide/show on their profile).
2. **Phase 2:** Social feed — text/photo/link posts, delete own posts.
3. **Phase 3:** Likes, share/reshare, follow/unfollow, personalized feed.
4. **Phase 4:** Groups — create, join/leave, post inside a group.
5. **Phase 5:** Swap Credentials auth for AWS SSO (IAM Identity Center / Cognito
   SAML or OIDC), notifications, admin/moderation tools.

## Database design (MongoDB collections)

### `users`
| field | type | notes |
|---|---|---|
| _id | ObjectId | |
| name | string | |
| email | string | unique, login identifier |
| passwordHash | string | bcrypt, Phase 1 only — replaced by SSO identity in Phase 5 |
| department | string | optional |
| jobTitle | string | optional |
| avatarUrl | string | optional |
| bio | string | optional |
| createdAt / updatedAt | Date | |

### `feedbacks` (Phase 1)
| field | type | notes |
|---|---|---|
| _id | ObjectId | |
| fromUser | ObjectId → users | who gave it |
| toUser | ObjectId → users | who receives it |
| message | string | |
| visibility | enum `visible`\|`hidden` | default `visible`; **only `toUser` may change this** |
| createdAt / updatedAt | Date | |

### `posts` (Phase 2 — built)
| field | type | notes |
|---|---|---|
| _id | ObjectId | |
| author | ObjectId → users | |
| content | string | optional if a photo or link is attached |
| imageUrl | string | set when a photo is uploaded (`/uploads/...`, stored on local disk) |
| linkUrl | string | set when a link is shared |
| linkPreview | { title, description, image } | fetched server-side via Open Graph tags at post time |
| createdAt / updatedAt | Date | |

`groupId` is deferred to Phase 4 and will be added when groups are built.

### `posts.originalPost` (Phase 3 — built)
Optional `ObjectId → posts`, set when a post is a reshare of another post. Always
points at the root original — resharing a reshare is flattened one level rather
than chaining. Like counts are tracked per post document, so a reshare's likes
are independent of the original's.

### `likes` (Phase 3 — built)
_id, post→posts, user→users, createdAt — unique index on (post, user)

### `follows` (Phase 3 — built)
_id, follower→users, following→users, createdAt — unique index on (follower, following)

### `comments` (built)
| field | type | notes |
|---|---|---|
| _id | ObjectId | |
| post | ObjectId → posts | |
| author | ObjectId → users | |
| content | string | required, max 2000 chars |
| createdAt / updatedAt | Date | |

Comments follow the same private-group access rule as post permalinks (only
group members may read/write comments on a private group's posts), and are
cascade-deleted when their post or the post's group is deleted.

### `groups` (Phase 4 — built)
| field | type | notes |
|---|---|---|
| _id | ObjectId | |
| name | string | |
| description | string | optional |
| owner | ObjectId → users | creator; cannot leave the group, only delete it |
| members | ObjectId[] → users | self-service join/leave, includes the owner |
| isPrivate | boolean | private groups hide posts + member list from non-members |
| createdAt / updatedAt | Date | |

### `posts.group` (Phase 4 — built)
Optional `ObjectId → groups`. Group posts reuse the `posts` collection rather than
a separate one, and are excluded from the main feed's `posts.find()` queries —
they only ever render on their group's own page. Posts inside a group cannot be
reshared to the main feed (this would leak private-group content outside the
group), and direct permalinks (`/posts/[id]`) to a private group's post are
blocked for non-members.

## Phase 1 scope (built)
1. Register (name, email, password, department, job title)
2. Login (NextAuth Credentials, JWT session)
3. Logout
4. Current user session (NextAuth session, used across pages/Navbar)
5. User profile page (`/profile/[id]`)
6. Edit my profile (`/profile/edit`, `PATCH /api/users/me`)
7. User directory/search (`/dashboard`, search by name/department/job title)
8. Give feedback to another user (`GiveFeedbackForm` on a colleague's profile)
9. My received feedback page (`/feedback/received` — full inbox, visible + hidden)
10. Show feedback on my public profile (visibility toggle → `visible`)
11. Hide feedback from my public profile (visibility toggle → `hidden`)
12. Public profile page showing only visible feedback (`/profile/[id]` always
    filters to `visibility: visible`, even when the owner views it — full inbox
    management lives on the "My Received Feedback" page instead)

Also kept from the original build: `/feedback/given` (sender can delete feedback
they gave) — not one of the 12 required items, but complements #8 without
touching posts/likes/follow/groups.

## Explicitly out of scope for Phase 1
AWS SSO, posts/feed, likes, follow/unfollow, share/reshare, groups.
These follow in Phases 2–5 per the roadmap above.

## Phase 2 scope (built)
- Global feed (`/feed`), newest posts first, visible to every registered employee
- Compose a post: text, and optionally **one** attachment — a photo or a link (not both)
- Photo posts: real file upload (JPEG/PNG/GIF/WEBP, 5MB max) saved to `public/uploads`
  on the server's local disk and served as a static file. Not committed to git.
- Link posts: pasting a URL fetches a rich preview (title, description, thumbnail)
  by scraping the target page's Open Graph / meta tags server-side, with basic
  SSRF guards (blocks localhost/private-network hosts) and a request timeout
- Delete your own post (hard delete; best-effort cleanup of its uploaded image file)

## Explicitly out of scope for Phase 2
Likes, share/reshare, follow/unfollow, personalized/filtered feed,
groups. These follow in Phases 3–4.

## Phase 3 scope (built)
- Like / unlike any post, with a live like count
- Reshare a post: one-click repost that shows up on your own feed/profile,
  crediting the original author, and pointing at the root original if you
  reshare a reshare. If the original is later deleted, reshares show an
  "Original post is no longer available" placeholder rather than disappearing.
- Share: copies a permalink to the post (`/posts/[id]`) to your clipboard
- Follow / unfollow colleagues from their profile or the employee directory;
  profile pages show follower/following counts
- Personalized feed: `/feed` now has "Everyone" and "Following" tabs — the
  Following tab shows posts from people you follow plus your own posts

## Explicitly out of scope for Phase 3
Groups, notifications. These follow in Phase 4+.

## Phase 4 scope (built)
- Create a group (name, description, public or private) — creator becomes owner
- Join / leave any group instantly (self-service, no invite or approval flow)
- Owners can't leave their own group (must delete it instead)
- Owners can delete their group, which cascades: deletes the group's posts,
  those posts' likes, and any locally-uploaded images for them
- Post inside a group — only members can post; group posts only appear on the
  group's own page (`/groups/[id]`), never in the main `/feed`
- Private groups hide their posts and member list from non-members; joining
  itself is still instant/self-service even for private groups
- Group posts can't be reshared to the main feed, and direct permalinks to a
  private group's post are blocked for non-members — both to prevent private
  content leaking outside the group

## Known limitations (acceptable for an internal MVP, revisit later)
- Liking a post doesn't re-check private-group membership (only viewing/reshare/
  permalink do) — a non-member who somehow has a post ID could still like it.
- No invite/request-to-join flow for private groups — anyone can self-join.

## Comments (built)
- Comment on any post the viewer can see (respects private-group visibility)
- Delete your own comments
- Comment count surfaced wherever posts render; comment list loads on demand

## Explicitly out of scope for Phase 4
Notifications, admin/moderation tools, AWS SSO. These follow in Phase 5.
