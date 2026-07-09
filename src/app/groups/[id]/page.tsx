import Link from "next/link";
import { notFound } from "next/navigation";
import mongoose from "mongoose";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Group } from "@/lib/models/Group";
import { User } from "@/lib/models/User";
import { loadPostsWithMeta } from "@/lib/postFeed";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { PostComposer } from "@/components/PostComposer";
import { PostCard } from "@/components/PostCard";
import { GroupJoinButton } from "@/components/GroupJoinButton";
import { DeleteGroupButton } from "@/components/DeleteGroupButton";

export default async function GroupDetailPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;

  if (!mongoose.isValidObjectId(params.id)) notFound();

  await connectToDatabase();

  const group = await Group.findById(params.id).lean();
  if (!group) notFound();

  const g = group as any;
  const isOwner = g.owner.toString() === session.user.id;
  const isMember = g.members.some((m: any) => m.toString() === session.user.id);
  const canView = !g.isPrivate || isMember;
  const memberCount = g.members.length;

  const memberUsers = canView
    ? await User.find({ _id: { $in: g.members } }).select("_id name avatarUrl").lean()
    : [];

  const posts = canView ? await loadPostsWithMeta({ group: params.id }, session.user.id, 50) : [];

  return (
    <div className="space-y-6">
      <Link href="/groups" className="text-sm font-medium text-brand-600 hover:underline">
        ← All groups
      </Link>

      <Card className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">{g.name}</h1>
            <Badge variant={g.isPrivate ? "muted" : "success"}>{g.isPrivate ? "Private" : "Public"}</Badge>
          </div>
          {g.description && <p className="mt-1 text-sm text-slate-600">{g.description}</p>}
          <p className="mt-2 text-xs text-slate-500">
            {memberCount} member{memberCount === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex-shrink-0">
          {isOwner ? <DeleteGroupButton groupId={params.id} /> : <GroupJoinButton groupId={params.id} isMember={isMember} />}
        </div>
      </Card>

      {!canView ? (
        <p className="text-sm text-slate-500">This is a private group. Join to see its posts and members.</p>
      ) : (
        <>
          <div>
            <h2 className="mb-2 text-sm font-semibold text-slate-900">Members</h2>
            <div className="flex flex-wrap gap-2">
              {memberUsers.map((m: any) => (
                <Link
                  key={m._id.toString()}
                  href={`/profile/${m._id.toString()}`}
                  className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-3 hover:border-brand-300"
                >
                  <Avatar name={m.name} avatarUrl={m.avatarUrl} size="sm" />
                  <span className="text-sm text-slate-700">{m.name}</span>
                </Link>
              ))}
            </div>
          </div>

          {isMember ? (
            <PostComposer groupId={params.id} />
          ) : (
            <p className="text-sm text-slate-500">Join this group to post in it.</p>
          )}

          {posts.length === 0 ? (
            <p className="text-sm text-slate-500">No posts in this group yet.</p>
          ) : (
            <div className="space-y-4">
              {posts.map((post) => (
                <PostCard key={post.id} post={post} currentUserId={session.user.id} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
