"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";

export function GiveFeedbackForm({ toUserId, toUserName }: { toUserId: string; toUserName: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;

    setBusy(true);
    setError("");
    setSuccess(false);

    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toUserId, message }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to submit feedback.");
      }

      setMessage("");
      setSuccess(true);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <h3 className="mb-2 text-sm font-semibold text-slate-800">Give feedback to {toUserName}</h3>
      <form onSubmit={handleSubmit} className="space-y-2">
        <Textarea
          rows={4}
          placeholder={`Share honest, constructive feedback for ${toUserName}...`}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required
        />
        {error && <p className="text-xs text-red-600">{error}</p>}
        {success && <p className="text-xs text-green-600">Feedback sent.</p>}
        <Button type="submit" disabled={busy}>
          {busy ? "Sending..." : "Send feedback"}
        </Button>
      </form>
    </Card>
  );
}
