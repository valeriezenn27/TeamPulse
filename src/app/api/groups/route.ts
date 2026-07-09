import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Group } from "@/lib/models/Group";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const description = typeof body?.description === "string" ? body.description.trim() : "";
  const isPrivate = Boolean(body?.isPrivate);

  if (!name) {
    return NextResponse.json({ error: "Group name is required." }, { status: 400 });
  }

  await connectToDatabase();

  const group = await Group.create({
    name,
    description,
    owner: session.user.id,
    members: [session.user.id],
    isPrivate,
  });

  return NextResponse.json({ id: group._id.toString() }, { status: 201 });
}
