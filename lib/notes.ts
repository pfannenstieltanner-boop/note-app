import { run } from "@/lib/db";

export type Note = {
  id: string;
  user_id: string;
  title: string;
  content_json: string;
  is_public: number;
  public_slug: string | null;
  created_at: string;
  updated_at: string;
};

export function insertNote(note: Pick<Note, "id" | "user_id" | "title" | "content_json">) {
  run(
    `INSERT INTO notes (id, user_id, title, content_json) VALUES (?, ?, ?, ?)`,
    [note.id, note.user_id, note.title, note.content_json],
  );
}
