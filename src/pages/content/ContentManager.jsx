import { useCallback, useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import {
  Alert, Avatar, Box, Button, Card, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton,
  InputAdornment, LinearProgress, MenuItem, Stack, Switch, TextField, Tooltip, Typography, Autocomplete,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import { DataGrid } from "@mui/x-data-grid";
import { MdAdd, MdDeleteOutline, MdEdit, MdOpenInNew, MdSearch } from "react-icons/md";
import { toast } from "react-hot-toast";
import api, { errorMessage } from "../../utils/api";
import { mediaUrl } from "../../utils/media";
import { PageHeader } from "../../components/ui/DashboardKit";
import ImageUpload from "../../components/ui/ImageUpload";
import { CONTENT_TYPES } from "./contentTypes";

const SITE = "https://mangalagrahmandir.in";

const toForm = (fields, item) =>
  Object.fromEntries(fields.map((f) => {
    const v = item?.[f.name];
    if (f.type === "lines") return [f.name, (v || []).join("\n")];
    if (f.type === "date") return [f.name, v ? new Date(v).toISOString().slice(0, 10) : ""];
    if (f.type === "switch") return [f.name, v ?? f.default ?? true];
    return [f.name, v ?? f.default ?? ""];
  }));

const toBody = (fields, form) =>
  Object.fromEntries(fields.filter((f) => !(f.type === "date" && f.optionalEmpty && !form[f.name])).map((f) => {
    const v = form[f.name];
    if (f.type === "lines") return [f.name, String(v || "").split("\n").map((s) => s.trim()).filter(Boolean)];
    if (f.type === "number") return [f.name, Number(v) || 0];
    if (f.type === "date") return [f.name, v ? new Date(`${v}T00:00:00`).toISOString() : null];
    return [f.name, v];
  }));

const Field = ({ f, value, onChange, options }) => {
  const common = { label: f.label + (f.required ? " *" : ""), value: value ?? "", fullWidth: true, helperText: f.help };
  const span = f.full || ["textarea", "image", "lines"].includes(f.type) ? { gridColumn: "1 / -1" } : {};
  switch (f.type) {
    case "image":
      return <Box sx={span}><ImageUpload value={value || null} onChange={onChange} label={f.label} /></Box>;
    case "textarea":
    case "lines":
      return <TextField {...common} multiline minRows={f.rows || 3} onChange={(e) => onChange(e.target.value)} sx={span} InputProps={{ sx: f.mono ? { fontFamily: "ui-monospace, monospace", fontSize: 13.5 } : undefined }} />;
    case "select":
      return (
        <TextField {...common} select onChange={(e) => onChange(e.target.value)} sx={span}>
          {f.options.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
        </TextField>
      );
    case "date":
      return <TextField {...common} type="date" InputLabelProps={{ shrink: true }} onChange={(e) => onChange(e.target.value)} sx={span} />;
    case "number":
      return <TextField {...common} type="number" onChange={(e) => onChange(e.target.value)} sx={span} />;
    case "switch":
      return <FormControlLabel sx={{ ...span, alignSelf: "center" }} control={<Switch checked={!!value} onChange={(e) => onChange(e.target.checked)} />} label={f.label} />;
    case "icon":
      return (
        <TextField
          {...common}
          onChange={(e) => onChange(e.target.value)}
          sx={span}
          helperText={f.help || "Font Awesome icon, e.g. fa-bowl-food"}
          InputProps={{ startAdornment: <InputAdornment position="start"><Box component="i" className={`fa-solid ${value || ""}`} sx={{ color: "primary.main", width: 20, textAlign: "center" }} /></InputAdornment> }}
        />
      );
    case "suggest":
      return (
        <Autocomplete freeSolo options={options || []} value={value || ""} onInputChange={(_, v) => onChange(v)} sx={span}
          renderInput={(p) => <TextField {...p} label={common.label} helperText={f.help} />} />
      );
    default:
      return <TextField {...common} onChange={(e) => onChange(e.target.value)} sx={span} />;
  }
};
Field.propTypes = { f: PropTypes.object.isRequired, value: PropTypes.any, onChange: PropTypes.func.isRequired, options: PropTypes.array };

const ContentManager = ({ type }) => {
  const cfg = CONTENT_TYPES[type];
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [paging, setPaging] = useState({ page: 0, pageSize: 25 });
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null); // null = closed, {} = new
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null);

  useEffect(() => { const t = setTimeout(() => setQuery(search.trim()), 350); return () => clearTimeout(t); }, [search]);
  useEffect(() => { setPaging((p) => (p.page === 0 ? p : { ...p, page: 0 })); }, [query, status]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await api.get(`content/${cfg.api}/admin`, { params: { page: paging.page + 1, limit: paging.pageSize, search: query, status } });
      setRows(r.data.data);
      setTotal(r.data.pagination.total);
    } catch (err) {
      setError(errorMessage(err, "Could not load"));
    } finally {
      setLoading(false);
    }
  }, [cfg.api, paging, query, status]);
  useEffect(() => { load(); }, [load]);

  // Suggestions (e.g. existing blog categories) from loaded rows
  const suggestions = useMemo(() => {
    const out = {};
    cfg.fields.filter((f) => f.type === "suggest").forEach((f) => {
      out[f.name] = [...new Set([...(f.options || []), ...rows.map((r) => r[f.name]).filter(Boolean)])];
    });
    return out;
  }, [cfg.fields, rows]);

  const open = (item) => { setEditing(item || {}); setForm(toForm(cfg.fields, item)); };
  const set = (name) => (v) => setForm((f) => ({ ...f, [name]: v }));

  const save = async () => {
    const missing = cfg.fields.filter((f) => f.required && !String(form[f.name] ?? "").trim());
    if (missing.length) return toast.error(`Please fill in: ${missing.map((f) => f.label).join(", ")}`);
    setSaving(true);
    try {
      const body = toBody(cfg.fields, form);
      if (editing?._id) await api.put(`content/${cfg.api}/${editing._id}`, body);
      else await api.post(`content/${cfg.api}`, body);
      toast.success(editing?._id ? "Saved — live on the website" : "Added — live on the website");
      setEditing(null);
      load();
    } catch (err) {
      toast.error(errorMessage(err, "Could not save"));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (row) => {
    try {
      await api.put(`content/${cfg.api}/${row._id}`, { isActive: !row.isActive });
      toast.success(row.isActive ? "Hidden from website" : "Shown on website");
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const remove = async () => {
    try {
      await api.delete(`content/${cfg.api}/${confirm._id}`);
      toast.success("Deleted");
      setConfirm(null);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const columns = [
    {
      field: "title", headerName: cfg.titleLabel || "Title", flex: 1.4, minWidth: 260, renderCell: ({ row }) => (
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ py: 1, minWidth: 0 }}>
          {row.image ? <Avatar variant="rounded" src={mediaUrl(row.image, true)} sx={{ width: 52, height: 40 }} />
            : row.icon ? <Avatar variant="rounded" sx={{ width: 40, height: 40, bgcolor: "primary.main" }}><i className={`fa-solid ${row.icon}`} style={{ fontSize: 17 }} /></Avatar> : null}
          <Box sx={{ minWidth: 0, lineHeight: 1.3 }}>
            <Typography variant="body2" fontWeight={700} noWrap>{row.title}</Typography>
            <Typography variant="caption" color="text.secondary" noWrap display="block">{cfg.subtitle?.(row)}</Typography>
          </Box>
        </Stack>
      ),
    },
    ...(cfg.extraColumns || []),
    { field: "order", headerName: "Order", width: 80, align: "center", headerAlign: "center" },
    {
      field: "isActive", headerName: "On website", width: 110, sortable: false, renderCell: ({ row }) => (
        <Tooltip title={row.isActive ? "Visible — click to hide" : "Hidden — click to show"}>
          <Switch size="small" checked={row.isActive !== false} onChange={() => toggle(row)} />
        </Tooltip>
      ),
    },
    {
      field: "actions", headerName: "", width: 140, sortable: false, align: "right", renderCell: ({ row }) => (
        <Stack direction="row" spacing={0.25}>
          {cfg.publicPath && (
            <Tooltip title="View on website"><IconButton size="small" component="a" href={`${SITE}${cfg.publicPath(row)}`} target="_blank" rel="noreferrer"><MdOpenInNew /></IconButton></Tooltip>
          )}
          <Tooltip title="Edit"><IconButton size="small" onClick={() => open(row)}><MdEdit /></IconButton></Tooltip>
          <Tooltip title="Delete"><IconButton size="small" color="error" onClick={() => setConfirm(row)}><MdDeleteOutline /></IconButton></Tooltip>
        </Stack>
      ),
    },
  ];

  return (
    <Box>
      <PageHeader
        title={cfg.title}
        subtitle={cfg.description}
        actions={<Button variant="contained" startIcon={<MdAdd />} onClick={() => open(null)}>{cfg.addLabel}</Button>}
      />

      <Card sx={{ mb: 2, p: 2 }}>
        <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "2fr 1fr" } }}>
          <TextField placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} InputProps={{ startAdornment: <InputAdornment position="start"><MdSearch /></InputAdornment> }} />
          <TextField select label="Show" value={status} onChange={(e) => setStatus(e.target.value)}>
            <MenuItem value="">All</MenuItem>
            <MenuItem value="active">On website</MenuItem>
            <MenuItem value="hidden">Hidden</MenuItem>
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
          pageSizeOptions={[25, 50, 100]}
          loading={loading}
          getRowHeight={() => "auto"}
          disableColumnMenu
          disableRowSelectionOnClick
          onRowDoubleClick={({ row }) => open(row)}
          autoHeight
          getRowClassName={({ row }) => (row.isActive === false ? "row-hidden" : "")}
          sx={{ border: 0, "& .MuiDataGrid-columnHeaders": { bgcolor: alpha("#991b1b", 0.04) }, "& .MuiDataGrid-cell": { display: "flex", alignItems: "center" }, "& .row-hidden": { opacity: 0.5 } }}
          localeText={{ noRowsLabel: `No ${cfg.title.toLowerCase()} yet — click "${cfg.addLabel}"` }}
        />
      </Card>

      <Dialog open={!!editing} onClose={saving ? undefined : () => setEditing(null)} fullWidth maxWidth="md" PaperProps={{ sx: { borderRadius: 4 } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>{editing?._id ? `Edit: ${editing.title}` : cfg.addLabel}</DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, pt: 0.5 }}>
            {cfg.fields.map((f) => <Field key={f.name} f={f} value={form[f.name]} onChange={set(f.name)} options={suggestions[f.name]} />)}
          </Box>
          {cfg.formNote && <Alert severity="info" sx={{ mt: 2 }}>{cfg.formNote}</Alert>}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Chip size="small" label={editing?._id ? `Last saved ${new Date(editing.updatedAt).toLocaleString("en-IN")}` : "New"} sx={{ mr: "auto" }} />
          <Button onClick={() => setEditing(null)} disabled={saving}>Cancel</Button>
          <Button variant="contained" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save & publish"}</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!confirm} onClose={() => setConfirm(null)} PaperProps={{ sx: { borderRadius: 4 } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>Delete “{confirm?.title}”?</DialogTitle>
        <DialogContent><Typography>This removes it from the website permanently. To take it down temporarily, switch “On website” off instead.</Typography></DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setConfirm(null)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={remove}>Delete</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

ContentManager.propTypes = { type: PropTypes.oneOf(["seva", "events", "blog"]).isRequired };

export default ContentManager;
