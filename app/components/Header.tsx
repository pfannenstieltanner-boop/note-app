import Link from "next/link";
import { LogoutButton } from "./LogoutButton";

export function Header() {
  return (
    <header className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
      <Link href="/dashboard" className="text-lg font-semibold tracking-tight">
        NextNotes
      </Link>
      <LogoutButton />
    </header>
  );
}
