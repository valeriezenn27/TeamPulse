import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Comment } from "@/lib/models/Comment";

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!mongoose.isValidObjectId(params.id)) {
    return NextResponse.json({ error: "Invalid comment id." }, { status: 400 });
  }

  await connectToDatabase();

  const comment = await Comment.findById(params.id);
  if (!comment) {
    return NextResponse.json({ error: "Comment not found." }, { status: 404 });
  }

  if (comment.author.toString() !== session.user.id) {
    return NextResponse.json({ error: "Only the author can delete this comment." }, { status: 403 });
  }

  await comment.deleteOne();

  return NextResponse.json({ ok: true });
}
