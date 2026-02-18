const { ZodError } = require('zod');
const { registerSchema, loginSchema } = require('./auth.schema');
const { registerUser, loginUser } = require('./auth.service');

async function register(req, res, next) {
  try {
    const payload = registerSchema.parse(req.body);
    const result = await registerUser({
      email: payload.email,
      name: payload.name,
      password: payload.password
    });
    return res.status(201).json(result);
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({ message: 'Validation error', errors: error.flatten() });
    }
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const payload = loginSchema.parse(req.body);
    const result = await loginUser(payload);
    return res.status(200).json(result);
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({ message: 'Validation error', errors: error.flatten() });
    }
    return next(error);
  }
}

module.exports = {
  register,
  login
};
