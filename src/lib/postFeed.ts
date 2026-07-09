import { Post } from "@/lib/models/Post";
import { Like } from "@/lib/models/Like";
import { Comment } from "@/lib/models/Comment";

export type EmbeddedPostDTO = {
  id: string;
  content: string;
  imageUrl: string;
  linkUrl: string;
  linkPreview: { title: string; description: string; image: string } | null;
  createdAt: string;
  author: { id: string; name: string; avatarUrl?: string } | null;
};

export type PostDTO = EmbeddedPostDTO & {
  likeCount: number;
  isLiked: boolean;
  commentCount: number;
  isReshare: boolean;
  originalPost: EmbeddedPostDTO | null;
};

function toEmbedded(p: any): EmbeddedPostDTO {
  return {
    id: p._id.toString(),
    content: p.content,
    imageUrl: p.imageUrl,
    linkUrl: p.linkUrl,
    linkPreview: p.linkPreview ?? null,
    createdAt: p.createdAt,
    author: p.author
      ? { id: p.author._id.toString(), name: p.author.name, avatarUrl: p.author.avatarUrl }
      : null,
  };
}

/**
 * Loads posts matching `filter`, resolving:
 * - author info
 * - the original post for reshares (gracefully null if the original was deleted)
 * - like count + whether `viewerId` has liked each post
 */
export async function loadPostsWithMeta(
  filter: Record<string, unknown>,
  viewerId: string,
  limit = 50
): Promise<PostDTO[]> {
  const postDocs = await Post.find(filter)
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate("author", "name avatarUrl")
    .lean();

  const originalIds = (postDocs as any[]).filter((p) => p.originalPost).map((p) => p.originalPost);

  const originalsMap = new Map<string, any>();
  if (originalIds.length > 0) {
    const originals = await Post.find({ _id: { $in: originalIds } })
      .populate("author", "name avatarUrl")
      .lean();
    for (const o of originals as any[]) {
      originalsMap.set(o._id.toString(), o);
    }
  }

  const postIds = (postDocs as any[]).map((p) => p._id);
  const [likeCounts, myLikes, commentCounts] = await Promise.all([
    Like.aggregate([{ $match: { post: { $in: postIds } } }, { $group: { _id: "$post", count: { $sum: 1 } } }]),
    Like.find({ post: { $in: postIds }, user: viewerId }).select("post").lean(),
    Comment.aggregate([{ $match: { post: { $in: postIds } } }, { $group: { _id: "$post", count: { $sum: 1 } } }]),
  ]);
  const likeCountMap = new Map(likeCounts.map((l: any) => [l._id.toString(), l.count as number]));
  const likedSet = new Set((myLikes as any[]).map((l) => l.post.toString()));
  const commentCountMap = new Map(commentCounts.map((c: any) => [c._id.toString(), c.count as number]));

  return (postDocs as any[]).map((p) => {
    const isReshare = Boolean(p.originalPost);
    const original = isReshare ? originalsMap.get(p.originalPost.toString()) ?? null : null;

    return {
      ...toEmbedded(p),
      likeCount: likeCountMap.get(p._id.toString()) ?? 0,
      isLiked: likedSet.has(p._id.toString()),
      commentCount: commentCountMap.get(p._id.toString()) ?? 0,
      isReshare,
      originalPost: original ? toEmbedded(original) : null,
    };
  });
}
