import mongoose, { Schema, models, model, InferSchemaType } from "mongoose";

const FollowSchema = new Schema(
  {
    follower: { type: Schema.Types.ObjectId, ref: "User", required: true },
    following: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

FollowSchema.index({ follower: 1, following: 1 }, { unique: true });

export type FollowDoc = InferSchemaType<typeof FollowSchema> & { _id: mongoose.Types.ObjectId };

export const Follow = models.Follow || model("Follow", FollowSchema);
