import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { User } from "@/lib/models/User";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectToDatabase();

  const user = await User.findById(session.user.id)
    .select("_id name email department jobTitle avatarUrl bio")
    .lean();

  if (!user) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  return NextResponse.json({
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    department: user.department,
    jobTitle: user.jobTitle,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
  });
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { name, department, jobTitle, bio, avatarUrl } = body ?? {};

  if (!name || typeof name !== "string" || !name.trim()) {
    return NextResponse.json({ error: "Name is required." }, { status: 400 });
  }

  await connectToDatabase();

  const user = await User.findById(session.user.id);
  if (!user) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  user.name = name.trim();
  user.department = department ? String(department).trim() : "";
  user.jobTitle = jobTitle ? String(jobTitle).trim() : "";
  user.bio = bio ? String(bio).trim() : "";
  user.avatarUrl = avatarUrl ? String(avatarUrl).trim() : "";

  await user.save();

  return NextResponse.json({
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    department: user.department,
    jobTitle: user.jobTitle,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
  });
}
