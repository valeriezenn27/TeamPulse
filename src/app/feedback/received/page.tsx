import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Feedback } from "@/lib/models/Feedback";
import { FeedbackCard } from "@/components/FeedbackCard";

export default async function ReceivedFeedbackPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;

  await connectToDatabase();

  const feedbackDocs = await Feedback.find({ toUser: session.user.id })
    .sort({ createdAt: -1 })
    .populate("fromUser", "name")
    .lean();

  const items = feedbackDocs.map((f: any) => ({
    id: f._id.toString(),
    message: f.message,
    visibility: f.visibility,
    createdAt: f.createdAt,
    fromUser: f.fromUser ? { id: f.fromUser._id.toString(), name: f.fromUser.name } : null,
  }));

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-slate-900">My Received Feedback</h1>
      <p className="mb-6 text-sm text-slate-600">
        Only you can see this page. Choose which items are visible on your public profile —
        everything else here stays private to you.
      </p>

      {items.length === 0 ? (
        <p className="text-sm text-slate-500">You haven&apos;t received any feedback yet.</p>
      ) : (
        <div className="space-y-3">
          {items.map((f) => (
            <FeedbackCard key={f.id} feedback={f} showVisibilityToggle />
          ))}
        </div>
      )}
    </div>
  );
}
