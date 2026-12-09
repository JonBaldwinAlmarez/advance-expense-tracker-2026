import mongoose, { Schema, Types } from "mongoose";

// Shape of an income document in MongoDB
export type IExpense = {
  description: string;
  amount: number;
  category: string;
  date: Date;
  userId: Types.ObjectId; // the user who owns this income
  type: "expense";
};

const expenseSchema = new Schema<IExpense>(
  {
    description: { type: String, required: true },
    amount: { type: Number, required: true },
    category: { type: String, required: true },
    date: { type: Date, required: true },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User", // must match the model name in userModel.ts
      required: true,
    },
    type: { type: String, default: "expense" },
  },
  { timestamps: true },
);

const expenseModel = mongoose.model<IExpense>("expense", expenseSchema);

export default expenseModel;
