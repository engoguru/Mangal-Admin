import { useCallback, useEffect, useState } from "react";
import PropTypes from "prop-types";
import { Alert, Avatar, Box, Button, Card, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, InputAdornment, LinearProgress, MenuItem, Stack, Switch, TextField, Tooltip, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import { DataGrid } from "@mui/x-data-grid";
import { MdAdd, MdDeleteOutline, MdEdit, MdHistory, MdSearch, MdVisibility, MdVisibilityOff } from "react-icons/md";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import api, { errorMessage } from "../../utils/api";
import { getAuth, roleLabel } from "../../utils/auth";
import { PageHeader } from "../../components/ui/DashboardKit";
import { dateTime, timeAgo } from "../../components/ui/format";

const EMPTY = { username: "", email: "", phone: "", role: "admin", password: "" };
const ROLE_HELP = {
  superadmin: "Full access incl. amounts, data downloads, admins & activity log",
  admin: "Bookings, prasad, scanning & reports · no amounts, downloads or admin tools",
  gate: "View bookings and check in today's tickets only",
};
const initials = (name = "") => name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "A";

const validate = (f, isNew) => {
  const e = {};
  if (!f.username.trim() || f.username.trim().length < 2) e.username = "Enter the full name";
  if (isNew && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = "Enter a valid email";
  if (!/^[6-9]\d{9}$/.test(String(f.phone))) e.phone = "Enter a 10-digit mobile number";
  if (isNew || f.password) {
    if (f.password.length < 8) e.password = "At least 8 characters";
    else if (!/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) e.password = "Use letters and numbers";
  }
  return e;
};

const AdminDialog = ({ open, editing, onClose, onSaved }) => {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const isNew = !editing;

  useEffect(() => {
    if (open) {
      setForm(editing ? { username: editing.username, email: editing.email, phone: String(editing.phone || ""), role: editing.role, password: "" } : EMPTY);
      setErrors({});
    }
  }, [open, editing]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: k === "phone" ? e.target.value.replace(/\D/g, "").slice(0, 10) : e.target.value }));

  const save = async () => {
    const e = validate(form, isNew);
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      if (isNew) {
        await api.post("user/register", { ...form, email: form.email.trim().toLowerCase(), phone: Number(form.phone) });
        toast.success(`${roleLabel(form.role)} created`);
      } else {
        const body = { username: form.username.trim(), phone: Number(form.phone), role: form.role };
        if (form.password) body.password = form.password;
        await api.patch(`user/${editing._id}`, body);
        toast.success("Admin updated");
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(errorMessage(err, "Could not save"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: 4 } }}>
      <DialogTitle sx={{ fontWeight: 700 }}>{isNew ? "Add user" : `Edit ${editing?.username}`}</DialogTitle>
      <DialogContent>
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, pt: 1 }}>
          <TextField label="Full name" value={form.username} onChange={set("username")} error={!!errors.username} helperText={errors.username} autoFocus />
          <TextField label="Email" type="email" value={form.email} onChange={set("email")} error={!!errors.email} helperText={errors.email || (!isNew && "Email cannot be changed")} disabled={!isNew} />
          <TextField label="Mobile number" value={form.phone} onChange={set("phone")} error={!!errors.phone} helperText={errors.phone} inputProps={{ inputMode: "numeric" }} InputProps={{ startAdornment: <InputAdornment position="start">+91</InputAdornment> }} />
          <TextField select label="Role" value={form.role} onChange={set("role")} helperText={ROLE_HELP[form.role]}>
            <MenuItem value="gate">Gate Staff</MenuItem>
            <MenuItem value="admin">Admin</MenuItem>
            <MenuItem value="superadmin">Super Admin</MenuItem>
          </TextField>
          <TextField
            label={isNew ? "Password" : "New password (optional)"}
            type={showPw ? "text" : "password"}
            value={form.password}
            onChange={set("password")}
            error={!!errors.password}
            helperText={errors.password || (isNew ? "Min 8 characters with letters and numbers" : "Leave blank to keep the current password")}
            autoComplete="new-password"
            sx={{ gridColumn: { sm: "1 / -1" } }}
            InputProps={{ endAdornment: (
              <InputAdornment position="end">
                <IconButton onClick={() => setShowPw((s) => !s)} edge="end" aria-label="Show password">{showPw ? <MdVisibilityOff /> : <MdVisibility />}</IconButton>
              </InputAdornment>
            ) }}
          />
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={saving}>Cancel</Button>
        <Button variant="contained" onClick={save} disabled={saving}>{saving ? "Saving…" : isNew ? "Create user" : "Save changes"}</Button>
      </DialogActions>
    </Dialog>
  );
};
AdminDialog.propTypes = { open: PropTypes.bool, editing: PropTypes.object, onClose: PropTypes.func, onSaved: PropTypes.func };

