import mongoose, { Schema, models, model, InferSchemaType } from "mongoose";

const LikeSchema = new Schema(
  {
    post: { type: Schema.Types.ObjectId, ref: "Post", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

LikeSchema.index({ post: 1, user: 1 }, { unique: true });

export type LikeDoc = InferSchemaType<typeof LikeSchema> & { _id: mongoose.Types.ObjectId };

export const Like = models.Like || model("Like", LikeSchema);
