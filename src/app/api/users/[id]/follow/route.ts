import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Follow } from "@/lib/models/Follow";
import { User } from "@/lib/models/User";

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!mongoose.isValidObjectId(params.id)) {
    return NextResponse.json({ error: "Invalid user id." }, { status: 400 });
  }

  if (params.id === session.user.id) {
    return NextResponse.json({ error: "You cannot follow yourself." }, { status: 400 });
  }

  await connectToDatabase();

  const target = await User.findById(params.id).select("_id").lean();
  if (!target) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  const existing = await Follow.findOne({ follower: session.user.id, following: params.id });

  let following: boolean;
  if (existing) {
    await existing.deleteOne();
    following = false;
  } else {
    try {
      await Follow.create({ follower: session.user.id, following: params.id });
    } catch (err: any) {
      if (err?.code !== 11000) throw err;
    }
    following = true;
  }

  const [followerCount, followingCount] = await Promise.all([
    Follow.countDocuments({ following: params.id }),
    Follow.countDocuments({ follower: session.user.id }),
  ]);

  return NextResponse.json({ following, followerCount, followingCount });
}
