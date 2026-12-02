import Course from '../models/Course.js';
import Payment from '../models/Payment.js';
import Enrollment from '../models/Enrollment.js';
import Notification from '../models/Notification.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { isPublic } from '../services/accessService.js';
import { createPaymentIntent, processOutcome } from '../services/paymentService.js';

// FR13: start a purchase. Creates (or reuses) a pending payment.
export const checkout = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course || !isPublic(course)) throw new AppError('Course not found.', 404);
  if (course.price <= 0) throw new AppError('This course is free. Use the Enroll button instead.', 400);
  if (await Enrollment.exists({ student: req.user._id, course: course._id })) {
    throw new AppError('You are already enrolled in this course.', 409);
  }

  let payment = await Payment.findOne({ student: req.user._id, course: course._id, status: 'pending' });
  if (payment && payment.amount !== course.price) {
    payment.amount = course.price; // price changed since the last attempt
    await payment.save();
  }
  if (!payment) payment = await Payment.create(createPaymentIntent({ studentId: req.user._id, course }));
  ok(res, { payment, course: { _id: course._id, title: course.title, thumbnail: course.thumbnail } }, 'Checkout started.', 201);
});

// FR14: confirm the outcome. The server decides access, never the client.
export const confirmPayment = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) throw new AppError('Payment not found.', 404);
  if (String(payment.student) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new AppError('This payment does not belong to you.', 403);
  }
  if (payment.status !== 'pending') throw new AppError(`This payment is already ${payment.status}.`, 409);

  const course = await Course.findById(payment.course);
  const stillValid = course && isPublic(course) && course.price === payment.amount;
  const outcome = stillValid ? req.body.outcome : 'failure';
  const result = processOutcome(outcome);

  // Atomic update: only one request can move a payment out of "pending".
  const updated = await Payment.findOneAndUpdate({ _id: payment._id, status: 'pending' }, result, { new: true });
  if (!updated) throw new AppError('This payment was already processed.', 409);

  if (updated.status === 'succeeded') {
    try {
      await Enrollment.create({ student: updated.student, course: updated.course, payment: updated._id });
      await Notification.create({
        user: updated.student,
        course: updated.course,
        message: `Payment received. You are now enrolled in "${course.title}".`,
      });
    } catch (err) {
      if (err.code !== 11000) throw err; // already enrolled: fine
    }
    return ok(res, { payment: updated }, 'Payment successful. You are enrolled!');
  }
  const message = stillValid ? 'Payment failed. You were not charged. You can try again.' : 'This course changed or is unavailable. Payment cancelled.';
  ok(res, { payment: updated }, message);
});

export const myPayments = asyncHandler(async (req, res) => {
  const payments = await Payment.find({ student: req.user._id }).sort({ createdAt: -1 }).populate('course', 'title thumbnail');
  ok(res, { payments });
});
