import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { clearAuthCookie, setAuthCookie } from '../utils/authToken.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');

  // Same answer for an unknown email and a wrong password.
  const passwordMatches = await verifyPassword(password, user?.passwordHash);
  if (!user || !passwordMatches) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'The email or password is incorrect.');
  }
  if (!user.isActive) {
    throw new ApiError(
      403,
      'ACCOUNT_DEACTIVATED',
      'This account has been deactivated. Contact your administrator.',
    );
  }

  setAuthCookie(res, user);
  res.json({ user: user.toPublic() });
}

export function logout(req, res) {
  clearAuthCookie(res);
  res.status(204).end();
}

export function me(req, res) {
  res.json({ user: req.user.toPublic() });
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user.id).select('+passwordHash');

  if (!(await verifyPassword(currentPassword, user.passwordHash))) {
    const message = 'The current password is incorrect.';
    throw new ApiError(400, 'WRONG_PASSWORD', message, { currentPassword: message });
  }

  user.passwordHash = await hashPassword(newPassword);
  user.mustChangePassword = false;
  user.tokenVersion += 1; // log out every other device
  await user.save();

  setAuthCookie(res, user); // keep this device logged in
  res.json({ user: user.toPublic() });
}
