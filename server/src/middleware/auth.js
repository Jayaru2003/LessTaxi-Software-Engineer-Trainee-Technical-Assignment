import { ROLES, User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { COOKIE_NAME, readAuthToken } from '../utils/authToken.js';

// Loads the user on every request, so deactivating an account or changing its
// password takes effect immediately rather than when the token expires.
export async function requireAuth(req, res, next) {
  const token = readAuthToken(req.cookies[COOKIE_NAME]);
  const user = token && (await User.findById(token.sub));

  if (!user || !user.isActive || user.tokenVersion !== token.version) {
    throw new ApiError(401, 'NOT_AUTHENTICATED', 'Please log in to continue.');
  }

  req.user = user;
  next();
}

// Use after requireAuth on routes with an employee's :id. Employees must be asking
// about themselves.
export function requireSelfOrAdmin(req, res, next) {
  const isSelf = req.params.id === req.user.id;
  requireRole(isSelf ? req.user.role : ROLES.ADMIN)(req, res, next);
}

// Use after requireAuth on routes for everyone who has finished setting up their login.
export function requireAnyRole(req, res, next) {
  requireRole(req.user.role)(req, res, next);
}

// Use after requireAuth. Also blocks anyone still using a temporary password.
export function requireRole(role) {
  return (req, res, next) => {
    if (req.user.mustChangePassword) {
      throw new ApiError(
        403,
        'PASSWORD_CHANGE_REQUIRED',
        'Change your temporary password before continuing.',
      );
    }
    if (req.user.role !== role) {
      throw new ApiError(403, 'FORBIDDEN', 'You do not have access to this.');
    }
    next();
  };
}
