# Technical Specification – Note Taking Web App

## 1. Overview

A web application where authenticated users can create, view, edit, delete, and publicly share rich-text notes. Notes are created with TipTap, stored as JSON in a SQLite database, and rendered in the browser with formatting.

### Core Features

- User authentication (sign up, login, logout) via better-auth
- Authenticated note management (CRUD)
- Rich text editor using TipTap with:
  - Bold, Italic
  - Heading levels (H1–H3) + normal text
  - Inline code + code blocks
  - Bullet lists
  - Horizontal rules
- Public sharing of notes via a public URL (### Tech Stack

- Next.js (App Router) + Bun runtime
- TypeScript
- TailwindCSS
- SQLite via Bun's built-in SQLite client with raw SQL

---

## 2. Architecture

### 2.1 High-Level Architecture

- **Frontend & Backend:** Next.js (App Router)
  - Server components for data fetching
  - Client components for TipTap editor and interactive UI
  - Route Handlers (`app/api/.../route.ts`) for JSON APIs
- **Runtime:** Bun (for dev & production)
- **Database:** Single SQLite file (e.g., `data/app.db`) accessed via Bun's built-in SQLite client
- **Auth:** better-auth integrated into Next.js (middleware + server helpers)

### 2.2 Application Layers

**Presentation layer**

- Next.js pages and components
- TailwindCSS for styling
- TipTap editor component

**API layer**

- REST-like JSON endpoints for notes CRUD & sharing

**Data access layer**

- Raw SQL queries executed via Bun's SQLite client
- A small helper module for DB access

---

## 3. Functional Requirements

### 3.1 Authentication

Users can:

- Register (email + password, minimum validation)
- Log in / log out

Authentication state is accessible on server (for SSR) and on client (for protected UI).

Unauthenticated users:

- Can access public shared note URLs (read-only)
- Cannot access dashboard or personal notes

### 3.2 Notes Management (Authenticated)

**Create a new note:**

- Default title: `"Untitled note"`
- Default empty TipTap document

**View a list of own notes:**

- Show title, last updated at, shared status

**View a single note:**

- Load editor with stored TipTap JSON document

**Update note:**

- Change title
- Change content (TipTap JSON)
- Auto-update `updated_at`

**Delete note:**

- Hard delete

### 3.3 Note Sharing

Users can toggle note "public sharing":

**When enabled:**

- Note gets a unique public slug (e.g. `abcdef1234`)
- Accessible via `/p/{slug}` for anonymous users

**When disabled:**

- Public URL returns 404 / "Note not found"

**Public page rendering:**

- Reads note from DB by `public_slug`
- Shows title and content in read-only mode
- No editing or owner information necessary

---

## 4. Non-Functional Requirements

| Concern             | Requirement                                                                                                          |
| ------------------- | -------------------------------------------------------------------------------------------------------------------- |
| **Performance**     | Notes list & note view load under ~300 ms for typical DB sizes                                                       |
| **Security**        | All note operations scoped to authenticated user's `user_id`; public notes are read-only with no leaked private data |
| **Reliability**     | Graceful handling of DB errors                                                                                       |
| **Maintainability** | Type-safe APIs and DB types; modularized DB and auth helpers                                                         |
| **UX**              | Simple, minimal UI with keyboard-friendly editor                                                                     |

---

## 5. Data Model & Database Schema (SQLite)

### 5.1 better-auth Tables

better-auth manages its own schema. Use the CLI to generate or migrate it:

```bash
bunx --bun @better-auth/cli generate
# or
bunx --bun @better-auth/cli migrate
```

> **Note:** The `--bun` flag is required when using `bun:sqlite` to avoid type errors related to the `bun:sqlite` module.

better-auth will create and manage the following tables automatically:

#### `user`

| Field           | Type    | Description                        |
| --------------- | ------- | ---------------------------------- |
| `id`            | TEXT    | Primary key                        |
| `name`          | TEXT    | Display name                       |
| `email`         | TEXT    | Login email (unique)               |
| `emailVerified` | INTEGER | Whether email is verified (0 or 1) |
| `image`         | TEXT    | Avatar URL (optional)              |
| `createdAt`     | TEXT    | Account creation timestamp         |
| `updatedAt`     | TEXT    | Last update timestamp              |

#### `session`

| Field       | Type | Description                  |
| ----------- | ---- | ---------------------------- |
| `id`        | TEXT | Primary key                  |
| `userId`    | TEXT | Foreign key → `user.id`      |
| `token`     | TEXT | Unique session token         |
| `expiresAt` | TEXT | Session expiry timestamp     |
| `ipAddress` | TEXT | Client IP (optional)         |
| `userAgent` | TEXT | Client user agent (optional) |
| `createdAt` | TEXT | Creation timestamp           |
| `updatedAt` | TEXT | Update timestamp             |

#### `account`

| Field                   | Type | Description                                    |
| ----------------------- | ---- | ---------------------------------------------- |
| `id`                    | TEXT | Primary key                                    |
| `userId`                | TEXT | Foreign key → `user.id`                        |
| `accountId`             | TEXT | Provider-assigned account ID                   |
| `providerId`            | TEXT | Provider name (e.g. `"credential"`)            |
| `accessToken`           | TEXT | OAuth access token (optional)                  |
| `refreshToken`          | TEXT | OAuth refresh token (optional)                 |
| `accessTokenExpiresAt`  | TEXT | Access token expiry (optional)                 |
| `refreshTokenExpiresAt` | TEXT | Refresh token expiry (optional)                |
| `scope`                 | TEXT | OAuth scope (optional)                         |
| `idToken`               | TEXT | OIDC ID token (optional)                       |
| `password`              | TEXT | Hashed password for credential auth (optional) |
| `createdAt`             | TEXT | Creation timestamp                             |
| `updatedAt`             | TEXT | Update timestamp                               |

#### `verification`

| Field        | Type | Description         |
| ------------ | ---- | ------------------- |
| `id`         | TEXT | Primary key         |
| `identifier` | TEXT | Verification target |
| `value`      | TEXT | Value to verify     |
| `expiresAt`  | TEXT | Expiry timestamp    |
| `createdAt`  | TEXT | Creation timestamp  |
| `updatedAt`  | TEXT | Update timestamp    |

### 5.2 Application Table: `notes`

This table is managed by the application (not better-auth):

```sql
CREATE TABLE notes (
  id          TEXT    PRIMARY KEY,
  user_id     TEXT    NOT NULL,
  title       TEXT    NOT NULL,
  content_json TEXT   NOT NULL,
  is_public   INTEGER NOT NULL DEFAULT 0,
  public_slug TEXT    UNIQUE,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES user(id)
);
```

| Field          | Type    | Description                           |
| -------------- | ------- | ------------------------------------- |
| `id`           | TEXT    | Primary key                           |
| `user_id`      | TEXT    | Owner (foreign key → `user.id`)       |
| `title`        | TEXT    | Note title                            |
| `content_json` | TEXT    | Stringified TipTap JSON document      |
| `is_public`    | INTEGER | Public sharing flag (0 or 1)          |
| `public_slug`  | TEXT    | Unique slug for public URL (nullable) |
| `created_at`   | TEXT    | Creation timestamp                    |
| `updated_at`   | TEXT    | Last update timestamp                 |

### 5.3 Indexes

```sql
CREATE INDEX idx_notes_user_id     ON notes(user_id);
CREATE INDEX idx_notes_public_slug ON notes(public_slug);
CREATE INDEX idx_notes_is_public   ON notes(is_public);
```

---

## 6. Backend: DB & API Layer

### 6.1 Auth Configuration

**File:** `lib/auth.ts`

Configure better-auth using Bun's built-in SQLite:

```ts
import { betterAuth } from "better-auth";
import { Database } from "bun:sqlite";

export const auth = betterAuth({
  database: new Database("data/app.db"),
});
```

### 6.2 Database Access Module

**File:** `lib/db.ts`

- Initialize Bun SQLite client with DB file (`data/app.db`)
- Export helper functions:
  - `getDb()` – returns singleton DB connection
  - `query<T>(sql, params?): T[]`
  - `get<T>(sql, params?): T | undefined`
  - `run(sql, params?)`

### 6.3 Note Repository

**File:** `lib/notes.ts`

**TypeScript types:**

```typescript
export type Note = {
  id: string;
  userId: string;
  title: string;
  contentJson: string; // stringified TipTap JSON
  isPublic: boolean;
  publicSlug: string | null;
  createdAt: string;
  updatedAt: string;
};
```

**Repository functions:**

```typescript
createNote(userId: string, data: { title?: string; contentJson?: string }): Promise<Note>
getNoteById(userId: string, noteId: string): Promise<Note | null>
getNotesByUser(userId: string): Promise<Note[]>
updateNote(userId: string, noteId: string, data: Partial<{ title: string; contentJson: string }>): Promise<Note | null>
deleteNote(userId: string, noteId: string): Promise<void>
setNotePublic(userId: string, noteId: string, isPublic: boolean): Promise<Note | null>
getNoteByPublicSlug(slug: string): Promise<Note | null>
```

All functions enforce `user_id = ?` in SQL queries where applicable to prevent cross-user access.

---

## 7. API Design (Next.js Route Handlers)

Base path: `/api/notes`

### 7.1 Authentication

Implement a server helper (e.g. `getCurrentUser()` or `getSession()`) using better-auth.

All `/api/notes` handlers (except public read) must:

- Check auth
- Return `401` if not authenticated

### 7.2 Endpoints

#### `GET /api/notes`

List notes for the current user.

**Response 200:**

```json
[
  {
    "id": "note-id",
    "title": "My Note",
    "isPublic": true,
    "updatedAt": "2025-01-01T12:00:00Z"
  }
]
```

> `contentJson` is omitted from list responses for performance.

---

#### `POST /api/notes`

Create a new note.

**Request body:**

```json
{
  "title": "Optional title",
  "contentJson": { "type": "doc", "content": [] }
}
```

- Defaults: `title = "Untitled note"`, `contentJson = empty TipTap doc`

**Response 201:** Created note object.

---

#### `GET /api/notes/:id`

Get a single note owned by the current user.

**Response:**

- `200` with full note including `contentJson`
- `404` if not found or not owned by user

---

#### `PUT /api/notes/:id`

Update note title and/or content.

**Request body:**

```json
{
  "title": "New title",
  "contentJson": { "type": "doc", "content": [] }
}
```

**Response:**

- `200` with updated note
- `404` if not found

---

#### `DELETE /api/notes/:id`

Delete a note.

**Response:**

- `204` on success
- `404` if not found

---

#### `POST /api/notes/:id/share`

Toggle public sharing for a note.

**Request body:**

```json
{ "isPublic": true }
```

**Behavior:**

- `isPublic = true` and no existing slug → generate slug with `nanoid()`
- `isPublic = false` → set `is_public = 0`, `public_slug = NULL`

**Response 200:**

```json
{
  "id": "note-id",
  "isPublic": true,
  "publicSlug": "abcdef1234"
}
```

### 7.3 Public Note Endpoint

#### `GET /api/public-notes/:slug`

Read-only access to a public note.

**Response 200:**

```json
{
  "title": "Public note",
  "contentJson": { "type": "doc", "content": [] }
}
```

- `404` if slug not found or `is_public = 0`

> Alternative: skip this API endpoint and resolve directly in the `/p/[slug]` server component.

---

## 8. Frontend – Pages & Components

### 8.1 Routes

| Route         | Description                                       |
| ------------- | ------------------------------------------------- |
| `/`           | Landing page with login/signup CTA                |
| `/dashboard`  | Authenticated note list + "Create note" button    |
| `/notes/[id]` | Note editor (TipTap, title, share toggle, delete) |
| `/p/[slug]`   | Public read-only note page                        |

### 8.2 Layout & Navigation

- Global layout: `app/layout.tsx`
  - Header: app name, login/logout, account info, theme toggle
- Auth pages: `app/(auth)/login`, `app/(auth)/register`

### 8.3 Components

**`components/NoteList.tsx`**

- Props: `notes: { id, title, updatedAt, isPublic }[]`
- Renders list with links to `/notes/[id]`

**`components/NoteEditor.tsx`**

- TipTap-based editor
- `onChange` callback updates state and triggers API save

**`components/ShareToggle.tsx`**

- Toggle switch for `isPublic`
- Displays public URL when enabled

**`components/DeleteNoteButton.tsx`**

- Confirms and calls `DELETE /api/notes/:id`

**`components/PublicNoteViewer.tsx`**

- Renders TipTap content in read-only mode (`editable: false`)

---

## 9. TipTap Integration

### 9.1 Extensions

```typescript
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Code from "@tiptap/extension-code";
import CodeBlock from "@tiptap/extension-code-block";

const editor = useEditor({
  extensions: [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
    }),
    Code,
    CodeBlock,
  ],
  content: initialContentJson,
  onUpdate: ({ editor }) => {
    onChange(editor.getJSON());
  },
});
```

Content is stored in the DB as `JSON.stringify(doc)` and loaded via `JSON.parse`.

### 9.2 Toolbar Buttons

| Button          | TipTap command             |
| --------------- | -------------------------- |
| Bold            | `toggleBold()`             |
| Italic          | `toggleItalic()`           |
| H1 / H2 / H3    | `toggleHeading({ level })` |
| Paragraph       | `setParagraph()`           |
| Bullet list     | `toggleBulletList()`       |
| Inline code     | `toggleCode()`             |
| Code block      | `toggleCodeBlock()`        |
| Horizontal rule | `setHorizontalRule()`      |

---

## 10. Styling (TailwindCSS)

- Configure Tailwind in `tailwind.config.ts`
- Minimal design: neutral background, card-like note containers
- Use `@tailwindcss/typography` (`prose` classes) for read-only content rendering

---

## 11. Security Considerations

| Concern              | Mitigation                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------------- |
| **Auth enforcement** | `/dashboard` and `/notes/[id]` check auth server-side; API routes verify session                  |
| **Authorization**    | Every note query in auth context filters by `user_id`                                             |
| **Public slugs**     | Generated with `nanoid()`, 16+ chars to prevent guessing                                          |
| **XSS**              | Data stored as TipTap JSON, not raw HTML; rendered only via TipTap (no `dangerouslySetInnerHTML`) |
| **Rate limiting**    | Optional: per-IP or per-user rate limiting on API routes                                          |

---

## 12. Development Workflow

1. Initialize Next.js app with Bun & TypeScript
2. Set up TailwindCSS
3. Integrate better-auth and configure `lib/auth.ts` with `bun:sqlite`
4. Run `bunx --bun @better-auth/cli generate` to scaffold auth tables
5. Create `notes` table and indexes via `scripts/init-db.ts` or a `.sql` migration file
6. Build DB helpers (`lib/db.ts`) and note repository (`lib/notes.ts`)
7. Implement `/api/notes` and sharing API routes
8. Build dashboard and note editor pages
9. Integrate TipTap editor and toolbar
10. Implement public note page `/p/[slug]`
11. Add polish: loading states, toast messages, error handling
    ply per-IP or per-user rate limiting to API routes if exposed publicly

## 12. Development Workflow

1. Initialize Next.js app with Bun & TypeScript
2. Set up TailwindCSS
3. Integrate better-auth and session handling
4. Implement SQLite DB initialization and migrations (e.g. via a `scripts/init-db.ts` or manual `.sql`)
5. Build DB helpers and note repository
6. Implement `/api/notes` and sharing APIs
7. Build dashboard and note editor pages
8. Integrate TipTap editor and toolbar
9. Implement public note pages `/p/[slug]`
10. Add polish (loading states, toast messages, error handling)
