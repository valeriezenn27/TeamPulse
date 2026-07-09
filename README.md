# TeamPulse (Phase 1 + 2 + 3 + 4) — internal employee platform

An internal employee platform for any organization: registration/login, employee
directory, profiles, peer feedback with recipient-controlled visibility, a
company-wide social feed with likes/resharing/follows, and groups. The
organization's name and email domain are configurable — see Setup below.

See `PLAN.md` for the full roadmap and database design.

## Prerequisites
- Node.js 18+
- A MongoDB instance (local `mongod`, Docker, or MongoDB Atlas)

## Setup

```bash
npm install
cp .env.example .env.local
```

Edit `.env.local`:

```
MONGODB_URI=mongodb://localhost:27017/teampulse
NEXTAUTH_SECRET=<generate with: openssl rand -base64 32>
NEXTAUTH_URL=http://localhost:3000

# Organization branding — shown in the UI and used by the seed script
NEXT_PUBLIC_ORG_NAME=Your Organization
NEXT_PUBLIC_ORG_EMAIL_DOMAIN=example.com
```

Seed demo accounts (optional, requires MongoDB to be reachable):

```bash
npm run seed
```

This creates three accounts at your configured `NEXT_PUBLIC_ORG_EMAIL_DOMAIN`
(`example.com` by default), all with password `TeamPulse123!`:
- admin@example.com
- jane.doe@example.com
- john.smith@example.com

Safe to re-run — it skips any account that already exists. Change or remove these
before any real rollout.

Run the dev server:

```bash
npm run dev
```

Open http://localhost:3000 — you'll be redirected to `/login`. Log in with one of
the seeded accounts above, or click "Register" to create your own.

## Comments
- Comment on any post you can see (respects the same private-group visibility
  as the post itself)
- Delete your own comments
- Comment count shown on every post; comments load on demand when expanded

## What's in Phase 4
- Create a group (`/groups`), public or private; you become its owner
- Join / leave any group instantly; owners delete instead of leaving
- Post inside a group (`/groups/[id]`) — visible only there, never in the main feed
- Private groups hide their posts and members from non-members
- Owner can delete their group (cascades: posts, likes, uploaded images)

## What's in Phase 3
- Like / unlike posts (with a live count)
- Reshare a post to your own feed in one click (credits the original author)
- Share — copies a link to the post (`/posts/[id]`) to your clipboard
- Follow / unfollow colleagues (from their profile or the directory); profile
  pages show follower/following counts
- Feed tabs: "Everyone" (global) and "Following" (people you follow + yourself)

## What's in Phase 2
- Global feed (`/feed`) — newest posts first
- Post text, a photo (real file upload, saved to `public/uploads`), or a link
  (auto-fetches a title/description/thumbnail preview)
- Delete your own posts

## What's in Phase 1
- Register / log in / log out (NextAuth Credentials + JWT, bcrypt hashing)
- Employee directory with search (`/dashboard`)
- Public profile page — always shows only feedback the recipient made visible (`/profile/[id]`)
- Edit my profile — name, department, job title, bio, avatar URL (`/profile/edit`)
- Give feedback to any colleague from their profile page
- My received feedback page — full inbox (visible + hidden) with show/hide toggle (`/feedback/received`)
- Feedback given page — delete feedback you sent (`/feedback/given`)

## Not yet built (future phases — see PLAN.md)
AWS SSO login, notifications, and admin/moderation tools.

## Notes on auth
Phase 1 uses local email/password auth so the app is fully testable without an
AWS account. Swapping in real AWS SSO (IAM Identity Center or Cognito, SAML/OIDC)
is planned for Phase 5 and will require your AWS tenant details (metadata URL or
client ID/secret, callback domain).
