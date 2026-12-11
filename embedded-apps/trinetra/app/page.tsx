"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getHubName, redirectToHubLogin } from "@/lib/auth";

// No separate login: the hub already signed the user in. Go straight to the dashboard, or back
// to the hub's login if there's no hub session.
export default function EntryPage() {
  const router = useRouter();

  useEffect(() => {
    if (getHubName()) router.replace("/dashboard");
    else redirectToHubLogin();
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="text-ink-muted">Loading...</p>
    </div>
  );
}
