import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { User } from "@/lib/models/User";
import { Feedback } from "@/lib/models/Feedback";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!mongoose.isValidObjectId(params.id)) {
    return NextResponse.json({ error: "Invalid user id." }, { status: 400 });
  }

  await connectToDatabase();

  const user = await User.findById(params.id)
    .select("_id name email department jobTitle avatarUrl bio")
    .lean();

  if (!user) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  const isOwnProfile = session.user.id === params.id;

  // Public profile endpoint — always only feedback the recipient made visible.
  // Owners fetch their full inbox (visible + hidden) via GET /api/feedback?type=received.
  const feedback = await Feedback.find({ toUser: params.id, visibility: "visible" })
    .sort({ createdAt: -1 })
    .populate("fromUser", "name")
    .lean();

  return NextResponse.json({
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      department: user.department,
      jobTitle: user.jobTitle,
      avatarUrl: user.avatarUrl,
      bio: user.bio,
    },
    isOwnProfile,
    feedback: feedback.map((f) => ({
      id: f._id.toString(),
      message: f.message,
      visibility: f.visibility,
      createdAt: f.createdAt,
      fromUser: f.fromUser
        ? { id: (f.fromUser as any)._id.toString(), name: (f.fromUser as any).name }
        : null,
    })),
  });
}
