import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Group } from "@/lib/models/Group";

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!mongoose.isValidObjectId(params.id)) {
    return NextResponse.json({ error: "Invalid group id." }, { status: 400 });
  }

  await connectToDatabase();

  const group = await Group.findById(params.id).select("owner members").lean();
  if (!group) {
    return NextResponse.json({ error: "Group not found." }, { status: 404 });
  }

  const userId = session.user.id;
  const isOwner = (group as any).owner.toString() === userId;
  const isMember = (group as any).members.some((m: any) => m.toString() === userId);

  if (isMember) {
    if (isOwner) {
      return NextResponse.json(
        { error: "As the owner, you can't leave your own group — delete it instead." },
        { status: 400 }
      );
    }
    await Group.updateOne({ _id: params.id }, { $pull: { members: userId } });
  } else {
    await Group.updateOne({ _id: params.id }, { $addToSet: { members: userId } });
  }

  const updated = await Group.findById(params.id).select("members").lean();
  const memberCount = (updated as any)?.members.length ?? 0;

  return NextResponse.json({ member: !isMember, memberCount });
}
