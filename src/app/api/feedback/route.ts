import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Feedback } from "@/lib/models/Feedback";
import { User } from "@/lib/models/User";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { toUserId, message } = body ?? {};

  if (!toUserId || !mongoose.isValidObjectId(toUserId)) {
    return NextResponse.json({ error: "A valid recipient is required." }, { status: 400 });
  }

  if (!message || typeof message !== "string" || !message.trim()) {
    return NextResponse.json({ error: "Feedback message cannot be empty." }, { status: 400 });
  }

  if (toUserId === session.user.id) {
    return NextResponse.json({ error: "You cannot give feedback to yourself." }, { status: 400 });
  }

  await connectToDatabase();

  const recipient = await User.findById(toUserId).select("_id").lean();
  if (!recipient) {
    return NextResponse.json({ error: "Recipient not found." }, { status: 404 });
  }

  const feedback = await Feedback.create({
    fromUser: session.user.id,
    toUser: toUserId,
    message: message.trim(),
  });

  return NextResponse.json(
    {
      id: feedback._id.toString(),
      message: feedback.message,
      visibility: feedback.visibility,
      createdAt: feedback.createdAt,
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
  const type = searchParams.get("type") === "given" ? "given" : "received";

  await connectToDatabase();

  const query = type === "given" ? { fromUser: session.user.id } : { toUser: session.user.id };

  const feedback = await Feedback.find(query)
    .sort({ createdAt: -1 })
    .populate("fromUser", "name")
    .populate("toUser", "name")
    .lean();

  return NextResponse.json(
    feedback.map((f) => ({
      id: f._id.toString(),
      message: f.message,
      visibility: f.visibility,
      createdAt: f.createdAt,
      fromUser: f.fromUser
        ? { id: (f.fromUser as any)._id.toString(), name: (f.fromUser as any).name }
        : null,
      toUser: f.toUser
        ? { id: (f.toUser as any)._id.toString(), name: (f.toUser as any).name }
        : null,
    }))
  );
}
