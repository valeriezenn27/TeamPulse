import mongoose, { Schema, models, model, InferSchemaType } from "mongoose";

const FeedbackSchema = new Schema(
  {
    fromUser: { type: Schema.Types.ObjectId, ref: "User", required: true },
    toUser: { type: Schema.Types.ObjectId, ref: "User", required: true },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    visibility: {
      type: String,
      enum: ["visible", "hidden"],
      default: "visible",
    },
  },
  { timestamps: true }
);

FeedbackSchema.index({ toUser: 1, createdAt: -1 });
FeedbackSchema.index({ fromUser: 1, createdAt: -1 });

export type FeedbackDoc = InferSchemaType<typeof FeedbackSchema> & { _id: mongoose.Types.ObjectId };

export const Feedback = models.Feedback || model("Feedback", FeedbackSchema);
