"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { storeName } from "@/lib/auth";

export default function LoginForm() {
  const [name, setName] = useState("");
  const router = useRouter();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    storeName(trimmed);
    router.push("/dashboard");
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-sm flex-col gap-4">
      <label htmlFor="name" className="small-caps text-sm font-medium text-ink-muted">
        Enter your name
      </label>
      <input
        id="name"
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="e.g. Rupam Roy"
        className="rounded-none border border-rule bg-paper px-4 py-2.5 text-base text-ink outline-none focus:border-ink"
        autoFocus
      />
      <button
        type="submit"
        disabled={!name.trim()}
        className="rounded-none bg-ink px-4 py-2.5 font-medium text-paper transition hover:bg-[#161c4a] disabled:cursor-not-allowed disabled:opacity-40"
      >
        Continue
      </button>
    </form>
  );
}
