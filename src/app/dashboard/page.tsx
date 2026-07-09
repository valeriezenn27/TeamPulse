import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { User } from "@/lib/models/User";
import { Follow } from "@/lib/models/Follow";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { FollowButton } from "@/components/FollowButton";
import { ORG_NAME } from "@/lib/config";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;

  await connectToDatabase();

  const q = searchParams?.q?.trim() ?? "";

  const filter: Record<string, unknown> = { _id: { $ne: session.user.id } };
  if (q) {
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: regex }, { department: regex }, { jobTitle: regex }];
  }

  const colleagues = await User.find(filter)
    .select("_id name department jobTitle avatarUrl")
    .sort({ name: 1 })
    .lean();

  const followingIds = await Follow.find({ follower: session.user.id }).distinct("following");
  const followingSet = new Set(followingIds.map((id: any) => id.toString()));

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-slate-900">Employee Directory</h1>
      <p className="mb-4 text-sm text-slate-600">
        Browse your colleagues at {ORG_NAME} and give them feedback.
      </p>

      <form action="/dashboard" method="get" className="mb-6 flex gap-2">
        <Input name="q" placeholder="Search by name, department, or job title" defaultValue={q} />
        <Button type="submit" variant="secondary">
          Search
        </Button>
        {q && (
          <Link href="/dashboard">
            <Button type="button" variant="ghost">
              Clear
            </Button>
          </Link>
        )}
      </form>

      {colleagues.length === 0 ? (
        <p className="text-sm text-slate-500">
          {q
            ? `No colleagues match "${q}".`
            : "No other colleagues have registered yet. Invite your team to sign up!"}
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {colleagues.map((c) => {
            const id = c._id.toString();
            return (
              <Card key={id} className="flex items-center justify-between gap-3 transition hover:border-brand-300 hover:shadow-md">
                <Link href={`/profile/${id}`} className="flex min-w-0 items-center gap-3">
                  <Avatar name={c.name} avatarUrl={c.avatarUrl} />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">{c.name}</p>
                    <p className="truncate text-xs text-slate-500">
                      {[c.jobTitle, c.department].filter(Boolean).join(" · ") || ORG_NAME}
                    </p>
                  </div>
                </Link>
                <FollowButton userId={id} initialFollowing={followingSet.has(id)} />
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
