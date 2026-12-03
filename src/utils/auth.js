// Reads the login saved by authService.login: { success, user: { role, ... }, token }
//   superadmin — everything, incl. amounts, data downloads, users and the activity log
//   admin      — bookings, prasad, scanning and reports (no amounts / downloads / users)
//   gate       — gate staff: view bookings and check in today's tickets (the API enforces this)
const ROLE_OF = (r) => (r === "superadmin" ? "superadmin" : r === "gate" ? "gate" : "admin"); // legacy "subadmin" → admin

export const getAuth = () => {
  try {
    const raw = JSON.parse(localStorage.getItem("user"));
    const user = raw?.user ?? raw?.admin ?? null;
    const role = ROLE_OF(user?.role);
    return { user, token: raw?.token, role, isSuperAdmin: role === "superadmin", isGate: role === "gate", canEdit: role !== "gate" };
  } catch {
    return { user: null, token: undefined, role: "admin", isSuperAdmin: false, isGate: false, canEdit: true };
  }
};

export const isSuperAdmin = () => getAuth().isSuperAdmin;
export const isGate = () => getAuth().isGate;
/** Data exports (Excel / CSV / PDF reports) — super admin only */
export const canDownload = () => getAuth().isSuperAdmin;
export const DOWNLOAD_LOCKED = "Only a super admin can download data";

export const roleLabel = (role) => (role === "superadmin" ? "Super Admin" : role === "gate" ? "Gate Staff" : "Admin");

// Screens gate staff can open (view only); everything else sends them to the scanner
export const GATE_PAGES = [
  "", "scan-ticket", "temple-booking", "offline-prasad", "abhishek--registration",
  "panchamrit--registration", "hawanatmak--registration", "nitya--mangal--registration", "special--registration",
  "bhomayag--registration", "laghu-bhaum-yag--registration", "maha-bhaum-yag--registration", "darshan--booking",
];
