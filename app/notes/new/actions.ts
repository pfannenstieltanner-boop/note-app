"use server";

import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { insertNote } from "@/lib/notes";

export async function createNote(title: string, contentJson: string): Promise<string> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Unauthorized");

  const id = crypto.randomUUID();
  insertNote({ id, user_id: session.user.id, title, content_json: contentJson });
  return id;
}
