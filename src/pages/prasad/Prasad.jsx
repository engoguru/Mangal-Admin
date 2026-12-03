import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert, Box, Button, Card, CardContent, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton,
  InputAdornment, LinearProgress, Stack, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import { DataGrid } from "@mui/x-data-grid";
import { toast } from "react-hot-toast";
import {
  MdAdd, MdCheckCircleOutline, MdOutlineBlock, MdOutlinePrint, MdOutlineReceiptLong, MdRemove, MdSearch, MdWhatsapp,
  MdOutlineInventory2, MdOutlineCurrencyRupee, MdOutlineTaskAlt,
} from "react-icons/md";
import api, { errorMessage } from "../../utils/api";
import { getAuth } from "../../utils/auth";
import { WHATSAPP_STATUS, resendWhatsapp } from "../../utils/receipts";
import { PageHeader, StatCard } from "../../components/ui/DashboardKit";
import { inr, num } from "../../components/ui/format";

/*
  Prasad counter: the admin books prasad for a devotee and hands over a printed
  receipt (the same A4 receipt design, titled "PRASAD RECEIPT", with a QR code).
  If a mobile number is given the receipt is also sent on WhatsApp.
  When the prasad is handed over, "Mark given" (or scanning the QR in Scan
  Ticket) records it, so the same receipt cannot collect prasad twice.
*/
const TYPE = "Prasad";
const RATE_KEY = "prasad:rate";
const todayISO = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const EMPTY = { name: "", phone: "", quantity: 1, paymentStatus: "cash" };

const STATUS_CHIP = {
  pending: { label: "To collect", color: "warning" },
  completed: { label: "Given", color: "success" },
  cancelled: { label: "Cancelled", color: "default" },
};

// Print the receipt without leaving the page (a hidden frame avoids pop-up blockers)
const printReceipt = async (id) => {
  const res = await api.get(`booking/${id}/download`, { responseType: "blob" });
  const url = URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  frame.src = url;
  document.body.appendChild(frame);
  frame.onload = () => {
    try {
      frame.contentWindow.focus();
      frame.contentWindow.print();
    } catch {
      window.open(url, "_blank"); // browsers that cannot print a PDF frame: open it instead
    }
    setTimeout(() => { frame.remove(); URL.revokeObjectURL(url); }, 60000);
  };
};

