import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { signToken, sha256, randomToken } from '../utils/token.js';
import { sendPasswordResetEmail } from '../services/emailService.js';

const GENERIC_RESET_MSG = 'If an account with that email exists, a reset link has been sent.';

// FR1: register as student or instructor (admin can never be created here).
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (await User.findOne({ email: email.toLowerCase() })) {
    throw new AppError('An account with this email already exists.', 409);
  }
  const user = await User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 12),
    role: role === 'instructor' ? 'instructor' : 'student',
  });
  ok(res, { user, token: signToken(user) }, 'Account created.', 201);
});

// FR2: login with JWT.
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  const valid = user && (await bcrypt.compare(password, user.passwordHash));
  if (!valid) throw new AppError('Incorrect email or password.', 401);
  if (!user.isActive) throw new AppError('This account has been deactivated.', 403);
  ok(res, { user, token: signToken(user) }, 'Logged in.');
});

export const me = asyncHandler(async (req, res) => ok(res, { user: req.user }));

// FR4: update name, bio, profile picture URL.
export const updateProfile = asyncHandler(async (req, res) => {
  for (const field of ['name', 'bio', 'profilePicture']) {
    if (req.body[field] !== undefined) req.user[field] = req.body[field];
  }
  await req.user.save();
  ok(res, { user: req.user }, 'Profile updated.');
});

// FR3: emailed reset link. Always answers the same way so emails cannot be probed.
export const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email.toLowerCase() });
  if (user && user.isActive) {
    const token = randomToken();
    user.resetPasswordToken = sha256(token); // only the hash is stored
    user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();
    const link = `${process.env.CLIENT_URL}/reset-password/${token}`;
    try {
      await sendPasswordResetEmail(user, link);
    } catch (err) {
      console.error('Reset email failed:', err.response?.data || err.message);
    }
  }
  ok(res, null, GENERIC_RESET_MSG);
});

export const resetPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    resetPasswordToken: sha256(req.params.token),
    resetPasswordExpires: { $gt: new Date() },
  }).select('+passwordHash +resetPasswordToken +resetPasswordExpires');
  if (!user) throw new AppError('This reset link is invalid or has expired.', 400);
  user.passwordHash = await bcrypt.hash(req.body.password, 12);
  user.resetPasswordToken = undefined; // single use
  user.resetPasswordExpires = undefined;
  await user.save();
  ok(res, null, 'Password updated. You can now log in.');
});
