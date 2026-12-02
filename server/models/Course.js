import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, maxlength: 3000 },
    category: { type: String, required: true, trim: true },
    thumbnail: { type: String, default: '' },
    price: { type: Number, default: 0, min: 0 }, // 0 = free
    instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    isPublished: { type: Boolean, default: false },
    isApproved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Indexes for catalog browsing and filtering (NFR: performance).
courseSchema.index({ category: 1 });
courseSchema.index({ isPublished: 1, isApproved: 1, createdAt: -1 });
courseSchema.index({ instructor: 1 });

export default mongoose.model('Course', courseSchema);
