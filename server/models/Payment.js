import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'BDT' },
    method: { type: String, enum: ['simulated'], default: 'simulated' },
    status: { type: String, enum: ['pending', 'succeeded', 'failed'], default: 'pending' },
    transactionId: { type: String },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

paymentSchema.index({ student: 1, createdAt: -1 });

export default mongoose.model('Payment', paymentSchema);
