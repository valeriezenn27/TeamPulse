import mongoose, { Schema, models, model, InferSchemaType } from "mongoose";

const LinkPreviewSchema = new Schema(
  {
    title: { type: String, default: "" },
    description: { type: String, default: "" },
    image: { type: String, default: "" },
  },
  { _id: false }
);

const PostSchema = new Schema(
  {
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, trim: true, maxlength: 5000, default: "" },
    imageUrl: { type: String, default: "" },
    linkUrl: { type: String, default: "" },
    linkPreview: { type: LinkPreviewSchema, default: undefined },
    // Set when this post is a reshare of another post. Always points at the
    // root original (reshares of reshares are flattened one level).
    originalPost: { type: Schema.Types.ObjectId, ref: "Post", default: null },
    // Set when this post was made inside a group. Group posts never appear in
    // the main feed — only on the group's own page.
    group: { type: Schema.Types.ObjectId, ref: "Group", default: null },
  },
  { timestamps: true }
);

PostSchema.index({ createdAt: -1 });
PostSchema.index({ group: 1, createdAt: -1 });

export type PostDoc = InferSchemaType<typeof PostSchema> & { _id: mongoose.Types.ObjectId };

export const Post = models.Post || model("Post", PostSchema);
