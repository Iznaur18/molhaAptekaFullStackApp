import mongoose from "mongoose";
const { Schema } = mongoose;
const schema = new Schema(
  {
    productId: { type: String, required: true },
    sellerId: { type: String, required: true },
    name: String,
    days: Number,
    repeat: Boolean,
    tiers: [{ _id: false, qty: Number, price: Number }],
    phase: {
      type: String,
      enum: ["collect", "confirm", "ready", "cancelled"],
      default: "collect",
    },
    active: { type: Boolean, default: true },
    deadline: Date,
    price: Number,
    members: [{ user: String, qty: Number, submittedAt: Date }],
  },
  { timestamps: true, optimisticConcurrency: true },
);
schema.index(
  { productId: 1 },
  { unique: true, partialFilterExpression: { active: true } },
);
schema.index({ "members.user": 1, phase: 1 });
schema.index({ sellerId: 1, phase: 1, createdAt: -1 });
schema.index({ active: 1, deadline: 1 });
export default mongoose.model("GroupBuy", schema);
