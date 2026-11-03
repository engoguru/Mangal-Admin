// Reads the login saved by authService.login: { success, user: { role, ... }, token }
export const getAuth = () => {
  try {
    const raw = JSON.parse(localStorage.getItem("user"));
    const user = raw?.user ?? raw?.admin ?? null;
    const role = user?.role === "superadmin" ? "superadmin" : "admin"; // legacy "subadmin" → admin
    return { user, token: raw?.token, role, isSuperAdmin: role === "superadmin" };
  } catch {
    return { user: null, token: undefined, role: "admin", isSuperAdmin: false };
  }
};

export const isSuperAdmin = () => getAuth().isSuperAdmin;

export const roleLabel = (role) => (role === "superadmin" ? "Super Admin" : "Admin");
