import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Follow } from "@/lib/models/Follow";
import { loadPostsWithMeta } from "@/lib/postFeed";
import { PostComposer } from "@/components/PostComposer";
import { PostCard } from "@/components/PostCard";
import { cn } from "@/lib/utils";
import { ORG_NAME } from "@/lib/config";

export default async function FeedPage({ searchParams }: { searchParams: { tab?: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;

  await connectToDatabase();

  const tab = searchParams?.tab === "following" ? "following" : "everyone";

  // Group posts only ever appear on their group's own page, not the main feed.
  let filter: Record<string, unknown> = { group: null };
  let followingCount = 0;

  if (tab === "following") {
    const followingIds = await Follow.find({ follower: session.user.id }).distinct("following");
    followingCount = followingIds.length;
    filter = { ...filter, author: { $in: [...followingIds, session.user.id] } };
  }

  const posts = await loadPostsWithMeta(filter, session.user.id, 50);

  const tabClass = (active: boolean) =>
    cn(
      "rounded-md px-3 py-1.5 text-sm font-medium",
      active ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100"
    );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="mb-1 text-2xl font-bold text-slate-900">Feed</h1>
        <p className="text-sm text-slate-600">Updates from {ORG_NAME}.</p>
      </div>

      <div className="flex gap-1 border-b border-slate-200 pb-2">
        <Link href="/feed" className={tabClass(tab === "everyone")}>
          Everyone
        </Link>
        <Link href="/feed?tab=following" className={tabClass(tab === "following")}>
          Following
        </Link>
      </div>

      <PostComposer />

      {posts.length === 0 ? (
        <p className="text-sm text-slate-500">
          {tab === "following" && followingCount === 0
            ? "You're not following anyone yet — follow colleagues from the directory or their profile to see their posts here."
            : "No posts yet. Be the first to share something!"}
        </p>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} currentUserId={session.user.id} />
          ))}
        </div>
      )}
    </div>
  );
}
