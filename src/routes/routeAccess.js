export const normalizeRole = (role) =>
  typeof role === "string" ? role.toLowerCase() : "";

export const getDefaultAuthenticatedPath = (user) =>
  normalizeRole(user?.role) === "manager" ? "/manager" : "/assistant";

export const isRoleAllowed = (userRole, allowedRoles) => {
  if (!allowedRoles) return true;
  const role = normalizeRole(userRole);
  return allowedRoles.some((allowedRole) => normalizeRole(allowedRole) === role);
};
