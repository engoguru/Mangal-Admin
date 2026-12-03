import { useEffect, useMemo, useState } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import PropTypes from "prop-types";
import {
  AppBar, Avatar, Box, Chip, Collapse, Divider, Drawer, IconButton, List, ListItemButton, ListItemIcon,
  ListItemText, ListSubheader, Menu, MenuItem, Stack, Toolbar, Tooltip, Typography, useMediaQuery,
} from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import { MdOutlineArticle, MdOutlineEvent, MdOutlineFastfood, MdOutlinePhotoLibrary, MdOutlineVolunteerActivism } from "react-icons/md";
import { MdDashboard, MdMenu, MdMenuOpen, MdKeyboardArrowDown, MdOutlineLiveTv, MdTempleHindu, MdLogout, MdHistory, MdAdminPanelSettings, MdOutlineMail, MdVolunteerActivism, MdQrCodeScanner, MdPointOfSale, MdOutlineAssessment, MdPeopleOutline, MdOutlineFactCheck } from "react-icons/md";
import api from "../utils/api";
import { GATE_PAGES, getAuth, roleLabel } from "../utils/auth";

const FULL = 276;
const RAIL = 76;

// Navigation — `super: true` items are only shown to super admins
const NAV = [
  { section: "Overview", items: [{ key: "", label: "Dashboard", icon: <MdDashboard /> }] },
  {
    section: "Bookings",
    items: [
      {
        key: "registrations", label: "Abhishek Registrations", icon: <MdOutlineFactCheck />,
        children: [
          { key: "abhishek--registration", label: "Abhishek" },
          { key: "panchamrit--registration", label: "Panchamrit Abhishek" },
          { key: "hawanatmak--registration", label: "Hawanatmak Shanti" },
          { key: "nitya--mangal--registration", label: "Nitya Mangal Abhishek" },
          { key: "special--registration", label: "Special Abhishek" },
          { key: "bhomayag--registration", label: "Bhomyag" },
          { key: "laghu-bhaum-yag--registration", label: "Laghu Bhaum Yag" },
          { key: "maha-bhaum-yag--registration", label: "Maha Bhaum Yag" },
          { key: "darshan--booking", label: "Sugam Darshan" },
        ],
      },
      { key: "donate", label: "Donations", icon: <MdVolunteerActivism /> },
      { key: "temple-booking", label: "Offline Booking", icon: <MdPointOfSale /> },
      { key: "offline-prasad", label: "Prasad Counter", icon: <MdOutlineFastfood /> },
      { key: "scan-ticket", label: "Scan Ticket", icon: <MdQrCodeScanner /> },
    ],
  },
  {
    section: "Reports",
    items: [
      { key: "booking-report", label: "Booking Report", icon: <MdOutlineAssessment /> },
      { key: "user-wise-report", label: "Counter-wise Report", icon: <MdPeopleOutline /> },
    ],
  },
  {
    section: "Website",
    items: [
      { key: "content/seva", label: "Our Seva", icon: <MdOutlineVolunteerActivism /> },
      { key: "content/events", label: "Events", icon: <MdOutlineEvent /> },
      { key: "content/blog", label: "Blog", icon: <MdOutlineArticle /> },
      { key: "content/gallery", label: "Gallery", icon: <MdOutlinePhotoLibrary /> },
      { key: "contact-query", label: "Contact Queries", icon: <MdOutlineMail /> },
      {
        key: "live", label: "Live Darshan", icon: <MdOutlineLiveTv />,
        children: [
          { key: "add-live-link", label: "Add Live Link" },
          { key: "link-list", label: "Live Links" },
        ],
      },
    ],
  },
  {
    section: "Administration",
    super: true,
    items: [
      { key: "admins", label: "Admins & Roles", icon: <MdAdminPanelSettings /> },
      { key: "activity-log", label: "Activity Log", icon: <MdHistory /> },
    ],
  },
];

// Pages reachable only from inside other pages still get a title
const EXTRA_TITLES = { "add-admins": "Admins & Roles" };

const initials = (name = "") => name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "A";

