import { useCallback, useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { Alert, Autocomplete, Avatar, Box, Button, Card, CardContent, Chip, Divider, Drawer, IconButton, LinearProgress, MenuItem, Stack, TextField, Tooltip, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import { DataGrid } from "@mui/x-data-grid";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { MdClose, MdDownload, MdErrorOutline, MdHistory, MdLogin, MdPeopleOutline, MdRefresh, MdRestartAlt } from "react-icons/md";
import { toast } from "react-hot-toast";
import { useSearchParams } from "react-router-dom";
import api, { downloadFile, errorMessage } from "../../utils/api";
import { roleLabel } from "../../utils/auth";
import { ChartCard, ChartTooltip, PageHeader, StatCard } from "../../components/ui/DashboardKit";
import { dateTime, dayLabel, num, timeAgo } from "../../components/ui/format";

const MODULES = ["auth", "user", "abhishek", "booking", "donate", "contact", "link", "qr", "analytics", "activity"];
const ACTIONS = ["login", "login_failed", "logout", "create", "update", "delete", "export", "check_in", "view"];
const ACTION_COLOR = { login: "success", logout: "default", login_failed: "error", create: "primary", update: "info", delete: "error", export: "secondary", check_in: "success", view: "default" };
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const useDebounced = (value, ms = 400) => {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
};

const initials = (name = "") => name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";

// 7 × 24 grid: when are admins active?
const Heatmap = ({ cells }) => {
  const max = Math.max(1, ...cells.map((c) => c.count));
  const at = (dow, hour) => cells.find((c) => c.dow === dow && c.hour === hour)?.count || 0;
  return (
    <Box sx={{ overflowX: "auto" }}>
      <Box sx={{ minWidth: 560 }}>
        {DAYS.map((d, i) => (
          <Stack key={d} direction="row" alignItems="center" spacing={0.5} sx={{ mb: 0.5 }}>
            <Typography variant="caption" sx={{ width: 30, color: "text.secondary", fontWeight: 600 }}>{d}</Typography>
            {Array.from({ length: 24 }, (_, h) => {
              const c = at(i + 1, h);
              return (
                <Tooltip key={h} title={`${d} ${h % 12 || 12}${h < 12 ? " AM" : " PM"} · ${c} event${c === 1 ? "" : "s"}`}>
                  <Box sx={{ flex: 1, height: 18, borderRadius: 0.75, bgcolor: c ? alpha("#991b1b", 0.12 + 0.88 * (c / max)) : alpha("#991b1b", 0.04) }} />
                </Tooltip>
              );
            })}
          </Stack>
        ))}
        <Stack direction="row" spacing={0.5} sx={{ pl: 4.25 }}>
          {Array.from({ length: 24 }, (_, h) => (
            <Typography key={h} variant="caption" sx={{ flex: 1, textAlign: "center", fontSize: 10, color: "text.secondary" }}>{h % 3 === 0 ? (h % 12 || 12) + (h < 12 ? "a" : "p") : ""}</Typography>
          ))}
        </Stack>
      </Box>
    </Box>
  );
};
Heatmap.propTypes = { cells: PropTypes.array };

const ActivityLog = () => {
  const [searchParams] = useSearchParams();
  const linkedUser = searchParams.get("user"); // from Admins → "View activity"
  const [users, setUsers] = useState([]);
  const [filters, setFilters] = useState(() => ({ user: linkedUser ? { _id: linkedUser, username: "Selected user", email: "" } : null, module: "", action: "", success: "", from: "", to: "" }));
  const [search, setSearch] = useState("");
  const q = useDebounced(search);
  const [paging, setPaging] = useState({ page: 0, pageSize: 25 });
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [retention, setRetention] = useState(30);

  useEffect(() => {
    api.get("user/options").then((r) => {
      setUsers(r.data.data);
      // swap the placeholder from the URL for the full user record
      setFilters((f) => (f.user && !f.user.email ? { ...f, user: r.data.data.find((u) => u._id === f.user._id) || f.user } : f));
    }).catch(() => {});
  }, []);

  const params = useMemo(() => {
    const p = {};
    if (filters.user) p.user = filters.user._id;
    if (filters.module) p.module = filters.module;
    if (filters.action) p.action = filters.action;
    if (filters.success) p.success = filters.success;
    if (filters.from) p.from = new Date(`${filters.from}T00:00:00`).toISOString();
    if (filters.to) p.to = new Date(`${filters.to}T23:59:59.999`).toISOString();
    if (q) p.search = q;
    return p;
  }, [filters, q]);

  // Any filter change goes back to page 1
  useEffect(() => { setPaging((p) => (p.page === 0 ? p : { ...p, page: 0 })); }, [params]);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await api.get("activity", { params: { ...params, page: paging.page + 1, limit: paging.pageSize } });
      setRows(r.data.data);
      setTotal(r.data.pagination.total);
      setRetention(r.data.retentionDays);
    } catch (err) {
      setError(errorMessage(err, "Could not load activity"));
    } finally {
      setLoading(false);
    }
  }, [params, paging]);

  const loadSummary = useCallback(async () => {
    try {
      const r = await api.get("activity/summary", { params });
      setSummary(r.data);
    } catch { /* list shows the error */ }
  }, [params]);

  useEffect(() => { loadList(); }, [loadList]);
  useEffect(() => { loadSummary(); }, [loadSummary]);

  const reset = () => { setFilters({ user: null, module: "", action: "", success: "", from: "", to: "" }); setSearch(""); };
  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));

  const exportCsv = async () => {
    try {
      await downloadFile("activity/export", params, `activity-log-${new Date().toISOString().slice(0, 10)}.csv`);
      toast.success("Export downloaded");
    } catch (err) {
      toast.error(errorMessage(err, "Export failed"));
    }
  };

  const columns = [
    { field: "createdAt", headerName: "Time", width: 190, renderCell: ({ value }) => (
      <Box sx={{ lineHeight: 1.3, py: 1 }}>
        <Typography variant="body2" fontWeight={600}>{dateTime(value)}</Typography>
        <Typography variant="caption" color="text.secondary">{timeAgo(value)}</Typography>
      </Box>
    ) },
    { field: "userName", headerName: "User", flex: 1, minWidth: 200, renderCell: ({ row }) => (
      <Stack direction="row" alignItems="center" spacing={1.25} sx={{ py: 1, minWidth: 0 }}>
        <Avatar sx={{ width: 32, height: 32, fontSize: 13, bgcolor: row.userRole === "superadmin" ? "primary.main" : "#f1e4e4", color: row.userRole === "superadmin" ? "#fff" : "primary.main" }}>{initials(row.userName || row.userEmail)}</Avatar>
        <Box sx={{ minWidth: 0, lineHeight: 1.3 }}>
          <Typography variant="body2" fontWeight={600} noWrap>{row.userName || "Unknown"}</Typography>
          <Typography variant="caption" color="text.secondary" noWrap display="block">{row.userEmail}</Typography>
        </Box>
      </Stack>
    ) },
    { field: "action", headerName: "Action", width: 130, renderCell: ({ value }) => <Chip size="small" label={value.replace("_", " ")} color={ACTION_COLOR[value] || "default"} variant={value === "view" ? "outlined" : "filled"} sx={{ textTransform: "capitalize" }} /> },
    { field: "module", headerName: "Module", width: 110, renderCell: ({ value }) => <Typography variant="body2" sx={{ textTransform: "capitalize" }}>{value}</Typography> },
    { field: "path", headerName: "Request", flex: 1, minWidth: 220, renderCell: ({ row }) => (
      <Typography variant="body2" noWrap sx={{ fontFamily: "ui-monospace, monospace", fontSize: 12.5 }}>
        <Box component="span" sx={{ color: "primary.main", fontWeight: 700, mr: 0.75 }}>{row.method}</Box>{row.path}
      </Typography>
    ) },
    { field: "statusCode", headerName: "Result", width: 100, renderCell: ({ row }) => <Chip size="small" variant="outlined" color={row.success ? "success" : "error"} label={row.statusCode || "—"} /> },
    { field: "ip", headerName: "IP", width: 130 },
  ];

  const t = summary?.totals;

  return (
    <Box>
      <PageHeader
        title="Activity Log"
        subtitle={`Every login and change made by admins · kept for ${retention} days, then deleted automatically`}
        actions={
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" startIcon={<MdRefresh />} onClick={() => { loadList(); loadSummary(); }}>Refresh</Button>
            <Button variant="contained" startIcon={<MdDownload />} onClick={exportCsv}>Export CSV</Button>
          </Stack>
        }
      />

      {/* Filters */}
      <Card sx={{ mb: 2 }}>
        <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
          <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "2fr repeat(3, 1fr)", xl: "2fr repeat(3, 1fr) 1fr 1fr 2fr auto" } }}>
            <Autocomplete
              options={users}
              value={filters.user}
              onChange={(_, v) => setFilters((f) => ({ ...f, user: v }))}
              getOptionLabel={(u) => `${u.username} · ${u.email}`}
              isOptionEqualToValue={(a, b) => a._id === b._id}
              renderOption={(props, u) => (
                <Box component="li" {...props} key={u._id} sx={{ gap: 1.25 }}>
                  <Avatar sx={{ width: 26, height: 26, fontSize: 12, bgcolor: "primary.main" }}>{initials(u.username)}</Avatar>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography variant="body2" fontWeight={600} noWrap>{u.username}</Typography>
                    <Typography variant="caption" color="text.secondary" noWrap>{u.email}</Typography>
                  </Box>
                  <Chip size="small" label={roleLabel(u.role)} color={u.role === "superadmin" ? "primary" : "default"} />
                </Box>
              )}
              renderInput={(p) => <TextField {...p} label="Select user" placeholder="All users" />}
            />
            <TextField select label="Module" value={filters.module} onChange={set("module")}>
              <MenuItem value="">All modules</MenuItem>
              {MODULES.map((m) => <MenuItem key={m} value={m} sx={{ textTransform: "capitalize" }}>{m}</MenuItem>)}
            </TextField>
            <TextField select label="Action" value={filters.action} onChange={set("action")}>
              <MenuItem value="">All actions</MenuItem>
              {ACTIONS.map((a) => <MenuItem key={a} value={a} sx={{ textTransform: "capitalize" }}>{a.replace("_", " ")}</MenuItem>)}
            </TextField>
            <TextField select label="Result" value={filters.success} onChange={set("success")}>
              <MenuItem value="">All results</MenuItem>
              <MenuItem value="true">Successful</MenuItem>
              <MenuItem value="false">Failed / denied</MenuItem>
            </TextField>
            <TextField type="date" label="From" value={filters.from} onChange={set("from")} InputLabelProps={{ shrink: true }} />
            <TextField type="date" label="To" value={filters.to} onChange={set("to")} InputLabelProps={{ shrink: true }} />
            <TextField label="Search path, name, email or record ID" value={search} onChange={(e) => setSearch(e.target.value)} />
            <Button variant="text" startIcon={<MdRestartAlt />} onClick={reset}>Reset</Button>
          </Box>
        </CardContent>
      </Card>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {/* Summary */}
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "repeat(2, 1fr)", lg: "repeat(4, 1fr)" }, mb: 2 }}>
        <StatCard label="Events" icon={<MdHistory />} value={num(t?.total)} sub={filters.from || filters.to ? "in selected range" : "last 7 days"} loading={!summary} />
        <StatCard label="Active users" icon={<MdPeopleOutline />} color="#0369a1" value={num(t?.activeUsers)} loading={!summary} />
        <StatCard label="Failed / denied" icon={<MdErrorOutline />} color="#d97706" value={num(t?.failed)} sub={t?.total ? `${((t.failed / t.total) * 100).toFixed(1)}% of events` : undefined} loading={!summary} />
        <StatCard label="Failed logins" icon={<MdLogin />} color="#dc2626" value={num(t?.failedLogins)} sub={`${num(t?.logins)} successful`} loading={!summary} />
      </Box>

      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", lg: "1.2fr 1fr" }, mb: 2 }}>
        <ChartCard title="Activity per day" height={220} loading={!summary} empty={!summary?.daily?.length}>
          <ResponsiveContainer>
            <AreaChart data={summary?.daily || []} margin={{ left: -20, right: 4 }}>
              <defs>
                <linearGradient id="act" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#991b1b" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#991b1b" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
              <XAxis dataKey="_id" tickFormatter={dayLabel} tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
              <RTooltip content={<ChartTooltip labelFormatter={dayLabel} />} />
              <Area type="monotone" dataKey="count" name="Events" stroke="#991b1b" strokeWidth={2} fill="url(#act)" />
              <Area type="monotone" dataKey="failed" name="Failed" stroke="#f97316" strokeWidth={2} fill="transparent" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="When admins are active" subtitle="Weekday × hour (IST)" height={220} loading={!summary}>
          <Heatmap cells={summary?.heatmap || []} />
        </ChartCard>
      </Box>

      {/* Per-user leaderboard */}
      {!!summary?.byUser?.length && (
        <Card sx={{ mb: 2 }}>
          <CardContent sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>Activity by user <Typography component="span" variant="caption" color="text.secondary">· click to filter</Typography></Typography>
            <Stack direction="row" spacing={1.25} sx={{ overflowX: "auto", pb: 1 }}>
              {summary.byUser.map((u) => {
                const active = filters.user?._id === u._id;
                return (
                  <Box
                    key={u._id || u.userEmail}
                    onClick={() => u._id && setFilters((f) => ({ ...f, user: active ? null : users.find((x) => x._id === u._id) || { _id: u._id, username: u.userName, email: u.userEmail } }))}
                    sx={{ cursor: u._id ? "pointer" : "default", minWidth: 200, p: 1.5, borderRadius: 3, border: "1px solid", borderColor: active ? "primary.main" : "divider", bgcolor: active ? alpha("#991b1b", 0.06) : "background.paper", transition: ".2s", "&:hover": { borderColor: "primary.main" } }}
                  >
                    <Stack direction="row" spacing={1.25} alignItems="center">
                      <Avatar sx={{ width: 34, height: 34, fontSize: 13, bgcolor: "primary.main" }}>{initials(u.userName || u.userEmail)}</Avatar>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" fontWeight={700} noWrap>{u.userName || u.userEmail || "Unknown"}</Typography>
                        <Typography variant="caption" color="text.secondary">{u.userRole ? roleLabel(u.userRole) : "—"} · {timeAgo(u.lastActive)}</Typography>
                      </Box>
                    </Stack>
                    <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                      <Chip size="small" label={`${num(u.count)} events`} />
                      {!!u.failed && <Chip size="small" color="error" variant="outlined" label={`${u.failed} failed`} />}
                    </Stack>
                  </Box>
                );
              })}
            </Stack>
          </CardContent>
        </Card>
      )}

      {/* Log table */}
      <Card>
        {loading && <LinearProgress />}
        <Box sx={{ width: "100%" }}>
          <DataGrid
            rows={rows}
            columns={columns}
            getRowId={(r) => r._id}
            rowCount={total}
            paginationMode="server"
            paginationModel={paging}
            onPaginationModelChange={setPaging}
            pageSizeOptions={[25, 50, 100]}
            loading={loading}
            getRowHeight={() => "auto"}
            disableColumnMenu
            disableRowSelectionOnClick
            onRowClick={({ row }) => setSelected(row)}
            autoHeight
            sx={{ border: 0, "& .MuiDataGrid-row": { cursor: "pointer" }, "& .MuiDataGrid-columnHeaders": { bgcolor: alpha("#991b1b", 0.04) }, "& .MuiDataGrid-cell": { display: "flex", alignItems: "center" } }}
            localeText={{ noRowsLabel: "No activity matches these filters" }}
          />
        </Box>
      </Card>

      {/* Detail drawer */}
      <Drawer anchor="right" open={!!selected} onClose={() => setSelected(null)} PaperProps={{ sx: { width: { xs: "100%", sm: 440 } } }}>
        {selected && (
          <Box sx={{ p: 2.5 }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Typography variant="h6">Activity details</Typography>
              <IconButton onClick={() => setSelected(null)} aria-label="Close"><MdClose /></IconButton>
            </Stack>
            <Divider sx={{ my: 1.5 }} />
            {[
              ["Time", dateTime(selected.createdAt)],
              ["User", `${selected.userName || "—"} (${selected.userEmail || "—"})`],
              ["Role", selected.userRole ? roleLabel(selected.userRole) : "—"],
              ["Action", selected.action],
              ["Module", selected.module],
              ["Request", `${selected.method || ""} ${selected.path || ""}`],
              ["Record ID", selected.entityId || "—"],
              ["Result", `${selected.statusCode || "—"} · ${selected.success ? "Successful" : "Failed / denied"}`],
              ["Duration", selected.durationMs !== undefined ? `${selected.durationMs} ms` : "—"],
              ["IP address", selected.ip || "—"],
              ["Device", selected.userAgent || "—"],
            ].map(([k, v]) => (
              <Stack key={k} direction="row" spacing={2} sx={{ py: 1, borderBottom: "1px dashed", borderColor: "divider" }}>
                <Typography variant="body2" color="text.secondary" sx={{ width: 100, flexShrink: 0 }}>{k}</Typography>
                <Typography variant="body2" fontWeight={600} sx={{ wordBreak: "break-word", textTransform: k === "Action" || k === "Module" ? "capitalize" : "none" }}>{v}</Typography>
              </Stack>
            ))}
            {selected.meta && (
              <>
                <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>Details</Typography>
                <Box component="pre" sx={{ m: 0, p: 1.5, borderRadius: 2, bgcolor: "#1c0a0a", color: "#fde7e7", fontSize: 12, overflowX: "auto" }}>
                  {JSON.stringify(selected.meta, null, 2)}
                </Box>
              </>
            )}
          </Box>
        )}
      </Drawer>
    </Box>
  );
};

export default ActivityLog;
