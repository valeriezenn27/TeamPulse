import mongoose, { Schema, models, model, InferSchemaType } from "mongoose";

const GroupSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 1000, default: "" },
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    // Includes the owner. Membership is self-service (join/leave) — no invites
    // or approval flow for this phase.
    members: [{ type: Schema.Types.ObjectId, ref: "User" }],
    isPrivate: { type: Boolean, default: false },
  },
  { timestamps: true }
);

GroupSchema.index({ name: 1 });

export type GroupDoc = InferSchemaType<typeof GroupSchema> & { _id: mongoose.Types.ObjectId };

export const Group = models.Group || model("Group", GroupSchema);