const NavContent = ({ rail, activeKey, onGo, isSuper, isGate }) => {
  const [open, setOpen] = useState({});
  // Gate staff see only the screens they may open
  const sections = NAV.filter((s) => !s.super || isSuper)
    .map((s) => (isGate ? { ...s, items: s.items.filter((it) => GATE_PAGES.includes(it.key) || it.children?.some((c) => GATE_PAGES.includes(c.key))) } : s))
    .filter((s) => s.items.length);

  useEffect(() => {
    sections.forEach((s) => s.items.forEach((it) => {
      if (it.children?.some((c) => c.key === activeKey)) setOpen((o) => ({ ...o, [it.key]: true }));
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey]);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", bgcolor: "#1c0a0a", color: "#fff" }}>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ px: rail ? 0 : 2.5, py: 2.25, justifyContent: rail ? "center" : "flex-start" }}>
        <Box sx={{ width: 42, height: 42, borderRadius: 3, display: "grid", placeItems: "center", background: "linear-gradient(135deg,#dc2626,#991b1b)", boxShadow: "0 10px 24px -8px rgba(220,38,38,.7)", flexShrink: 0 }}>
          <MdTempleHindu size={24} />
        </Box>
        {!rail && (
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontFamily: '"Yatra One", serif', fontSize: 19, lineHeight: 1.1 }} noWrap>Mangal Grah Mandir</Typography>
            <Typography variant="caption" sx={{ color: alpha("#fff", 0.6) }}>Admin Console</Typography>
          </Box>
        )}
      </Stack>
      <Divider sx={{ borderColor: alpha("#fff", 0.08) }} />

      <Box sx={{ flex: 1, overflowY: "auto", px: rail ? 1 : 1.5, py: 1.5 }}>
        {sections.map((s) => (
          <List
            key={s.section}
            dense
            subheader={!rail && (
              <ListSubheader disableSticky sx={{ bgcolor: "transparent", color: alpha("#fff", 0.45), fontSize: 11, fontWeight: 700, letterSpacing: "0.14em", lineHeight: "32px", textTransform: "uppercase" }}>
                {s.section}
              </ListSubheader>
            )}
            sx={{ mb: 0.5 }}
          >
            {s.items.map((it) => {
              if (!it.children) {
                const btn = (
                  <ListItemButton
                    key={it.key || "home"}
                    selected={activeKey === it.key}
                    onClick={() => onGo(it.key)}
                    sx={{ mb: 0.5, px: rail ? 0 : 1.5, justifyContent: rail ? "center" : "flex-start", color: alpha("#fff", 0.8), "&:hover": { bgcolor: alpha("#fff", 0.08) } }}
                  >
                    <ListItemIcon sx={{ minWidth: rail ? 0 : 38, color: "inherit", fontSize: 21 }}>{it.icon}</ListItemIcon>
                    {!rail && <ListItemText primary={it.label} primaryTypographyProps={{ fontSize: 14.5, fontWeight: 600 }} />}
                  </ListItemButton>
                );
                return rail ? <Tooltip key={it.key || "home"} title={it.label} placement="right">{btn}</Tooltip> : btn;
              }
              const hasActive = it.children.some((c) => c.key === activeKey);
              const isOpen = !!open[it.key] && !rail;
              return (
                <Box key={it.key}>
                  <Tooltip title={rail ? it.label : ""} placement="right">
                    <ListItemButton
                      onClick={() => (rail ? onGo(it.children[0].key) : setOpen((o) => ({ ...o, [it.key]: !o[it.key] })))}
                      sx={{ mb: 0.5, px: rail ? 0 : 1.5, justifyContent: rail ? "center" : "flex-start", color: hasActive ? "#fff" : alpha("#fff", 0.8), bgcolor: hasActive && !isOpen ? alpha("#fff", 0.08) : "transparent", "&:hover": { bgcolor: alpha("#fff", 0.08) } }}
                    >
                      <ListItemIcon sx={{ minWidth: rail ? 0 : 38, color: "inherit", fontSize: 21 }}>{it.icon}</ListItemIcon>
                      {!rail && (
                        <>
                          <ListItemText primary={it.label} primaryTypographyProps={{ fontSize: 14.5, fontWeight: 600 }} />
                          <MdKeyboardArrowDown style={{ transition: "transform .2s", transform: isOpen ? "rotate(180deg)" : "none" }} />
                        </>
                      )}
                    </ListItemButton>
                  </Tooltip>
                  <Collapse in={isOpen} unmountOnExit>
                    <List dense disablePadding sx={{ ml: 2.5, pl: 1.5, borderLeft: `1px solid ${alpha("#fff", 0.12)}` }}>
                      {it.children.map((c) => (
                        <ListItemButton
                          key={c.key}
                          onClick={() => onGo(c.key)}
                          sx={{ py: 0.6, mb: 0.25, color: activeKey === c.key ? "#fecaca" : alpha("#fff", 0.65), bgcolor: activeKey === c.key ? alpha("#dc2626", 0.25) : "transparent", "&:hover": { bgcolor: alpha("#fff", 0.08), color: "#fff" } }}
                        >
                          <ListItemText primary={c.label} primaryTypographyProps={{ fontSize: 13.5, fontWeight: activeKey === c.key ? 700 : 500 }} />
                        </ListItemButton>
                      ))}
                    </List>
                  </Collapse>
                </Box>
              );
            })}
          </List>
        ))}
      </Box>

      {!rail && (
        <Box sx={{ m: 1.5, p: 1.75, borderRadius: 3, bgcolor: alpha("#fff", 0.06), border: `1px solid ${alpha("#fff", 0.08)}` }}>
          <Typography variant="caption" sx={{ color: alpha("#fff", 0.6) }}>॥ जय मंगल देव ॥</Typography>
        </Box>
      )}
    </Box>
  );
};

