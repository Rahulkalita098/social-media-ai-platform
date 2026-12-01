// UI hints only. The backend enforces these rules on every request.
export const canEditContent = (role) => ["OWNER", "ADMIN", "EDITOR"].includes(role);
export const canManageWorkspace = (role) => ["OWNER", "ADMIN"].includes(role);
