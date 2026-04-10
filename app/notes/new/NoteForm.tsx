"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { createNote } from "./actions";
import { EditorToolbar } from "./EditorToolbar";

export function NoteForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const editor = useEditor({
    extensions: [StarterKit],
    immediatelyRender: false,
  });

  function handleTitleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setTitle(e.target.value);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editor) return;
    setError("");
    setLoading(true);
    try {
      const id = await createNote(title, JSON.stringify(editor.getJSON()));
      router.push(`/notes/${id}`);
    } catch {
      setError("Failed to save note. Please try again.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="title" className="text-sm font-medium">
          Title
        </label>
        <input
          id="title"
          type="text"
          value={title}
          onChange={handleTitleChange}
          required
          placeholder="Untitled"
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-neutral-400"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <span id="content-label" className="text-sm font-medium">
          Content
        </span>
        <div
          aria-labelledby="content-label"
          className="rounded-lg border border-neutral-300 text-sm focus-within:ring-2 focus-within:ring-neutral-400"
        >
          <EditorToolbar editor={editor} />
          <EditorContent editor={editor} />
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-500">
          {error}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Saving…" : "Save note"}
        </button>
      </div>
    </form>
  );
}
