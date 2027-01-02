
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { ROLES } = require("../utils/roles");

// Middleware to protect routes
const protect = async (req, res, next) => {
  try {
    let token = req.headers.authorization;

    if (token && token.startsWith("Bearer ")) {
      token = token.split(" ")[1];

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      req.user = await User.findById(decoded.id);

      if (!req.user) {
        return res.status(401).json({
          message: "User not found",
        });
      }

      next();
    } else {
      return res.status(401).json({
        message: "Not authorized, no token",
      });
    }
  } catch (error) {
    return res.status(401).json({
      message: "Token failed",
    });
  }
};

// Role requirements are enforced by the API on every request, not by the UI.
const allowRoles = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: "Not authorized" });
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: "Access denied: insufficient permissions" });
  }
  return next();
};

const adminOnly = allowRoles(ROLES.ADMIN);
const managerOrAdmin = allowRoles(ROLES.ADMIN, ROLES.MANAGER);

module.exports = { protect, allowRoles, adminOnly, managerOrAdmin };
