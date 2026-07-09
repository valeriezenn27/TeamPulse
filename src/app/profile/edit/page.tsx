import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { User } from "@/lib/models/User";
import { EditProfileForm } from "@/components/EditProfileForm";

export default async function EditProfilePage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;

  await connectToDatabase();

  const user = await User.findById(session.user.id)
    .select("_id name department jobTitle bio avatarUrl")
    .lean();

  if (!user) return null;

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-1 text-2xl font-bold text-slate-900">Edit My Profile</h1>
      <p className="mb-6 text-sm text-slate-600">
        This information appears on your public profile page.
      </p>
      <EditProfileForm
        userId={user._id.toString()}
        initial={{
          name: user.name ?? "",
          department: user.department ?? "",
          jobTitle: user.jobTitle ?? "",
          bio: user.bio ?? "",
          avatarUrl: user.avatarUrl ?? "",
        }}
      />
    </div>
  );
}
