module.exports = (...allowedRoles) => {
  return (req, res, next) => {
    const roles = allowedRoles.flat();
    if (roles.includes('admin')) {
      roles.push('host'); // host automatically inherits admin rights
    }
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({
        message: `Access denied. ${roles.join(' or ')} only.`
      });
    }
    next();
  };
};