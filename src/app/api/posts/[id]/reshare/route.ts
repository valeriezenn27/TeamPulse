import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Post } from "@/lib/models/Post";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!mongoose.isValidObjectId(params.id)) {
    return NextResponse.json({ error: "Invalid post id." }, { status: 400 });
  }

  await connectToDatabase();

  const original = await Post.findById(params.id).select("_id originalPost group").lean();
  if (!original) {
    return NextResponse.json({ error: "Post not found." }, { status: 404 });
  }

  if ((original as any).group) {
    return NextResponse.json(
      { error: "Posts inside a group can't be reshared to the main feed." },
      { status: 400 }
    );
  }

  // Flatten: resharing a reshare points at the root original, not the wrapper.
  const rootOriginalId = (original as any).originalPost
    ? (original as any).originalPost.toString()
    : (original as any)._id.toString();

  const body = await req.json().catch(() => ({}));
  const comment = typeof body?.content === "string" ? body.content.trim().slice(0, 5000) : "";

  const reshare = await Post.create({
    author: session.user.id,
    content: comment,
    originalPost: rootOriginalId,
  });

  return NextResponse.json({ id: reshare._id.toString() }, { status: 201 });
}
