import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Like } from "@/lib/models/Like";
import { Post } from "@/lib/models/Post";

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!mongoose.isValidObjectId(params.id)) {
    return NextResponse.json({ error: "Invalid post id." }, { status: 400 });
  }

  await connectToDatabase();

  const post = await Post.findById(params.id).select("_id").lean();
  if (!post) {
    return NextResponse.json({ error: "Post not found." }, { status: 404 });
  }

  const existing = await Like.findOne({ post: params.id, user: session.user.id });

  let liked: boolean;
  if (existing) {
    await existing.deleteOne();
    liked = false;
  } else {
    try {
      await Like.create({ post: params.id, user: session.user.id });
    } catch (err: any) {
      // Ignore duplicate-key races from double-clicks; treat as already liked.
      if (err?.code !== 11000) throw err;
    }
    liked = true;
  }

  const likeCount = await Like.countDocuments({ post: params.id });

  return NextResponse.json({ liked, likeCount });
}
