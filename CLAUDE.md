# CLAUDE.md

We're building the app described in @spec.md. Read that file for general architectural tasks for to double-check the exact database structure, tech stack, or application architecture.

Keep your replies extremely concise and focus on conveying the key information. No unneccesary fluff, no long code snippets.

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Whenever working with any third-party library, or something similar, you MUST look up the official documentation to ensure that you're working with up-to-date information.
Use the DocsExplorer subagent for efficient documentation lookup.

## Commands

```bash
bun run dev      # Start dev server at localhost:3000
bun run build    # Production build
bun run lint     # Run ESLint
```

**Database setup (run once):**

```bash
bunx --bun @better-auth/cli generate   # Scaffold better-auth tables
bunx --bun @better-auth/cli migrate    # Apply auth schema migrations
```

> The `--bun` flag is required to avoid type errors with `bun:sqlite`.

## Architecture

This is a **Next.js App Router** note-taking app using **Bun** as the runtime. There are no tests.

### Key layers

| Layer           | Location                                                            |
| --------------- | ------------------------------------------------------------------- |
| Auth config     | `lib/auth.ts` (better-auth + `bun:sqlite`)                          |
| DB access       | `lib/db.ts` (singleton SQLite connection, raw SQL helpers)          |
| Note repository | `lib/notes.ts` (CRUD + sharing, always scopes queries to `user_id`) |
| API routes      | `app/api/notes/` and `app/api/public-notes/`                        |
| Pages           | `/dashboard`, `/notes/[id]`, `/p/[slug]`                            |

### Database

Single SQLite file at `data/app.db`. better-auth manages its own tables (`user`, `session`, `account`, `verification`). The app owns the `notes` table:

```sql
CREATE TABLE notes (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, title TEXT NOT NULL,
  content_json TEXT NOT NULL, is_public INTEGER NOT NULL DEFAULT 0,
  public_slug TEXT UNIQUE, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
```

### Auth

better-auth handles auth. Use a `getCurrentUser()` / `getSession()` server helper for all protected API routes and server components. Every note query must filter by `user_id` to prevent cross-user access.

### TipTap

Notes are stored as `JSON.stringify(editor.getJSON())` and loaded via `JSON.parse`. Content is never stored or rendered as raw HTML — always use TipTap's renderer (`editable: false` for read-only views).

### Public sharing

Public notes are accessible at `/p/[slug]` with no auth. Slugs are generated with `nanoid()` (16+ chars). When `is_public = 0`, the public URL returns 404.

## Spec

The full technical specification is in `spec.md` — consult it for detailed API contracts, data model, component interface, and security requirements.
