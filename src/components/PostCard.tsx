"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { CommentSection } from "@/components/CommentSection";
import { formatDate } from "@/lib/utils";
import type { EmbeddedPostDTO, PostDTO } from "@/lib/postFeed";

export type EmbeddedPost = EmbeddedPostDTO;
export type PostItem = PostDTO;

function hostnameOf(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

function LinkPreviewCard({ post }: { post: EmbeddedPost }) {
  const hostname = post.linkUrl ? hostnameOf(post.linkUrl) : "";
  return (
    <a
      href={post.linkUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="flex gap-3 rounded-md border border-slate-200 p-2 transition hover:border-brand-300"
    >
      {post.linkPreview?.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.linkPreview.image} alt="" className="h-16 w-16 flex-shrink-0 rounded object-cover" />
      )}
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-slate-800">{post.linkPreview?.title || hostname}</p>
        {post.linkPreview?.description && (
          <p className="line-clamp-2 text-xs text-slate-500">{post.linkPreview.description}</p>
        )}
        <p className="mt-1 truncate text-xs text-brand-600">{hostname}</p>
      </div>
    </a>
  );
}

function EmbeddedOriginal({ post }: { post: EmbeddedPost }) {
  return (
    <Link
      href={`/posts/${post.id}`}
      className="block rounded-md border border-slate-200 p-3 transition hover:border-brand-300"
    >
      <div className="mb-2 flex items-center gap-2">
        {post.author && <Avatar name={post.author.name} avatarUrl={post.author.avatarUrl} size="sm" />}
        <div>
          <p className="text-sm font-semibold text-slate-900">{post.author?.name ?? "Unknown"}</p>
          <p className="text-xs text-slate-500">{formatDate(post.createdAt)}</p>
        </div>
      </div>
      {post.content && <p className="whitespace-pre-wrap text-sm text-slate-800">{post.content}</p>}
      {post.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.imageUrl} alt="Post attachment" className="mt-2 max-h-80 w-full rounded-md object-cover" />
      )}
      {post.linkUrl && (
        <div className="mt-2">
          <LinkPreviewCard post={post} />
        </div>
      )}
    </Link>
  );
}

export function PostCard({ post, currentUserId }: { post: PostItem; currentUserId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [deleted, setDeleted] = useState(false);
  const [liked, setLiked] = useState(post.isLiked);
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [copied, setCopied] = useState(false);
  const [reshareBusy, setReshareBusy] = useState(false);
  const [reshared, setReshared] = useState(false);

  if (deleted) return null;

  const isAuthor = post.author?.id === currentUserId;

  async function handleDelete() {
    if (!confirm("Delete this post? This cannot be undone.")) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/posts/${post.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed to delete post.");
      setDeleted(true);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function handleLike() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/posts/${post.id}/like`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to like post.");
      setLiked(data.liked);
      setLikeCount(data.likeCount);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function handleReshare() {
    setReshareBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/posts/${post.id}/reshare`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed to reshare post.");
      setReshared(true);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setReshareBusy(false);
    }
  }

  async function handleShare() {
    const url = `${window.location.origin}/posts/${post.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError(`Couldn't copy automatically. Here's the link: ${url}`);
    }
  }

  return (
    <Card className="space-y-3">
      {post.isReshare && (
        <p className="text-xs font-medium text-slate-500">
          {post.author ? (
            <Link href={`/profile/${post.author.id}`} className="hover:underline">
              {post.author.name}
            </Link>
          ) : (
            "Someone"
          )}{" "}
          reshared
        </p>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {post.author && (
            <Link href={`/profile/${post.author.id}`}>
              <Avatar name={post.author.name} avatarUrl={post.author.avatarUrl} size="sm" />
            </Link>
          )}
          <div>
            {post.author && (
              <Link href={`/profile/${post.author.id}`} className="text-sm font-semibold text-slate-900 hover:underline">
                {post.author.name}
              </Link>
            )}
            <p className="text-xs text-slate-500">{formatDate(post.createdAt)}</p>
          </div>
        </div>
        {isAuthor && (
          <Button variant="danger" disabled={busy} onClick={handleDelete}>
            Delete
          </Button>
        )}
      </div>

      {post.content && <p className="whitespace-pre-wrap text-sm text-slate-800">{post.content}</p>}

      {!post.isReshare && post.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.imageUrl} alt="Post attachment" className="max-h-96 w-full rounded-md object-cover" />
      )}

      {!post.isReshare && post.linkUrl && <LinkPreviewCard post={post} />}

      {post.isReshare &&
        (post.originalPost ? (
          <EmbeddedOriginal post={post.originalPost} />
        ) : (
          <p className="rounded-md border border-dashed border-slate-300 p-3 text-sm text-slate-500">
            Original post is no longer available.
          </p>
        ))}

      {error && <p className="text-xs text-red-600">{error}</p>}

      <div className="flex items-center gap-2 border-t border-slate-100 pt-2">
        <Button variant={liked ? "primary" : "ghost"} disabled={busy} onClick={handleLike}>
          {liked ? "Liked" : "Like"}
          {likeCount > 0 ? ` · ${likeCount}` : ""}
        </Button>
        <Button variant="ghost" disabled={reshareBusy} onClick={handleReshare}>
          {reshared ? "Reshared" : "Reshare"}
        </Button>
        <Button variant="ghost" onClick={handleShare}>
          {copied ? "Link copied!" : "Share"}
        </Button>
      </div>

      <div className="border-t border-slate-100 pt-2">
        <CommentSection postId={post.id} commentCount={post.commentCount} currentUserId={currentUserId} />
      </div>
    </Card>
  );
}
