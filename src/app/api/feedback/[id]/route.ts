import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Feedback } from "@/lib/models/Feedback";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!mongoose.isValidObjectId(params.id)) {
    return NextResponse.json({ error: "Invalid feedback id." }, { status: 400 });
  }

  const body = await req.json();
  const { visibility } = body ?? {};

  if (visibility !== "visible" && visibility !== "hidden") {
    return NextResponse.json({ error: "visibility must be 'visible' or 'hidden'." }, { status: 400 });
  }

  await connectToDatabase();

  const feedback = await Feedback.findById(params.id);
  if (!feedback) {
    return NextResponse.json({ error: "Feedback not found." }, { status: 404 });
  }

  // Only the recipient controls whether feedback shows on their profile.
  if (feedback.toUser.toString() !== session.user.id) {
    return NextResponse.json({ error: "Only the recipient can change visibility." }, { status: 403 });
  }

  feedback.visibility = visibility;
  await feedback.save();

  return NextResponse.json({ id: feedback._id.toString(), visibility: feedback.visibility });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!mongoose.isValidObjectId(params.id)) {
    return NextResponse.json({ error: "Invalid feedback id." }, { status: 400 });
  }

  await connectToDatabase();

  const feedback = await Feedback.findById(params.id);
  if (!feedback) {
    return NextResponse.json({ error: "Feedback not found." }, { status: 404 });
  }

  // Only the sender can retract feedback they gave.
  if (feedback.fromUser.toString() !== session.user.id) {
    return NextResponse.json({ error: "Only the sender can delete this feedback." }, { status: 403 });
  }

  await feedback.deleteOne();

  return NextResponse.json({ ok: true });
}