const Prasad = () => {
  const { isSuperAdmin, isGate } = getAuth();
  const nameRef = useRef(null);

  // ── New booking form ──
  const [form, setForm] = useState(EMPTY);
  const [rate, setRate] = useState(() => localStorage.getItem(RATE_KEY) ?? "");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [last, setLast] = useState(null);
  const [printing, setPrinting] = useState(false);

  const rateNum = Number(rate) || 0;
  const qty = Number(form.quantity) || 0;
  const amount = Math.round(rateNum * qty * 100) / 100;

  const set = (k) => (e) => {
    let v = e.target.value;
    if (k === "phone") v = v.replace(/\D/g, "").slice(0, 10);
    if (k === "quantity") v = v.replace(/\D/g, "").slice(0, 4);
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };
  const changeRate = (e) => {
    const v = e.target.value.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1").slice(0, 8);
    setRate(v);
    localStorage.setItem(RATE_KEY, v); // remembered on this computer for the next devotee
    setErrors((er) => ({ ...er, rate: undefined }));
  };
  const step = (d) => setForm((f) => ({ ...f, quantity: Math.min(1000, Math.max(1, (Number(f.quantity) || 0) + d)) }));

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 2) e.name = "Enter the devotee's name";
    if (form.phone && !/^[6-9]\d{9}$/.test(form.phone)) e.phone = "10-digit mobile starting with 6–9, or leave empty";
    if (!(qty >= 1 && qty <= 1000)) e.quantity = "1 to 1000 packets";
    if (rate === "" || !(rateNum >= 0) || rateNum > 100000) e.rate = "Enter the price per packet (0 if free)";
    return e;
  };

  // ── Today's list ──
  const [date, setDate] = useState(todayISO());
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [paging, setPaging] = useState({ page: 0, pageSize: 25 });
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [confirmCancel, setConfirmCancel] = useState(null);

  useEffect(() => { const t = setTimeout(() => setQuery(search.trim()), 400); return () => clearTimeout(t); }, [search]);
  useEffect(() => { setPaging((p) => (p.page === 0 ? p : { ...p, page: 0 })); }, [query, date]);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const r = await api.get("booking/viewAll", {
        params: { type: TYPE, date: date || undefined, search: query || undefined, page: paging.page + 1, limit: paging.pageSize, summary: 1 },
      });
      setRows(r.data.data || []);
      setTotal(r.data.pagination?.totalRecords || 0);
      setSummary(r.data.summary || null);
    } catch (err) {
      setLoadError(errorMessage(err, "Could not load prasad bookings"));
    } finally {
      setLoading(false);
    }
  }, [date, query, paging]);

  useEffect(() => { load(); }, [load]);

  // ── Actions ──
  const print = async (id) => {
    setPrinting(true);
    try {
      await printReceipt(id);
    } catch (err) {
      toast.error(errorMessage(err, "Could not open the receipt"));
    } finally {
      setPrinting(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return; // a double click must not book twice
    const er = validate();
    setErrors(er);
    if (Object.keys(er).length) return;
    setSaving(true);
    try {
      const r = await api.post("booking/create", {
        abhishek_type: TYPE,
        name: form.name.trim(),
        phone: form.phone || undefined,
        quantity: qty,
        amount,
        paymentStatus: form.paymentStatus,
      });
      const booking = r.data.bookingModel;
      setLast(booking);
      toast.success(`Receipt ${booking.receipt_number} created`);
      setForm((f) => ({ ...EMPTY, paymentStatus: f.paymentStatus }));
      setErrors({});
      nameRef.current?.focus();
      if (date === todayISO()) load();
      else setDate(todayISO());
      print(booking._id);
    } catch (err) {
      toast.error(errorMessage(err, "Could not create the booking"));
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (row, status) => {
    setBusyId(row._id);
    try {
      await api.patch(`qr/verify/booking/${row._id}`, { status });
      toast.success(status === "completed" ? `Prasad given · ${row.receipt_number}` : `${row.receipt_number} cancelled`);
      setLast((l) => (l && l._id === row._id ? { ...l, status } : l)); // keep the "Last receipt" card in step
      load();
      return true;
    } catch (err) {
      toast.error(errorMessage(err, "Could not update"));
      load();
      return false;
    } finally {
      setBusyId(null);
      setConfirmCancel(null);
    }
  };

  const columns = [
    { field: "receipt_number", headerName: "Receipt", width: 120, renderCell: ({ value }) => <Typography variant="body2" fontWeight={700} color="primary">{value}</Typography> },
    { field: "createdAt", headerName: "Time", width: 90, valueFormatter: (value) => (value ? new Date(value).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }) : "") },
    { field: "name", headerName: "Devotee", flex: 1, minWidth: 160 },
    { field: "quantity", headerName: "Packets", width: 90, align: "center", headerAlign: "center", valueGetter: (value) => value ?? 1 },
    { field: "amount", headerName: "Amount", width: 100, valueFormatter: (value) => inr(value) },
    { field: "paymentStatus", headerName: "Paid by", width: 95, renderCell: ({ value }) => <Chip size="small" variant="outlined" label={value === "online" ? "Online" : "Cash"} /> },
    { field: "phone", headerName: "WhatsApp", width: 150, sortable: false, renderCell: ({ row }) => {
      if (!row.phone) return <Typography variant="caption" color="text.secondary">No number</Typography>;
      const w = WHATSAPP_STATUS[row.whatsappStatus];
      return (
        <Tooltip title={row.whatsappError || `+91 ${row.phone}`}>
          <Chip size="small" label={w?.label || "—"} color={w?.color === "processing" ? "info" : w?.color === "error" ? "error" : w?.color === "success" ? "success" : "default"} variant="outlined" />
        </Tooltip>
      );
    } },
    { field: "status", headerName: "Prasad", width: 115, renderCell: ({ value }) => { const s = STATUS_CHIP[value] || STATUS_CHIP.pending; return <Chip size="small" label={s.label} color={s.color} />; } },
    { field: "actions", headerName: "", width: 170, sortable: false, align: "right", renderCell: ({ row }) => {
      const busy = busyId === row._id;
      const open = (row.status || "pending") === "pending";
      return (
        <Stack direction="row" spacing={0.25}>
          <Tooltip title="Mark prasad given"><span><IconButton size="small" color="success" aria-label="Mark prasad given" disabled={!open || busy} onClick={() => setStatus(row, "completed")}><MdCheckCircleOutline /></IconButton></span></Tooltip>
          <Tooltip title="Print receipt"><span><IconButton size="small" aria-label="Print receipt" disabled={printing} onClick={() => print(row._id)}><MdOutlinePrint /></IconButton></span></Tooltip>
          {!isGate && <Tooltip title={row.phone ? "Send WhatsApp receipt again" : "No mobile number"}><span><IconButton size="small" aria-label="Send WhatsApp receipt again" disabled={!row.phone} onClick={async () => { if (await resendWhatsapp("booking", row._id)) load(); }}><MdWhatsapp /></IconButton></span></Tooltip>}
          {!isGate && <Tooltip title="Cancel receipt"><span><IconButton size="small" color="error" aria-label="Cancel receipt" disabled={!open || busy} onClick={() => setConfirmCancel(row)}><MdOutlineBlock /></IconButton></span></Tooltip>}
        </Stack>
      );
    } },
  ];

  const isToday = date === todayISO();

  return (
    <Box>
      <PageHeader
        title="Prasad Counter"
        subtitle={isGate ? "Check a devotee's prasad receipt and mark it given when handed over." : "Book prasad, print the receipt for the devotee, and mark it given when handed over."}
      />

      {!isGate && (
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1.25fr) minmax(0, 1fr)" }, mb: 2 }}>
        {/* ── Form ── */}
        <Card component="form" onSubmit={submit} noValidate>
          <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
            <Typography variant="h6" sx={{ mb: 2 }}>New prasad receipt</Typography>
            <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
              <TextField
                label="Devotee name" value={form.name} onChange={set("name")} inputRef={nameRef} autoFocus required
                error={!!errors.name} helperText={errors.name} inputProps={{ maxLength: 100 }}
              />
              <TextField
                label="Mobile (optional)" value={form.phone} onChange={set("phone")}
                error={!!errors.phone} helperText={errors.phone || "Receipt is also sent on WhatsApp"}
                inputProps={{ inputMode: "numeric" }} InputProps={{ startAdornment: <InputAdornment position="start">+91</InputAdornment> }}
              />
              <TextField
                label="Packets" value={form.quantity} onChange={set("quantity")} required
                error={!!errors.quantity} helperText={errors.quantity}
                inputProps={{ inputMode: "numeric", style: { textAlign: "center", fontWeight: 700 } }}
                InputProps={{
                  startAdornment: <InputAdornment position="start"><IconButton size="small" aria-label="One packet less" onClick={() => step(-1)} disabled={qty <= 1}><MdRemove /></IconButton></InputAdornment>,
                  endAdornment: <InputAdornment position="end"><IconButton size="small" aria-label="One packet more" onClick={() => step(1)}><MdAdd /></IconButton></InputAdornment>,
                }}
              />
              <TextField
                label="Price per packet" value={rate} onChange={changeRate} required
                error={!!errors.rate} helperText={errors.rate || "Remembered on this computer"}
                inputProps={{ inputMode: "decimal" }} InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }}
              />
              <Box sx={{ gridColumn: { sm: "1 / -1" } }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.75 }}>Payment</Typography>
                <ToggleButtonGroup
                  exclusive size="small" color="primary" value={form.paymentStatus}
                  onChange={(_, v) => v && setForm((f) => ({ ...f, paymentStatus: v }))}
                >
                  <ToggleButton value="cash" sx={{ px: 3 }}>Cash</ToggleButton>
                  <ToggleButton value="online" sx={{ px: 3 }}>Online / UPI</ToggleButton>
                </ToggleButtonGroup>
              </Box>
            </Box>

            <Stack
              direction={{ xs: "column", sm: "row" }} spacing={2} alignItems={{ xs: "stretch", sm: "center" }} justifyContent="space-between"
              sx={{ mt: 3, p: 2, borderRadius: 3, bgcolor: (t) => alpha(t.palette.primary.main, 0.05), border: (t) => `1px solid ${alpha(t.palette.primary.main, 0.15)}` }}
            >
              <Box>
                <Typography variant="caption" color="text.secondary">Total · {num(qty)} × {inr(rateNum)}</Typography>
                <Typography variant="h4" color="primary" sx={{ lineHeight: 1.1 }}>{inr(amount)}</Typography>
              </Box>
              <Button type="submit" variant="contained" size="large" disabled={saving} startIcon={<MdOutlineReceiptLong />} sx={{ px: 4, py: 1.5 }}>
                {saving ? "Booking…" : "Book & print receipt"}
              </Button>
            </Stack>
          </CardContent>
        </Card>

        {/* ── Last receipt ── */}
        <Card>
          <CardContent sx={{ p: { xs: 2, sm: 3 }, height: "100%", display: "flex", flexDirection: "column" }}>
            <Typography variant="h6" sx={{ mb: 2 }}>Last receipt</Typography>
            {last ? (
              <>
                <Stack spacing={1.25} sx={{ flex: 1 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="h5" color="primary" fontWeight={800}>{last.receipt_number}</Typography>
                    <Chip size="small" {...(STATUS_CHIP[last.status] || STATUS_CHIP.pending)} />
                  </Stack>
                  {[
                    ["Devotee", last.name],
                    ["Packets", num(last.quantity ?? 1)],
                    ["Amount", `${inr(last.amount)} · ${last.paymentStatus === "online" ? "Online" : "Cash"}`],
                    ["WhatsApp", last.phone ? `+91 ${last.phone}` : "Not sent (no number)"],
                    ["Serial today", `#${last.serial_number}`],
                  ].map(([k, v]) => (
                    <Stack key={k} direction="row" justifyContent="space-between" spacing={2}>
                      <Typography variant="body2" color="text.secondary">{k}</Typography>
                      <Typography variant="body2" fontWeight={600} textAlign="right">{v}</Typography>
                    </Stack>
                  ))}
                </Stack>
                <Stack direction="row" spacing={1} sx={{ mt: 2.5 }}>
                  <Button variant="outlined" startIcon={<MdOutlinePrint />} disabled={printing} onClick={() => print(last._id)} fullWidth>
                    {printing ? "Opening…" : "Print again"}
                  </Button>
                  <Button variant="outlined" color="success" startIcon={<MdOutlineTaskAlt />} disabled={busyId === last._id || (last.status || "pending") !== "pending"} onClick={() => setStatus(last, "completed")} fullWidth>
                    {last.status === "completed" ? "Given" : "Mark given"}
                  </Button>
                </Stack>
              </>
            ) : (
              <Stack spacing={1.5} sx={{ color: "text.secondary", flex: 1, justifyContent: "center" }}>
                <Typography variant="body2">1. Enter the devotee&apos;s name, packets and payment.</Typography>
                <Typography variant="body2">2. <b>Book &amp; print receipt</b> — the printer dialog opens. Hand the receipt to the devotee.</Typography>
                <Typography variant="body2">3. When prasad is handed over, press <b>Mark given</b> or scan the receipt&apos;s QR in <b>Scan Ticket</b>. A receipt can collect prasad only once.</Typography>
              </Stack>
            )}
          </CardContent>
        </Card>
      </Box>

      )}

      {/* ── Day totals ── */}
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" }, mb: 2 }}>
        <StatCard label={isToday ? "Receipts today" : "Receipts"} value={num(summary?.count)} sub={`${num(summary?.given)} given`} icon={<MdOutlineReceiptLong />} loading={loading && !summary} />
        <StatCard label="Packets" value={num(summary?.packets)} sub="excluding cancelled" icon={<MdOutlineInventory2 />} color="#d97706" loading={loading && !summary} />
        <StatCard label="Amount" value={inr(summary?.amount)} sub="excluding cancelled" icon={<MdOutlineCurrencyRupee />} color="#0d9488" loading={loading && !summary} locked={!isSuperAdmin} />
      </Box>

      {/* ── List ── */}
      <Card sx={{ mb: 2, p: 2 }}>
        <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "2fr 1fr" } }}>
          <TextField
            placeholder="Search receipt no., name or mobile" value={search} onChange={(e) => setSearch(e.target.value)}
            InputProps={{ startAdornment: <InputAdornment position="start"><MdSearch /></InputAdornment> }}
          />
          <TextField type="date" label="Date" value={date} onChange={(e) => setDate(e.target.value)} InputLabelProps={{ shrink: true }} inputProps={{ max: todayISO() }} helperText={date ? "" : "All dates"} />
        </Box>
      </Card>

      {loadError && <Alert severity="error" sx={{ mb: 2 }} action={<Button color="inherit" size="small" onClick={load}>Retry</Button>}>{loadError}</Alert>}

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
          disableColumnMenu
          disableRowSelectionOnClick
          autoHeight
          getRowClassName={({ row }) => (row.status === "cancelled" ? "row-cancelled" : "")}
          sx={{ border: 0, "& .MuiDataGrid-columnHeaders": { bgcolor: alpha("#991b1b", 0.04) }, "& .MuiDataGrid-cell": { display: "flex", alignItems: "center" }, "& .row-cancelled": { opacity: 0.5, textDecoration: "line-through" } }}
          localeText={{ noRowsLabel: isToday ? "No prasad booked today yet" : "No prasad bookings for this date" }}
        />
      </Card>

      <Dialog open={!!confirmCancel} onClose={() => setConfirmCancel(null)} PaperProps={{ sx: { borderRadius: 4 } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>Cancel {confirmCancel?.receipt_number}?</DialogTitle>
        <DialogContent>
          <Typography>The receipt can no longer be used to collect prasad. Return the money to the devotee if it was paid.</Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setConfirmCancel(null)}>Keep</Button>
          <Button color="error" variant="contained" disabled={busyId === confirmCancel?._id} onClick={() => setStatus(confirmCancel, "cancelled")}>Cancel receipt</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Prasad;
