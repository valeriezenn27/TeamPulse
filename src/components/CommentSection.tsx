"use client";

import { useState } from "react";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { formatDate } from "@/lib/utils";

type CommentItem = {
  id: string;
  content: string;
  createdAt: string;
  author: { id: string; name: string; avatarUrl?: string } | null;
};

export function CommentSection({
  postId,
  commentCount,
  currentUserId,
}: {
  postId: string;
  commentCount: number;
  currentUserId: string;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [comments, setComments] = useState<CommentItem[] | null>(null);
  const [count, setCount] = useState(commentCount);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function loadComments() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/posts/${postId}/comments`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load comments.");
      setComments(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next && comments === null) loadComments();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: input.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to post comment.");
      setComments((prev) => [...(prev ?? []), data]);
      setCount((c) => c + 1);
      setInput("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(commentId: string) {
    if (!confirm("Delete this comment?")) return;
    setError("");
    try {
      const res = await fetch(`/api/comments/${commentId}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed to delete comment.");
      setComments((prev) => (prev ?? []).filter((c) => c.id !== commentId));
      setCount((c) => c - 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    }
  }

  return (
    <div>
      <Button variant="ghost" onClick={toggle}>
        {open ? "Hide comments" : "Comments"}
        {count > 0 ? ` · ${count}` : ""}
      </Button>

      {open && (
        <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
          {loading && <p className="text-xs text-slate-500">Loading comments...</p>}

          {comments && comments.length === 0 && (
            <p className="text-xs text-slate-500">No comments yet. Be the first to reply.</p>
          )}

          {comments && comments.length > 0 && (
            <div className="space-y-3">
              {comments.map((c) => (
                <div key={c.id} className="flex items-start gap-2">
                  {c.author && (
                    <Link href={`/profile/${c.author.id}`} className="flex-shrink-0">
                      <Avatar name={c.author.name} avatarUrl={c.author.avatarUrl} size="sm" />
                    </Link>
                  )}
                  <div className="min-w-0 flex-1 rounded-md bg-slate-50 px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        {c.author && (
                          <Link
                            href={`/profile/${c.author.id}`}
                            className="truncate text-xs font-semibold text-slate-900 hover:underline"
                          >
                            {c.author.name}
                          </Link>
                        )}
                        <span className="flex-shrink-0 text-xs text-slate-400">{formatDate(c.createdAt)}</span>
                      </div>
                      {c.author?.id === currentUserId && (
                        <button
                          type="button"
                          onClick={() => handleDelete(c.id)}
                          className="flex-shrink-0 text-xs text-slate-400 hover:text-red-600"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{c.content}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {error && <p className="text-xs text-red-600">{error}</p>}

          <form onSubmit={handleSubmit} className="flex gap-2">
            <Textarea
              rows={1}
              placeholder="Write a comment..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <Button type="submit" disabled={busy || !input.trim()}>
              Post
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
