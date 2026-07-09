import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import * as cheerio from "cheerio";
import { authOptions } from "@/lib/auth";

const FETCH_TIMEOUT_MS = 5000;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024; // 2MB of HTML is plenty for <head> metadata
const BLOCKED_HOSTNAMES = new Set(["localhost", "127.0.0.1", "0.0.0.0", "::1"]);

function isBlockedHost(hostname: string) {
  const host = hostname.toLowerCase();
  if (BLOCKED_HOSTNAMES.has(host)) return true;
  // Basic guard against private network ranges. Not exhaustive DNS-rebinding
  // protection, but reasonable for an internal MVP tool.
  if (/^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) return true;
  if (host.endsWith(".local") || host.endsWith(".internal")) return true;
  return false;
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const rawUrl = body?.url;

  if (!rawUrl || typeof rawUrl !== "string") {
    return NextResponse.json({ error: "A URL is required." }, { status: 400 });
  }

  let target: URL;
  try {
    target = new URL(rawUrl);
  } catch {
    return NextResponse.json({ error: "That doesn't look like a valid URL." }, { status: 400 });
  }

  if (target.protocol !== "http:" && target.protocol !== "https:") {
    return NextResponse.json({ error: "Only http/https links are supported." }, { status: 400 });
  }

  if (isBlockedHost(target.hostname)) {
    return NextResponse.json({ error: "That host cannot be previewed." }, { status: 400 });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(target.toString(), {
      signal: controller.signal,
      headers: { "User-Agent": "TeamPulseLinkPreview/1.0" },
      redirect: "follow",
    });

    if (!res.ok) {
      return NextResponse.json({ error: `Could not fetch that link (status ${res.status}).` }, { status: 400 });
    }

    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("text/html")) {
      return NextResponse.json(
        { url: target.toString(), title: target.hostname, description: "", image: "" },
        { status: 200 }
      );
    }

    const reader = res.body?.getReader();
    let html = "";
    let received = 0;
    const decoder = new TextDecoder();

    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.length;
        html += decoder.decode(value, { stream: true });
        if (received > MAX_RESPONSE_BYTES) {
          controller.abort();
          break;
        }
      }
    } else {
      html = await res.text();
    }

    const $ = cheerio.load(html);

    const ogTitle = $('meta[property="og:title"]').attr("content");
    const ogDescription = $('meta[property="og:description"]').attr("content");
    const ogImage = $('meta[property="og:image"]').attr("content");

    const title = ogTitle || $("title").first().text() || target.hostname;
    const description = ogDescription || $('meta[name="description"]').attr("content") || "";
    let image = ogImage || "";

    if (image) {
      try {
        image = new URL(image, target).toString();
      } catch {
        image = "";
      }
    }

    return NextResponse.json({
      url: target.toString(),
      title: title.trim().slice(0, 300),
      description: description.trim().slice(0, 500),
      image,
    });
  } catch (err) {
    console.error("Link preview error:", err);
    return NextResponse.json(
      { url: target.toString(), title: target.hostname, description: "", image: "" },
      { status: 200 }
    );
  } finally {
    clearTimeout(timeout);
  }
}