NavContent.propTypes = { rail: PropTypes.bool, activeKey: PropTypes.string, onGo: PropTypes.func, isSuper: PropTypes.bool, isGate: PropTypes.bool };

const MainLayout = () => {
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up("lg"));
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuEl, setMenuEl] = useState(null);
  const { user, role, isSuperAdmin, isGate } = getAuth();

  const activeKey = location.pathname.replace(/^\/admin\/?/, "").replace(/\/$/, "");
  const title = useMemo(() => {
    for (const s of NAV) for (const it of s.items) {
      if (it.key === activeKey) return it.label;
      const c = it.children?.find((x) => x.key === activeKey);
      if (c) return c.label;
    }
    return EXTRA_TITLES[activeKey] || "Admin";
  }, [activeKey]);

  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  const go = (key) => navigate(key ? `/admin/${key}` : "/admin");

  const signOut = async () => {
    try { await api.post("user/logout"); } catch { /* already logged out */ }
    localStorage.removeItem("user");
    navigate("/");
    window.location.reload();
  };

  const width = desktop ? (collapsed ? RAIL : FULL) : FULL;

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "background.default" }}>
      {desktop ? (
        <Drawer variant="permanent" sx={{ width, flexShrink: 0, transition: "width .25s", "& .MuiDrawer-paper": { width, border: 0, transition: "width .25s", overflowX: "hidden" } }}>
          <NavContent rail={collapsed} activeKey={activeKey} onGo={go} isSuper={isSuperAdmin} isGate={isGate} />
        </Drawer>
      ) : (
        <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} ModalProps={{ keepMounted: true }} sx={{ "& .MuiDrawer-paper": { width: FULL, border: 0 } }}>
          <NavContent activeKey={activeKey} onGo={go} isSuper={isSuperAdmin} isGate={isGate} />
        </Drawer>
      )}

      <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <AppBar position="sticky" color="inherit" elevation={0} sx={{ bgcolor: alpha("#fff", 0.85), backdropFilter: "blur(10px)", borderBottom: `1px solid ${theme.palette.divider}` }}>
          <Toolbar sx={{ gap: 1.5, minHeight: { xs: 60, sm: 68 } }}>
            <IconButton onClick={() => (desktop ? setCollapsed((c) => !c) : setMobileOpen(true))} aria-label="Toggle menu" sx={{ color: "primary.main" }}>
              {desktop && !collapsed ? <MdMenuOpen /> : <MdMenu />}
            </IconButton>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="h6" noWrap sx={{ lineHeight: 1.2 }}>{title}</Typography>
              <Typography variant="caption" color="text.secondary" noWrap sx={{ display: { xs: "none", sm: "block" } }}>
                {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
              </Typography>
            </Box>
            <Chip size="small" color={isSuperAdmin ? "primary" : "default"} variant={isSuperAdmin ? "filled" : "outlined"} label={roleLabel(role)} sx={{ display: { xs: "none", sm: "inline-flex" } }} />
            <IconButton onClick={(e) => setMenuEl(e.currentTarget)} aria-label="Account menu" sx={{ p: 0.5 }}>
              <Avatar sx={{ width: 38, height: 38, bgcolor: "primary.main", fontSize: 15, fontWeight: 700 }}>{initials(user?.username)}</Avatar>
            </IconButton>
            <Menu anchorEl={menuEl} open={!!menuEl} onClose={() => setMenuEl(null)} anchorOrigin={{ vertical: "bottom", horizontal: "right" }} transformOrigin={{ vertical: "top", horizontal: "right" }} slotProps={{ paper: { sx: { mt: 1, minWidth: 240, borderRadius: 3, border: `1px solid ${theme.palette.divider}` } } }}>
              <Box sx={{ px: 2, py: 1.5 }}>
                <Typography fontWeight={700}>{user?.username || "Admin"}</Typography>
                <Typography variant="body2" color="text.secondary" noWrap>{user?.email}</Typography>
                <Chip size="small" sx={{ mt: 1 }} color={isSuperAdmin ? "primary" : "default"} label={roleLabel(role)} />
              </Box>
              <Divider />
              <MenuItem onClick={signOut} sx={{ color: "primary.main", gap: 1.5, py: 1.25 }}>
                <MdLogout /> Sign out
              </MenuItem>
            </Menu>
          </Toolbar>
        </AppBar>

        <Box component="main" sx={{ flex: 1, p: { xs: 1.5, sm: 2.5, lg: 3 }, minWidth: 0 }}>
          {isGate && !GATE_PAGES.includes(activeKey) ? <Navigate to="/admin/scan-ticket" replace /> : <Outlet />}
        </Box>
      </Box>
    </Box>
  );
};

export default MainLayout;
