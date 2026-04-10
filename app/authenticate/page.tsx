import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { AuthForm } from "./AuthForm";

export default async function AuthenticatePage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (session) redirect("/dashboard");

  const { mode } = await searchParams;

  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <AuthForm isSignup={mode === "signup"} />
    </main>
  );
}
