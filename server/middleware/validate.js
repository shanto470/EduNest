import { validationResult } from 'express-validator';

// Runs after express-validator chains; returns 400 with the first readable message.
export default (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const errors = result.array().map((e) => ({ field: e.path, message: e.msg }));
  res.status(400).json({ success: false, data: errors, message: errors[0].message });
};
