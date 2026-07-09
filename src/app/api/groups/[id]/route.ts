import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import path from "path";
import { unlink } from "fs/promises";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Group } from "@/lib/models/Group";
import { Post } from "@/lib/models/Post";
import { Like } from "@/lib/models/Like";
import { Comment } from "@/lib/models/Comment";

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!mongoose.isValidObjectId(params.id)) {
    return NextResponse.json({ error: "Invalid group id." }, { status: 400 });
  }

  await connectToDatabase();

  const group = await Group.findById(params.id);
  if (!group) {
    return NextResponse.json({ error: "Group not found." }, { status: 404 });
  }

  if (group.owner.toString() !== session.user.id) {
    return NextResponse.json({ error: "Only the group owner can delete this group." }, { status: 403 });
  }

  const posts = await Post.find({ group: params.id }).select("_id imageUrl").lean();
  const postIds = posts.map((p: any) => p._id);

  await Promise.all([
    Like.deleteMany({ post: { $in: postIds } }),
    Comment.deleteMany({ post: { $in: postIds } }),
    Post.deleteMany({ group: params.id }),
    group.deleteOne(),
  ]);

  // Best-effort cleanup of any locally-uploaded images from this group's posts.
  await Promise.all(
    posts.map(async (p: any) => {
      if (p.imageUrl && p.imageUrl.startsWith("/uploads/")) {
        try {
          await unlink(path.join(process.cwd(), "public", p.imageUrl));
        } catch {
          // no-op
        }
      }
    })
  );

  return NextResponse.json({ ok: true });
}
