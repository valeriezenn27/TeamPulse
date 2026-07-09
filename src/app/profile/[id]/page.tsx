import Link from "next/link";
import { notFound } from "next/navigation";
import mongoose from "mongoose";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { User } from "@/lib/models/User";
import { Feedback } from "@/lib/models/Feedback";
import { Follow } from "@/lib/models/Follow";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { FeedbackCard } from "@/components/FeedbackCard";
import { GiveFeedbackForm } from "@/components/GiveFeedbackForm";
import { FollowButton } from "@/components/FollowButton";
import { ORG_NAME } from "@/lib/config";

export default async function ProfilePage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;

  if (!mongoose.isValidObjectId(params.id)) notFound();

  await connectToDatabase();

  const user = await User.findById(params.id)
    .select("_id name email department jobTitle avatarUrl bio")
    .lean();

  if (!user) notFound();

  const isOwnProfile = session.user.id === params.id;

  // Public profile always shows only feedback the recipient has chosen to make visible —
  // even to the owner. Owners manage visibility on the "My Received Feedback" page instead.
  const feedbackDocs = await Feedback.find({ toUser: params.id, visibility: "visible" })
    .sort({ createdAt: -1 })
    .populate("fromUser", "name")
    .lean();

  const feedback = feedbackDocs.map((f: any) => ({
    id: f._id.toString(),
    message: f.message,
    visibility: f.visibility,
    createdAt: f.createdAt,
    fromUser: f.fromUser ? { id: f.fromUser._id.toString(), name: f.fromUser.name } : null,
  }));

  const [followerCount, followingCount, isFollowing] = await Promise.all([
    Follow.countDocuments({ following: params.id }),
    Follow.countDocuments({ follower: params.id }),
    isOwnProfile
      ? Promise.resolve(false)
      : Follow.exists({ follower: session.user.id, following: params.id }).then(Boolean),
  ]);

  return (
    <div className="space-y-6">
      <Card className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={user.name} avatarUrl={user.avatarUrl} size="lg" />
          <div>
            <h1 className="text-xl font-bold text-slate-900">{user.name}</h1>
            <p className="text-sm text-slate-500">
              {[user.jobTitle, user.department].filter(Boolean).join(" · ") || ORG_NAME}
            </p>
            {user.bio && <p className="mt-2 text-sm text-slate-700">{user.bio}</p>}
            <p className="mt-2 text-xs text-slate-500">
              <span className="font-medium text-slate-700">{followerCount}</span> followers ·{" "}
              <span className="font-medium text-slate-700">{followingCount}</span> following
            </p>
          </div>
        </div>
        {isOwnProfile ? (
          <Link href="/profile/edit">
            <Button variant="secondary">Edit Profile</Button>
          </Link>
        ) : (
          <FollowButton userId={params.id} initialFollowing={isFollowing} />
        )}
      </Card>

      {!isOwnProfile && <GiveFeedbackForm toUserId={params.id} toUserName={user.name} />}

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            {isOwnProfile ? "Feedback Visible on My Profile" : `Feedback for ${user.name}`}
          </h2>
          {isOwnProfile && (
            <Link href="/feedback/received" className="text-sm font-medium text-brand-600 hover:underline">
              Manage all received feedback
            </Link>
          )}
        </div>
        {feedback.length === 0 ? (
          <p className="text-sm text-slate-500">No feedback to show yet.</p>
        ) : (
          <div className="space-y-3">
            {feedback.map((f) => (
              <FeedbackCard key={f.id} feedback={f} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
