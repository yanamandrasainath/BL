const jwt = require('jsonwebtoken');
const { db } = require('./db');

const JWT_SECRET = process.env.JWT_SECRET || 'stackbridge-capstone-dev-secret-2026';

function signToken(user) {
  return jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function getUserFromRequest(req) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = db.prepare(`
      SELECT id, email, name, role, country, timezone, company, project_description,
             company_logo, website, industry, company_size, location, phone,
             company_description, preferred_technologies, business_requirements,
             admin_role, account_status, account_active, messaging_suspended, company_verified,
             created_at
      FROM users WHERE id = ?
    `).get(payload.userId);
    if (!user || user.account_active === 0 || user.account_status === 'suspended' || user.account_status === 'deleted') {
      return null;
    }
    user.projectDescription = user.project_description || '';
    user.companyLogo = user.company_logo || '';
    user.companySize = user.company_size || '';
    user.companyDescription = user.company_description || '';
    user.preferredTechnologies = user.preferred_technologies || '';
    user.businessRequirements = user.business_requirements || '';
    user.adminRole = user.admin_role || 'super_admin';
    user.accountStatus = user.account_status || 'active';
    user.messagingSuspended = Boolean(user.messaging_suspended);
    user.companyVerified = Boolean(user.company_verified);
    if (user.role === 'consultant') {
      const consultant = db.prepare('SELECT * FROM consultants WHERE user_id = ?').get(user.id);
      user.consultant = consultant || null;
    }
    return user;
  } catch {
    return null;
  }
}

function optionalAuth(req, _res, next) {
  req.user = getUserFromRequest(req);
  next();
}

function requireAuth(req, res, next) {
  const user = getUserFromRequest(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  req.user = user;
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden for current account role' });
    }
    next();
  };
}

function requireAdminScope(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    const staffRole = req.user.adminRole || 'super_admin';
    if (staffRole === 'super_admin' || allowedRoles.includes(staffRole)) {
      return next();
    }
    return res.status(403).json({ error: `Admin role "${staffRole}" lacks permission for this action.` });
  };
}

module.exports = {
  signToken,
  optionalAuth,
  requireAuth,
  requireRole,
  requireAdminScope
};