const Admins = ({ openAdd = false }) => {
  const navigate = useNavigate();
  const me = getAuth().user;
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [paging, setPaging] = useState({ page: 0, pageSize: 10 });
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState({ open: openAdd, editing: null });
  const [confirm, setConfirm] = useState(null);

  useEffect(() => { const t = setTimeout(() => setQuery(search.trim()), 400); return () => clearTimeout(t); }, [search]);
  useEffect(() => { setPaging((p) => (p.page === 0 ? p : { ...p, page: 0 })); }, [query, role, status]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await api.get("user", { params: { page: paging.page + 1, limit: paging.pageSize, search: query, role, status } });
      setRows(r.data.data);
      setTotal(r.data.totalUsers);
    } catch (err) {
      setError(errorMessage(err, "Could not load admins"));
    } finally {
      setLoading(false);
    }
  }, [paging, query, role, status]);

  useEffect(() => { load(); }, [load]);

  const toggleActive = async (row) => {
    try {
      await api.patch(`user/${row._id}`, { isActive: !row.isActive });
      toast.success(row.isActive ? `${row.username} disabled` : `${row.username} enabled`);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const remove = async () => {
    try {
      await api.delete(`user/${confirm._id}`);
      toast.success("Admin deleted");
      setConfirm(null);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const columns = [
    { field: "username", headerName: "Admin", flex: 1.3, minWidth: 230, renderCell: ({ row }) => (
      <Stack direction="row" spacing={1.25} alignItems="center" sx={{ py: 1, minWidth: 0 }}>
        <Avatar sx={{ width: 36, height: 36, fontSize: 14, bgcolor: row.role === "superadmin" ? "primary.main" : "#f1e4e4", color: row.role === "superadmin" ? "#fff" : "primary.main" }}>{initials(row.username)}</Avatar>
        <Box sx={{ minWidth: 0, lineHeight: 1.3 }}>
          <Typography variant="body2" fontWeight={700} noWrap>
            {row.username} {String(row._id) === String(me?._id) && <Chip size="small" label="You" sx={{ height: 18, ml: 0.5, fontSize: 11 }} />}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap display="block">{row.email}</Typography>
        </Box>
      </Stack>
    ) },
    { field: "phone", headerName: "Mobile", width: 130 },
    { field: "role", headerName: "Role", width: 130, renderCell: ({ value }) => <Chip size="small" label={roleLabel(value)} color={value === "superadmin" ? "primary" : value === "gate" ? "info" : "default"} variant={value === "superadmin" ? "filled" : "outlined"} /> },
    { field: "isActive", headerName: "Active", width: 100, sortable: false, renderCell: ({ row }) => {
      const self = String(row._id) === String(me?._id);
      return (
        <Tooltip title={self ? "You cannot disable yourself" : row.isActive ? "Disable login" : "Enable login"}>
          <span><Switch size="small" checked={row.isActive} disabled={self} onChange={() => toggleActive(row)} /></span>
        </Tooltip>
      );
    } },
    { field: "lastLoginAt", headerName: "Last login", width: 150, renderCell: ({ value }) => value
      ? <Tooltip title={dateTime(value)}><Typography variant="body2">{timeAgo(value)}</Typography></Tooltip>
      : <Typography variant="body2" color="text.secondary">Never</Typography> },
    { field: "actions", headerName: "", width: 150, sortable: false, align: "right", renderCell: ({ row }) => {
      const self = String(row._id) === String(me?._id);
      return (
        <Stack direction="row" spacing={0.25}>
          <Tooltip title="View activity"><IconButton size="small" onClick={() => navigate(`/admin/activity-log?user=${row._id}`)}><MdHistory /></IconButton></Tooltip>
          <Tooltip title="Edit"><IconButton size="small" onClick={() => setDialog({ open: true, editing: row })}><MdEdit /></IconButton></Tooltip>
          <Tooltip title={self ? "You cannot delete yourself" : "Delete"}>
            <span><IconButton size="small" color="error" disabled={self} onClick={() => setConfirm(row)}><MdDeleteOutline /></IconButton></span>
          </Tooltip>
        </Stack>
      );
    } },
  ];

  return (
    <Box>
      <PageHeader
        title="Admins & Roles"
        subtitle="Only super admins create users, see amounts and download data. Admins handle bookings and reports. Gate staff view bookings and check in tickets."
        actions={<Button variant="contained" startIcon={<MdAdd />} onClick={() => setDialog({ open: true, editing: null })}>Add user</Button>}
      />

      <Card sx={{ mb: 2, p: 2 }}>
        <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "2fr 1fr 1fr" } }}>
          <TextField placeholder="Search by name or email" value={search} onChange={(e) => setSearch(e.target.value)} InputProps={{ startAdornment: <InputAdornment position="start"><MdSearch /></InputAdornment> }} />
          <TextField select label="Role" value={role} onChange={(e) => setRole(e.target.value)}>
            <MenuItem value="">All roles</MenuItem>
            <MenuItem value="superadmin">Super Admin</MenuItem>
            <MenuItem value="admin">Admin</MenuItem>
            <MenuItem value="gate">Gate Staff</MenuItem>
          </TextField>
          <TextField select label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <MenuItem value="">All</MenuItem>
            <MenuItem value="active">Active</MenuItem>
            <MenuItem value="disabled">Disabled</MenuItem>
          </TextField>
        </Box>
      </Card>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Card>
        {loading && <LinearProgress />}
        <DataGrid
          rows={rows}
          columns={columns}
          getRowId={(r) => r._id}
          rowCount={total}
          paginationMode="server"
          paginationModel={paging}
          onPaginationModelChange={setPaging}
          pageSizeOptions={[10, 25, 50]}
          loading={loading}
          getRowHeight={() => "auto"}
          disableColumnMenu
          disableRowSelectionOnClick
          autoHeight
          getRowClassName={({ row }) => (row.isActive ? "" : "row-disabled")}
          sx={{ border: 0, "& .MuiDataGrid-columnHeaders": { bgcolor: alpha("#991b1b", 0.04) }, "& .MuiDataGrid-cell": { display: "flex", alignItems: "center" }, "& .row-disabled": { opacity: 0.55 } }}
          localeText={{ noRowsLabel: "No admins found" }}
        />
      </Card>

      <AdminDialog open={dialog.open} editing={dialog.editing} onClose={() => setDialog({ open: false, editing: null })} onSaved={load} />

      <Dialog open={!!confirm} onClose={() => setConfirm(null)} PaperProps={{ sx: { borderRadius: 4 } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>Delete {confirm?.username}?</DialogTitle>
        <DialogContent>
          <Typography>This removes their login permanently. Their past activity stays in the log until it expires. To block access but keep the account, disable it instead.</Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setConfirm(null)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={remove}>Delete</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
Admins.propTypes = { openAdd: PropTypes.bool };

export default Admins;
