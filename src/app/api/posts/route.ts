import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Post } from "@/lib/models/Post";
import { Group } from "@/lib/models/Group";
import { loadPostsWithMeta } from "@/lib/postFeed";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { content, imageUrl, linkUrl, linkPreview, groupId } = body ?? {};

  const trimmedContent = typeof content === "string" ? content.trim() : "";

  if (!trimmedContent && !imageUrl && !linkUrl) {
    return NextResponse.json(
      { error: "Add some text, a photo, or a link before posting." },
      { status: 400 }
    );
  }

  await connectToDatabase();

  let groupRef: string | null = null;
  if (groupId) {
    if (!mongoose.isValidObjectId(groupId)) {
      return NextResponse.json({ error: "Invalid group." }, { status: 400 });
    }
    const group = await Group.findById(groupId).select("members").lean();
    if (!group) {
      return NextResponse.json({ error: "Group not found." }, { status: 404 });
    }
    const isMember = (group as any).members.some((m: any) => m.toString() === session.user.id);
    if (!isMember) {
      return NextResponse.json({ error: "Join the group before posting in it." }, { status: 403 });
    }
    groupRef = groupId;
  }

  const post = await Post.create({
    author: session.user.id,
    content: trimmedContent,
    imageUrl: imageUrl ? String(imageUrl) : "",
    linkUrl: linkUrl ? String(linkUrl) : "",
    linkPreview:
      linkUrl && linkPreview
        ? {
            title: linkPreview.title ? String(linkPreview.title) : "",
            description: linkPreview.description ? String(linkPreview.description) : "",
            image: linkPreview.image ? String(linkPreview.image) : "",
          }
        : undefined,
    group: groupRef,
  });

  await post.populate("author", "name avatarUrl");

  return NextResponse.json(
    {
      id: post._id.toString(),
      content: post.content,
      imageUrl: post.imageUrl,
      linkUrl: post.linkUrl,
      linkPreview: post.linkPreview ?? null,
      createdAt: post.createdAt,
      author: {
        id: (post.author as any)._id.toString(),
        name: (post.author as any).name,
        avatarUrl: (post.author as any).avatarUrl,
      },
      group: groupRef,
    },
    { status: 201 }
  );
}

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const limit = Math.min(Number(searchParams.get("limit")) || 50, 100);

  await connectToDatabase();

  // Group posts only ever appear on their group's own page.
  const posts = await loadPostsWithMeta({ group: null }, session.user.id, limit);

  return NextResponse.json(posts);
}
