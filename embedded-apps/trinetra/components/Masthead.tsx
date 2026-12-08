"use client";

import { useRouter } from "next/navigation";
import type { RefObject } from "react";
import InteractiveEyeLogo from "./InteractiveEyeLogo";
import { clearName } from "@/lib/auth";

function editionDate(): string {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function Masthead({
  name,
  sticky = false,
  compact = false,
  headerRef,
}: {
  name?: string;
  sticky?: boolean;
  compact?: boolean;
  headerRef?: RefObject<HTMLElement | null>;
}) {
  const router = useRouter();

  function handleLogout() {
    clearName();
    router.push("/");
  }

  return (
    <header
      ref={headerRef}
      className={`${sticky ? "sticky top-0 z-20 bg-paper" : "relative"} ${
        compact ? "pt-3" : "pt-6"
      }`}
    >
      {name && (
        <div className="small-caps absolute right-6 top-2 text-xs text-ink-muted">
          Welcome, {name} &middot;{" "}
          <button type="button" onClick={handleLogout} className="underline hover:text-ink">
            Logout
          </button>
        </div>
      )}

      <div className="flex flex-col items-center px-6 text-center">
        <InteractiveEyeLogo width={compact ? 100 : 145} className={compact ? "mb-1" : "mb-2"} />
        <h1
          className={`font-bold tracking-[0.1em] text-ink ${compact ? "text-3xl" : "text-4xl"}`}
        >
          TRINETRA
        </h1>
        <p className="small-caps mt-2 text-xs text-ink-muted">
          Vol. I &middot; {editionDate()} &middot; External Impact Edition
        </p>
      </div>

      <div className={`mx-auto max-w-5xl px-6 ${compact ? "mt-2" : "mt-4"}`}>
        <div className="h-[3px] bg-ink" />
        <div className="mt-[3px] h-px bg-ink" />
      </div>
    </header>
  );
}
