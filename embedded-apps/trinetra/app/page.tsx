"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import Masthead from "@/components/Masthead";
import { getStoredName } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();

  useEffect(() => {
    if (getStoredName()) router.replace("/dashboard");
  }, [router]);

  return (
    <div className="min-h-screen">
      <Masthead />
      <main className="mx-auto flex max-w-sm flex-col items-center px-6 py-14 text-center">
        <p className="text-lg italic text-ink-muted">Insight before impact.</p>
        <div className="mt-10 w-full">
          <LoginForm />
        </div>
      </main>
    </div>
  );
}
