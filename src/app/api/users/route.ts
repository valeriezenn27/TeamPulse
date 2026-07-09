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

  const users = await User.find({ _id: { $ne: session.user.id } })
    .select("_id name email department jobTitle avatarUrl")
    .sort({ name: 1 })
    .lean();

  return NextResponse.json(
    users.map((u) => ({
      id: u._id.toString(),
      name: u.name,
      email: u.email,
      department: u.department,
      jobTitle: u.jobTitle,
      avatarUrl: u.avatarUrl,
    }))
  );
}
