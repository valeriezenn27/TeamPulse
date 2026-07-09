import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import path from "path";
import { unlink } from "fs/promises";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Post } from "@/lib/models/Post";
import { Like } from "@/lib/models/Like";
import { Comment } from "@/lib/models/Comment";

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!mongoose.isValidObjectId(params.id)) {
    return NextResponse.json({ error: "Invalid post id." }, { status: 400 });
  }

  await connectToDatabase();

  const post = await Post.findById(params.id);
  if (!post) {
    return NextResponse.json({ error: "Post not found." }, { status: 404 });
  }

  if (post.author.toString() !== session.user.id) {
    return NextResponse.json({ error: "Only the author can delete this post." }, { status: 403 });
  }

  // Best-effort cleanup of a locally-uploaded image; ignore failures (e.g. file already gone).
  if (post.imageUrl && post.imageUrl.startsWith("/uploads/")) {
    try {
      await unlink(path.join(process.cwd(), "public", post.imageUrl));
    } catch {
      // no-op
    }
  }

  await Promise.all([
    post.deleteOne(),
    Like.deleteMany({ post: post._id }),
    Comment.deleteMany({ post: post._id }),
  ]);

  // Note: any reshares of this post are kept — they'll render an "original
  // post is no longer available" placeholder instead of cascading deletes.

  return NextResponse.json({ ok: true });
}
