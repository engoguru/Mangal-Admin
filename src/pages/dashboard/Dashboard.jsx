import { useCallback, useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { Alert, Avatar, Box, Button, Card, CardContent, Chip, LinearProgress, Stack, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import { Area, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { MdOutlineFactCheck, MdPointOfSale, MdRefresh, MdVolunteerActivism, MdCurrencyRupee, MdEventAvailable, MdLeaderboard } from "react-icons/md";
import api, { errorMessage } from "../../utils/api";
import { isSuperAdmin } from "../../utils/auth";
import { ChartCard, ChartTooltip, DateRangeBar, PageHeader, StatCard } from "../../components/ui/DashboardKit";
import { CHART_COLORS, compactNum, dayLabel, growth, inr, num, presetRange } from "../../components/ui/format";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const grid = (cols) => ({ display: "grid", gap: { xs: 1.5, sm: 2 }, gridTemplateColumns: cols });

const Donut = ({ data, valueKey = "count", money }) => {
  const total = data.reduce((a, d) => a + (d[valueKey] || 0), 0);
  return (
    <Stack direction={{ xs: "column", sm: "row" }} alignItems="center" spacing={2} sx={{ height: "100%" }}>
      <Box sx={{ width: 180, height: 180, position: "relative", flexShrink: 0 }}>
        <ResponsiveContainer>
          <PieChart>
            <Pie data={data} dataKey={valueKey} nameKey="key" innerRadius={58} outerRadius={84} paddingAngle={2} stroke="none">
              {data.map((d, i) => <Cell key={d.key} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
            </Pie>
            <Tooltip content={<ChartTooltip formatter={(v) => (money ? inr(v) : num(v))} />} />
          </PieChart>
        </ResponsiveContainer>
        <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", pointerEvents: "none", textAlign: "center" }}>
          <Box>
            <Typography variant="h6" lineHeight={1}>{money ? inr(total, true) : compactNum(total)}</Typography>
            <Typography variant="caption" color="text.secondary">total</Typography>
          </Box>
        </Box>
      </Box>
      <Stack spacing={1} sx={{ flex: 1, width: "100%", minWidth: 0 }}>
        {data.map((d, i) => (
          <Stack key={d.key} direction="row" alignItems="center" spacing={1}>
            <Box sx={{ width: 10, height: 10, borderRadius: "3px", bgcolor: CHART_COLORS[i % CHART_COLORS.length], flexShrink: 0 }} />
            <Typography variant="body2" noWrap sx={{ flex: 1, textTransform: "capitalize" }}>{d.key}</Typography>
            <Typography variant="body2" fontWeight={700}>{money ? inr(d[valueKey], true) : num(d[valueKey])}</Typography>
            <Typography variant="caption" color="text.secondary" sx={{ width: 42, textAlign: "right" }}>{total ? Math.round((d[valueKey] / total) * 100) : 0}%</Typography>
          </Stack>
        ))}
      </Stack>
    </Stack>
  );
};
Donut.propTypes = { data: PropTypes.array, valueKey: PropTypes.string, money: PropTypes.bool };

const RankList = ({ rows, money, icon }) => {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <Stack spacing={1.25}>
      {rows.map((r, i) => (
        <Box key={r.key}>
          <Stack direction="row" alignItems="center" spacing={1.25}>
            <Avatar sx={{ width: 28, height: 28, fontSize: 13, bgcolor: i < 3 ? "primary.main" : alpha("#991b1b", 0.1), color: i < 3 ? "#fff" : "primary.main" }}>{icon || i + 1}</Avatar>
            <Typography variant="body2" fontWeight={600} noWrap sx={{ flex: 1 }}>{r.key}</Typography>
            <Typography variant="body2" fontWeight={700}>{num(r.count)}</Typography>
            {money && r.revenue !== undefined && <Typography variant="caption" color="text.secondary" sx={{ minWidth: 70, textAlign: "right" }}>{inr(r.revenue, true)}</Typography>}
          </Stack>
          <LinearProgress variant="determinate" value={(r.count / max) * 100} sx={{ mt: 0.75, ml: 4.75, height: 5, borderRadius: 3, bgcolor: alpha("#991b1b", 0.06) }} />
        </Box>
      ))}
      {!rows.length && <Typography variant="body2" color="text.secondary">No data for this period</Typography>}
    </Stack>
  );
};
RankList.propTypes = { rows: PropTypes.array, money: PropTypes.bool, icon: PropTypes.node };

const Dashboard = () => {
  const superAdmin = isSuperAdmin();
  const [preset, setPreset] = useState("30d");
  const [range, setRange] = useState(() => presetRange("30d"));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const from = new Date(`${range.from}T00:00:00`).toISOString();
      const to = new Date(`${range.to}T23:59:59.999`).toISOString();
      const res = await api.get("analytics/overview", { params: { from, to } });
      setData(res.data);
    } catch (err) {
      setError(errorMessage(err, "Could not load analytics"));
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => { load(); }, [load]);

  const k = data?.kpis;
  const trend = useMemo(() => data?.trend || [], [data]);
  const spark = (key) => trend.map((d) => ({ v: d[key] }));

  // Merge online + offline counts per ritual type
  const byType = useMemo(() => {
    const m = new Map();
    for (const r of data?.online?.byType || []) m.set(r.key, { key: r.key, online: r.count, offline: 0, revenue: r.revenue || 0 });
    for (const r of data?.offline?.byType || []) {
      const row = m.get(r.key) || { key: r.key, online: 0, offline: 0, revenue: 0 };
      row.offline += r.count;
      row.revenue += r.revenue || 0;
      m.set(r.key, row);
    }
    return [...m.values()].sort((a, b) => b.online + b.offline - (a.online + a.offline)).slice(0, 10);
  }, [data]);

  const hours = useMemo(() => {
    const m = new Map((data?.online?.byHour || []).map((h) => [h.hour, h.count]));
    return Array.from({ length: 24 }, (_, h) => ({ hour: `${h % 12 || 12}${h < 12 ? "a" : "p"}`, count: m.get(h) || 0 }));
  }, [data]);

  const weekdays = useMemo(() => {
    const m = new Map((data?.online?.byWeekday || []).map((d) => [d.dow, d.count]));
    return WEEKDAYS.map((w, i) => ({ day: w, count: m.get(i + 1) || 0 }));
  }, [data]);

  const empty = !loading && k && k.total.count === 0;

  return (
    <Box>
      <PageHeader
        title="Dashboard"
        subtitle={superAdmin ? "Bookings, donations and collections across the temple" : "Bookings and donations across the temple · amounts are visible to super admins"}
        actions={
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} alignItems={{ xs: "stretch", sm: "center" }}>
            <DateRangeBar
              preset={preset}
              onPreset={(p) => { setPreset(p); setRange(presetRange(p)); }}
              from={range.from}
              to={range.to}
              onCustom={(r) => { if (r.from && r.to && r.from <= r.to) { setPreset(""); setRange(r); } }}
            />
            <Button variant="outlined" startIcon={<MdRefresh />} onClick={load} disabled={loading}>Refresh</Button>
          </Stack>
        }
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} action={<Button color="inherit" onClick={load}>Retry</Button>}>{error}</Alert>}
      {loading && <LinearProgress sx={{ mb: 2, borderRadius: 2 }} />}
      {empty && <Alert severity="info" sx={{ mb: 2 }}>No bookings or donations in this period. Try a longer range.</Alert>}

      {/* KPIs */}
      <Box sx={{ ...grid({ xs: "1fr", sm: "repeat(2, 1fr)", xl: superAdmin ? "repeat(5, 1fr)" : "repeat(4, 1fr)" }), mb: 2 }}>
        <StatCard label="Total Bookings" icon={<MdLeaderboard />} loading={loading && !k}
          value={num(k?.total.count)} change={k && growth(k.total.count, k.previous.total.count)} sub="online + counter + donations"
          spark={trend.map((d) => ({ v: d.online + d.offline + d.donations }))} />
        <StatCard label="Online Abhishek" icon={<MdOutlineFactCheck />} color="#dc2626" loading={loading && !k}
          value={num(k?.online.count)} change={k && growth(k.online.count, k.previous.online.count)}
          sub={superAdmin && k ? inr(k.online.revenue, true) : undefined} spark={spark("online")} />
        <StatCard label="Counter Bookings" icon={<MdPointOfSale />} color="#d97706" loading={loading && !k}
          value={num(k?.offline.count)} change={k && growth(k.offline.count, k.previous.offline.count)}
          sub={superAdmin && k ? inr(k.offline.revenue, true) : undefined} spark={spark("offline")} />
        <StatCard label="Donations" icon={<MdVolunteerActivism />} color="#0d9488" loading={loading && !k}
          value={num(k?.donations.count)} change={k && growth(k.donations.count, k.previous.donations.count)}
          sub={superAdmin && k ? inr(k.donations.revenue, true) : undefined} spark={spark("donations")} />
        {superAdmin && (
          <StatCard label="Total Collection" icon={<MdCurrencyRupee />} color="#15803d" loading={loading && !k}
            value={inr(k?.total.revenue, true)} change={k && growth(k.total.revenue, k.previous.total.revenue)}
            sub={k && `prev ${inr(k.previous.total.revenue, true)}`} spark={spark("revenue")} />
        )}
      </Box>

      {/* Trend */}
      <Box sx={{ mb: 2 }}>
        <ChartCard title="Daily activity" subtitle={superAdmin ? "Bookings per day, with collection" : "Bookings per day"} height={320} loading={loading && !data} empty={empty}>
          <ResponsiveContainer>
            <ComposedChart data={trend} margin={{ top: 8, right: superAdmin ? 8 : 0, left: -12, bottom: 0 }}>
              <defs>
                {[["on", "#991b1b"], ["off", "#f97316"], ["don", "#0d9488"]].map(([id, c]) => (
                  <linearGradient key={id} id={`g-${id}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={c} stopOpacity={0.35} />
                    <stop offset="100%" stopColor={c} stopOpacity={0.02} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
              <XAxis dataKey="date" tickFormatter={dayLabel} tick={{ fontSize: 12 }} minTickGap={24} />
              <YAxis yAxisId="c" tick={{ fontSize: 12 }} tickFormatter={compactNum} allowDecimals={false} />
              {superAdmin && <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 12 }} tickFormatter={(v) => inr(v, true)} />}
              <Tooltip content={<ChartTooltip labelFormatter={dayLabel} formatter={(v, key) => (key === "revenue" ? inr(v) : num(v))} />} />
              <Legend wrapperStyle={{ fontSize: 13 }} />
              <Area yAxisId="c" type="monotone" dataKey="online" name="Online" stackId="1" stroke="#991b1b" fill="url(#g-on)" strokeWidth={2} />
              <Area yAxisId="c" type="monotone" dataKey="offline" name="Counter" stackId="1" stroke="#f97316" fill="url(#g-off)" strokeWidth={2} />
              <Area yAxisId="c" type="monotone" dataKey="donations" name="Donations" stackId="1" stroke="#0d9488" fill="url(#g-don)" strokeWidth={2} />
              {superAdmin && <Line yAxisId="r" type="monotone" dataKey="revenue" name="Collection" stroke="#15803d" strokeWidth={2.5} dot={false} />}
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>
      </Box>

      <Box sx={{ ...grid({ xs: "1fr", lg: "1.4fr 1fr" }), mb: 2 }}>
        <ChartCard title="Bookings by ritual" subtitle="Online vs counter" height={340} loading={loading && !data} empty={!byType.length}>
          <ResponsiveContainer>
            <BarChart data={byType} layout="vertical" margin={{ left: 8, right: 16 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#eee" />
              <XAxis type="number" tick={{ fontSize: 12 }} tickFormatter={compactNum} />
              <YAxis type="category" dataKey="key" width={150} tick={{ fontSize: 12 }} />
              <Tooltip content={<ChartTooltip formatter={num} />} />
              <Legend wrapperStyle={{ fontSize: 13 }} />
              <Bar dataKey="online" name="Online" stackId="a" fill="#991b1b" radius={[0, 0, 0, 0]} />
              <Bar dataKey="offline" name="Counter" stackId="a" fill="#f97316" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title={superAdmin ? "Collection by ritual" : "Online booking status"} subtitle={superAdmin ? "Online + counter" : "Pending · completed · cancelled"} height={340} loading={loading && !data}
          empty={superAdmin ? !byType.length : !(data?.online?.byStatus || []).length}>
          {superAdmin
            ? <Donut data={byType.map((t) => ({ key: t.key, revenue: t.revenue }))} valueKey="revenue" money />
            : <Donut data={data?.online?.byStatus || []} />}
        </ChartCard>
      </Box>

      <Box sx={{ ...grid({ xs: "1fr", md: "repeat(2, 1fr)", xl: "repeat(3, 1fr)" }), mb: 2 }}>
        <ChartCard title="When devotees book" subtitle="Online bookings by hour of day" height={230} loading={loading && !data} empty={empty}>
          <ResponsiveContainer>
            <BarChart data={hours} margin={{ left: -20, right: 4 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
              <XAxis dataKey="hour" tick={{ fontSize: 11 }} interval={2} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={compactNum} allowDecimals={false} />
              <Tooltip content={<ChartTooltip formatter={num} />} />
              <Bar dataKey="count" name="Bookings" fill="#dc2626" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Busiest weekdays" subtitle="Tuesday is Mangalvar" height={230} loading={loading && !data} empty={empty}>
          <ResponsiveContainer>
            <BarChart data={weekdays} margin={{ left: -20, right: 4 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
              <XAxis dataKey="day" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={compactNum} allowDecimals={false} />
              <Tooltip content={<ChartTooltip formatter={num} />} />
              <Bar dataKey="count" name="Bookings" radius={[6, 6, 0, 0]}>
                {weekdays.map((w) => <Cell key={w.day} fill={w.day === "Tue" ? "#991b1b" : "#fca5a5"} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Counter payment mode" subtitle="Cash vs online at the counter" height={230} loading={loading && !data} empty={!(data?.offline?.byPayment || []).length}>
          <Donut data={data?.offline?.byPayment || []} />
        </ChartCard>
      </Box>

      <Box sx={{ ...grid({ xs: "1fr", md: "repeat(2, 1fr)", xl: "repeat(3, 1fr)" }), mb: 2 }}>
        <ChartCard title="Hall utilisation" subtitle="Online bookings per hall" height={260} loading={loading && !data}>
          <RankList rows={data?.online?.byHall || []} money={superAdmin} />
        </ChartCard>
        <ChartCard title="Popular batches" subtitle="Online bookings per batch time" height={260} loading={loading && !data}>
          <Box sx={{ maxHeight: 260, overflowY: "auto", pr: 1 }}>
            <RankList rows={data?.online?.byBatch || []} />
          </Box>
        </ChartCard>
        <ChartCard title="Top counters" subtitle="Offline bookings by counter / admin" height={260} loading={loading && !data}>
          <Box sx={{ maxHeight: 260, overflowY: "auto", pr: 1 }}>
            <RankList rows={data?.offline?.byCounter || []} money={superAdmin} />
          </Box>
        </ChartCard>
      </Box>

      <Box sx={grid({ xs: "1fr", lg: superAdmin ? "1fr 1fr" : "1fr" })}>
        <Card>
          <CardContent sx={{ p: 2.5 }}>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
              <MdEventAvailable size={22} color="#991b1b" />
              <Typography variant="subtitle1" fontWeight={700}>Upcoming visits · next 7 days</Typography>
            </Stack>
            <Box sx={grid({ xs: "repeat(2, 1fr)", sm: "repeat(4, 1fr)", md: "repeat(7, 1fr)" })}>
              {Array.from({ length: 7 }, (_, i) => {
                const d = new Date(); d.setDate(d.getDate() + i);
                const key = d.toLocaleDateString("en-CA");
                const count = (data?.upcoming || []).find((u) => u.date === key)?.count || 0;
                const tue = d.getDay() === 2;
                return (
                  <Box key={key} sx={{ p: 1.5, borderRadius: 3, textAlign: "center", bgcolor: tue ? "primary.main" : alpha("#991b1b", 0.04), color: tue ? "#fff" : "text.primary", border: "1px solid", borderColor: tue ? "primary.main" : "divider" }}>
                    <Typography variant="caption" sx={{ opacity: 0.8, fontWeight: 700 }}>{i === 0 ? "Today" : d.toLocaleDateString("en-IN", { weekday: "short" })}</Typography>
                    <Typography variant="h5" sx={{ my: 0.25 }}>{num(count)}</Typography>
                    <Typography variant="caption" sx={{ opacity: 0.75 }}>{d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</Typography>
                  </Box>
                );
              })}
            </Box>
          </CardContent>
        </Card>
        {superAdmin && (
          <ChartCard title="Donation sizes" subtitle="Number of donations by amount band" height={200} loading={loading && !data} empty={!(data?.donations?.sizes || []).length}>
            <Stack spacing={1.25}>
              {(data?.donations?.sizes || []).map((s, i, arr) => {
                const next = arr[i + 1]?.from;
                const label = next ? `${inr(s.from)} – ${inr(next - 1)}` : `${inr(s.from)}+`;
                const max = Math.max(...arr.map((x) => x.count));
                return (
                  <Stack key={String(s.from)} direction="row" alignItems="center" spacing={1.5}>
                    <Typography variant="body2" sx={{ width: 150, flexShrink: 0 }} noWrap>{label}</Typography>
                    <LinearProgress variant="determinate" value={(s.count / max) * 100} sx={{ flex: 1, height: 8, borderRadius: 4, bgcolor: alpha("#0d9488", 0.1), "& .MuiLinearProgress-bar": { bgcolor: "#0d9488" } }} />
                    <Chip size="small" label={num(s.count)} sx={{ minWidth: 56 }} />
                  </Stack>
                );
              })}
            </Stack>
          </ChartCard>
        )}
      </Box>
    </Box>
  );
};

export default Dashboard;
