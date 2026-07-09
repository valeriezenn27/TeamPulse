"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Textarea } from "@/components/ui/Textarea";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { ORG_NAME } from "@/lib/config";

type Mode = "none" | "photo" | "link";

type LinkPreview = {
  url: string;
  title: string;
  description: string;
  image: string;
};

export function PostComposer({ groupId }: { groupId?: string } = {}) {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [mode, setMode] = useState<Mode>("none");

  const [file, setFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);

  const [linkInput, setLinkInput] = useState("");
  const [linkPreview, setLinkPreview] = useState<LinkPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file) {
      setFilePreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setFilePreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function resetAttachment() {
    setMode("none");
    setFile(null);
    setLinkInput("");
    setLinkPreview(null);
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function togglePhotoMode() {
    if (mode === "photo") {
      resetAttachment();
      return;
    }
    setMode("photo");
    setLinkInput("");
    setLinkPreview(null);
  }

  function toggleLinkMode() {
    if (mode === "link") {
      resetAttachment();
      return;
    }
    setMode("link");
    setFile(null);
  }

  async function fetchLinkPreview() {
    if (!linkInput.trim()) return;
    setPreviewLoading(true);
    setError("");
    try {
      const res = await fetch("/api/link-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: linkInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Couldn't load a preview for that link.");
      setLinkPreview(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setPreviewLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!content.trim() && !file && !linkInput.trim()) {
      setError("Add some text, a photo, or a link before posting.");
      return;
    }

    setBusy(true);
    try {
      let imageUrl = "";
      let resolvedLinkUrl = "";
      let resolvedPreview: LinkPreview | null = null;

      if (mode === "photo" && file) {
        const formData = new FormData();
        formData.append("file", file);
        const uploadRes = await fetch("/api/uploads", { method: "POST", body: formData });
        const uploadData = await uploadRes.json();
        if (!uploadRes.ok) throw new Error(uploadData.error ?? "Photo upload failed.");
        imageUrl = uploadData.url;
      }

      if (mode === "link" && linkInput.trim()) {
        resolvedLinkUrl = linkInput.trim();
        resolvedPreview = linkPreview;
        if (!resolvedPreview) {
          const res = await fetch("/api/link-preview", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url: resolvedLinkUrl }),
          });
          const data = await res.json();
          if (res.ok) resolvedPreview = data;
        }
      }

      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          imageUrl,
          linkUrl: resolvedLinkUrl,
          linkPreview: resolvedPreview,
          groupId: groupId ?? null,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to create post.");
      }

      setContent("");
      resetAttachment();
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <form onSubmit={handleSubmit} className="space-y-3">
        <Textarea
          rows={3}
          placeholder={`Share an update with ${ORG_NAME}...`}
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />

        {mode === "photo" && (
          <div className="space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="text-sm text-slate-600"
            />
            {filePreviewUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={filePreviewUrl} alt="Selected preview" className="max-h-64 rounded-md border border-slate-200" />
            )}
          </div>
        )}

        {mode === "link" && (
          <div className="space-y-2">
            <div className="flex gap-2">
              <Input
                placeholder="https://..."
                value={linkInput}
                onChange={(e) => {
                  setLinkInput(e.target.value);
                  setLinkPreview(null);
                }}
              />
              <Button type="button" variant="secondary" disabled={previewLoading || !linkInput.trim()} onClick={fetchLinkPreview}>
                {previewLoading ? "Loading..." : "Preview"}
              </Button>
            </div>
            {linkPreview && (
              <div className="flex gap-3 rounded-md border border-slate-200 p-2">
                {linkPreview.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={linkPreview.image} alt="" className="h-16 w-16 rounded object-cover" />
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">{linkPreview.title}</p>
                  {linkPreview.description && (
                    <p className="line-clamp-2 text-xs text-slate-500">{linkPreview.description}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            <Button type="button" variant={mode === "photo" ? "primary" : "ghost"} onClick={togglePhotoMode}>
              Photo
            </Button>
            <Button type="button" variant={mode === "link" ? "primary" : "ghost"} onClick={toggleLinkMode}>
              Link
            </Button>
          </div>
          <Button type="submit" disabled={busy}>
            {busy ? "Posting..." : "Post"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
