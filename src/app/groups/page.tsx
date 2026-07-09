import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Group } from "@/lib/models/Group";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { CreateGroupForm } from "@/components/CreateGroupForm";
import { GroupJoinButton } from "@/components/GroupJoinButton";

export default async function GroupsPage({ searchParams }: { searchParams: { q?: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;

  await connectToDatabase();

  const q = searchParams?.q?.trim() ?? "";
  const filter: Record<string, unknown> = {};
  if (q) {
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: regex }, { description: regex }];
  }

  const groups = await Group.find(filter).sort({ createdAt: -1 }).lean();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="mb-1 text-2xl font-bold text-slate-900">Groups</h1>
        <p className="text-sm text-slate-600">
          Create or join a group to share posts with a specific team or interest.
        </p>
      </div>

      <CreateGroupForm />

      <form action="/groups" method="get" className="flex gap-2">
        <Input name="q" placeholder="Search groups by name or description" defaultValue={q} />
        <Button type="submit" variant="secondary">
          Search
        </Button>
        {q && (
          <Link href="/groups">
            <Button type="button" variant="ghost">
              Clear
            </Button>
          </Link>
        )}
      </form>

      {groups.length === 0 ? (
        <p className="text-sm text-slate-500">
          {q ? `No groups match "${q}".` : "No groups yet — create the first one!"}
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {groups.map((g: any) => {
            const id = g._id.toString();
            const isOwner = g.owner.toString() === session.user.id;
            const isMember = g.members.some((m: any) => m.toString() === session.user.id);
            const memberCount = g.members.length;

            return (
              <Card key={id} className="flex items-center justify-between gap-3">
                <Link href={`/groups/${id}`} className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-medium text-slate-900">{g.name}</p>
                    <Badge variant={g.isPrivate ? "muted" : "success"}>
                      {g.isPrivate ? "Private" : "Public"}
                    </Badge>
                  </div>
                  {g.description && <p className="truncate text-xs text-slate-500">{g.description}</p>}
                  <p className="text-xs text-slate-400">
                    {memberCount} member{memberCount === 1 ? "" : "s"}
                  </p>
                </Link>
                {isOwner ? (
                  <Badge variant="default">Owner</Badge>
                ) : (
                  <GroupJoinButton groupId={id} isMember={isMember} />
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
