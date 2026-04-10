"use client";

import { useEditorState } from "@tiptap/react";
import type { Editor } from "@tiptap/react";

interface EditorToolbarProps {
  editor: Editor | null;
}

interface ToolbarButtonProps {
  onClick: () => void;
  active?: boolean;
  label: string;
  mono?: boolean;
}

function ToolbarButton({ onClick, active, label, mono }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded px-2 py-1 text-xs font-medium transition-colors ${mono ? "font-mono" : ""} ${
        active
          ? "bg-neutral-900 text-white"
          : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
      }`}
      aria-pressed={active}
    >
      {label}
    </button>
  );
}

export function EditorToolbar({ editor }: EditorToolbarProps) {
  const state = useEditorState({
    editor,
    selector: (ctx) => {
      if (!ctx.editor) return null;
      const e = ctx.editor;
      return {
        isNormal:
          !e.isActive("heading") &&
          !e.isActive("codeBlock") &&
          !e.isActive("bulletList"),
        isH1: e.isActive("heading", { level: 1 }),
        isH2: e.isActive("heading", { level: 2 }),
        isH3: e.isActive("heading", { level: 3 }),
        isBold: e.isActive("bold"),
        isItalic: e.isActive("italic"),
        isBulletList: e.isActive("bulletList"),
        isCode: e.isActive("code"),
        isCodeBlock: e.isActive("codeBlock"),
      };
    },
  });

  if (!editor) return null;

  return (
    <div className="flex flex-wrap gap-0.5 border-b border-neutral-200 p-1.5">
      <ToolbarButton
        onClick={() => editor.chain().focus().setParagraph().run()}
        active={state?.isNormal}
        label="Normal"
      />

      <div className="mx-1 w-px self-stretch bg-neutral-200" />

      <ToolbarButton
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        active={state?.isH1}
        label="H1"
      />
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        active={state?.isH2}
        label="H2"
      />
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        active={state?.isH3}
        label="H3"
      />

      <div className="mx-1 w-px self-stretch bg-neutral-200" />

      <ToolbarButton
        onClick={() => editor.chain().focus().toggleBold().run()}
        active={state?.isBold}
        label="B"
      />
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleItalic().run()}
        active={state?.isItalic}
        label="I"
      />

      <div className="mx-1 w-px self-stretch bg-neutral-200" />

      <ToolbarButton
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        active={state?.isBulletList}
        label="• List"
      />

      <div className="mx-1 w-px self-stretch bg-neutral-200" />

      <ToolbarButton
        onClick={() => editor.chain().focus().toggleCode().run()}
        active={state?.isCode}
        label="`code`"
        mono
      />
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        active={state?.isCodeBlock}
        label="``` block"
        mono
      />

      <div className="mx-1 w-px self-stretch bg-neutral-200" />

      <ToolbarButton
        onClick={() => editor.chain().focus().setHorizontalRule().run()}
        label="— Rule"
      />
    </div>
  );
}
