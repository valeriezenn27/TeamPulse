import Link from "next/link";
import { notFound } from "next/navigation";
import mongoose from "mongoose";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Post } from "@/lib/models/Post";
import { Group } from "@/lib/models/Group";
import { loadPostsWithMeta } from "@/lib/postFeed";
import { PostCard } from "@/components/PostCard";

export default async function PostPermalinkPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;

  if (!mongoose.isValidObjectId(params.id)) notFound();

  await connectToDatabase();

  const rawPost = await Post.findById(params.id).select("group").lean();
  if (!rawPost) notFound();

  // If this post belongs to a private group, only members may view it directly.
  if ((rawPost as any).group) {
    const group = await Group.findById((rawPost as any).group).select("isPrivate members").lean();
    if (group && (group as any).isPrivate) {
      const isMember = (group as any).members.some((m: any) => m.toString() === session.user.id);
      if (!isMember) notFound();
    }
  }

  const posts = await loadPostsWithMeta({ _id: params.id }, session.user.id, 1);
  const post = posts[0];

  if (!post) notFound();

  return (
    <div className="space-y-4">
      <Link href="/feed" className="text-sm font-medium text-brand-600 hover:underline">
        ← Back to feed
      </Link>
      <PostCard post={post} currentUserId={session.user.id} />
    </div>
  );
}
