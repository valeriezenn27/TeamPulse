import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Post } from "@/lib/models/Post";
import { Group } from "@/lib/models/Group";
import { Comment } from "@/lib/models/Comment";

// Mirrors the private-group visibility check used by the post permalink page —
// members-only access to a private group's posts also applies to their comments.
async function loadAccessiblePost(postId: string, userId: string) {
  const post = await Post.findById(postId).select("group").lean();
  if (!post) return null;

  const group = (post as any).group;
  if (group) {
    const groupDoc = await Group.findById(group).select("isPrivate members").lean();
    if (groupDoc && (groupDoc as any).isPrivate) {
      const isMember = (groupDoc as any).members.some((m: any) => m.toString() === userId);
      if (!isMember) return null;
    }
  }
  return post;
}

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!mongoose.isValidObjectId(params.id)) {
    return NextResponse.json({ error: "Invalid post id." }, { status: 400 });
  }

  await connectToDatabase();

  const post = await loadAccessiblePost(params.id, session.user.id);
  if (!post) {
    return NextResponse.json({ error: "Post not found." }, { status: 404 });
  }

  const comments = await Comment.find({ post: params.id })
    .sort({ createdAt: 1 })
    .populate("author", "name avatarUrl")
    .lean();

  return NextResponse.json(
    (comments as any[]).map((c) => ({
      id: c._id.toString(),
      content: c.content,
      createdAt: c.createdAt,
      author: c.author
        ? { id: c.author._id.toString(), name: c.author.name, avatarUrl: c.author.avatarUrl }
        : null,
    }))
  );
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!mongoose.isValidObjectId(params.id)) {
    return NextResponse.json({ error: "Invalid post id." }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  const content = typeof body?.content === "string" ? body.content.trim() : "";

  if (!content) {
    return NextResponse.json({ error: "Comment can't be empty." }, { status: 400 });
  }
  if (content.length > 2000) {
    return NextResponse.json({ error: "Comment is too long (2000 characters max)." }, { status: 400 });
  }

  await connectToDatabase();

  const post = await loadAccessiblePost(params.id, session.user.id);
  if (!post) {
    return NextResponse.json({ error: "Post not found." }, { status: 404 });
  }

  const comment = await Comment.create({ post: params.id, author: session.user.id, content });
  await comment.populate("author", "name avatarUrl");

  return NextResponse.json({
    id: comment._id.toString(),
    content: comment.content,
    createdAt: comment.createdAt,
    author: { id: session.user.id, name: comment.author.name, avatarUrl: comment.author.avatarUrl },
  });
}
