import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Feedback } from "@/lib/models/Feedback";
import { FeedbackCard } from "@/components/FeedbackCard";

export default async function GivenFeedbackPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;

  await connectToDatabase();

  const feedback = await Feedback.find({ fromUser: session.user.id })
    .sort({ createdAt: -1 })
    .populate("toUser", "name")
    .lean();

  const items = feedback.map((f: any) => ({
    id: f._id.toString(),
    message: f.message,
    visibility: f.visibility,
    createdAt: f.createdAt,
    toUser: f.toUser ? { id: f.toUser._id.toString(), name: f.toUser.name } : null,
  }));

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-slate-900">Feedback You&apos;ve Given</h1>
      <p className="mb-6 text-sm text-slate-600">
        You can delete feedback you sent. The recipient decides whether it stays visible on their profile.
      </p>

      {items.length === 0 ? (
        <p className="text-sm text-slate-500">You haven&apos;t given any feedback yet.</p>
      ) : (
        <div className="space-y-3">
          {items.map((f) => (
            <FeedbackCard key={f.id} feedback={f} showFrom={false} showTo showDelete />
          ))}
        </div>
      )}
    </div>
  );
}
