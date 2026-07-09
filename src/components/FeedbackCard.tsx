"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatDate } from "@/lib/utils";

export type FeedbackItem = {
  id: string;
  message: string;
  visibility: "visible" | "hidden";
  createdAt: string;
  fromUser?: { id: string; name: string } | null;
  toUser?: { id: string; name: string } | null;
};

export function FeedbackCard({
  feedback,
  showVisibilityToggle = false,
  showDelete = false,
  showFrom = true,
  showTo = false,
}: {
  feedback: FeedbackItem;
  showVisibilityToggle?: boolean;
  showDelete?: boolean;
  showFrom?: boolean;
  showTo?: boolean;
}) {
  const [visibility, setVisibility] = useState(feedback.visibility);
  const [deleted, setDeleted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (deleted) return null;

  async function toggleVisibility() {
    setBusy(true);
    setError("");
    const next = visibility === "visible" ? "hidden" : "visible";
    try {
      const res = await fetch(`/api/feedback/${feedback.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visibility: next }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed to update visibility.");
      setVisibility(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!confirm("Delete this feedback you gave? This cannot be undone.")) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/feedback/${feedback.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed to delete.");
      setDeleted(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="text-sm text-slate-500">
          {showFrom && feedback.fromUser ? <>From <span className="font-medium text-slate-700">{feedback.fromUser.name}</span></> : null}
          {showTo && feedback.toUser ? <>To <span className="font-medium text-slate-700">{feedback.toUser.name}</span></> : null}
          {" · "}
          {formatDate(feedback.createdAt)}
        </div>
        {showVisibilityToggle && (
          <Badge variant={visibility === "visible" ? "success" : "muted"}>
            {visibility === "visible" ? "Visible on profile" : "Hidden"}
          </Badge>
        )}
      </div>

      <p className="whitespace-pre-wrap text-sm text-slate-800">{feedback.message}</p>

      {error && <p className="text-xs text-red-600">{error}</p>}

      {(showVisibilityToggle || showDelete) && (
        <div className="flex gap-2 pt-1">
          {showVisibilityToggle && (
            <Button variant="secondary" disabled={busy} onClick={toggleVisibility}>
              {visibility === "visible" ? "Hide from profile" : "Show on profile"}
            </Button>
          )}
          {showDelete && (
            <Button variant="danger" disabled={busy} onClick={handleDelete}>
              Delete
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
