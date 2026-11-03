import PropTypes from "prop-types";
import { Box, Card, CardContent, Chip, Skeleton, Stack, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { MdTrendingDown, MdTrendingUp, MdTrendingFlat, MdLock } from "react-icons/md";

// ── KPI card with growth vs previous period and a sparkline ──
export const StatCard = ({ label, value, sub, change, icon, color = "#991b1b", spark, loading, locked }) => {
  const gid = `sp-${label.replace(/[^a-z0-9]/gi, "")}`;
  return (
  <Card sx={{ height: "100%", position: "relative", overflow: "hidden" }}>
    <Box sx={{ position: "absolute", right: -28, top: -28, width: 110, height: 110, borderRadius: "50%", bgcolor: alpha(color, 0.07) }} />
    <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2 } }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
        <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1.4 }}>{label}</Typography>
        <Box sx={{ width: 40, height: 40, borderRadius: 2.5, display: "grid", placeItems: "center", color: "#fff", bgcolor: color, fontSize: 20, boxShadow: `0 10px 20px -10px ${color}` }}>{icon}</Box>
      </Stack>
      {loading ? (
        <Skeleton width="60%" height={44} />
      ) : locked ? (
        <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 1, color: "text.secondary" }}>
          <MdLock /> <Typography variant="body2">Super admin only</Typography>
        </Stack>
      ) : (
        <Typography variant="h4" sx={{ mt: 0.5, color: "text.primary" }}>{value}</Typography>
      )}
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 0.75, minHeight: 24 }}>
        {!loading && !locked && change !== undefined && <ChangeChip change={change} />}
        {sub && <Typography variant="caption" color="text.secondary" noWrap>{sub}</Typography>}
      </Stack>
      {spark?.length > 1 && !locked && (
        <Box sx={{ height: 44, mx: -2.5, mb: -2, mt: 1 }}>
          <ResponsiveContainer>
            <AreaChart data={spark} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area type="monotone" dataKey="v" stroke={color} strokeWidth={2} fill={`url(#${gid})`} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </Box>
      )}
    </CardContent>
  </Card>
  );
};
StatCard.propTypes = { label: PropTypes.string, value: PropTypes.node, sub: PropTypes.node, change: PropTypes.number, icon: PropTypes.node, color: PropTypes.string, spark: PropTypes.array, loading: PropTypes.bool, locked: PropTypes.bool };

export const ChangeChip = ({ change }) => {
  if (change === null) return <Chip size="small" label="New" color="info" variant="outlined" sx={{ height: 22 }} />;
  const up = change > 0.5, down = change < -0.5;
  const Icon = up ? MdTrendingUp : down ? MdTrendingDown : MdTrendingFlat;
  return (
    <Tooltip title="Compared with the previous period of the same length">
      <Chip
        size="small"
        icon={<Icon />}
        label={`${change > 0 ? "+" : ""}${change.toFixed(1)}%`}
        color={up ? "success" : down ? "error" : "default"}
        variant="outlined"
        sx={{ height: 22, "& .MuiChip-icon": { fontSize: 16 } }}
      />
    </Tooltip>
  );
};
ChangeChip.propTypes = { change: PropTypes.number };

// ── Card wrapper for charts ──
export const ChartCard = ({ title, subtitle, action, children, height = 300, loading, empty }) => (
  <Card sx={{ height: "100%" }}>
    <CardContent sx={{ p: { xs: 2, sm: 2.5 }, height: "100%", display: "flex", flexDirection: "column" }}>
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={1} sx={{ mb: 2 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" fontWeight={700}>{title}</Typography>
          {subtitle && <Typography variant="caption" color="text.secondary">{subtitle}</Typography>}
        </Box>
        {action}
      </Stack>
      <Box sx={{ height, minHeight: height }}>
        {loading ? <Skeleton variant="rounded" height="100%" /> : empty ? (
          <Box sx={{ height: "100%", display: "grid", placeItems: "center", color: "text.secondary", border: "1px dashed", borderColor: "divider", borderRadius: 3 }}>
            <Typography variant="body2">No data for this period</Typography>
          </Box>
        ) : children}
      </Box>
    </CardContent>
  </Card>
);
ChartCard.propTypes = { title: PropTypes.node, subtitle: PropTypes.node, action: PropTypes.node, children: PropTypes.node, height: PropTypes.number, loading: PropTypes.bool, empty: PropTypes.bool };

// ── Date range presets + custom range ──
export const DateRangeBar = ({ preset, onPreset, from, to, onCustom }) => (
  <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} alignItems={{ xs: "stretch", sm: "center" }}>
    <ToggleButtonGroup
      size="small"
      exclusive
      value={preset}
      onChange={(_, v) => v && onPreset(v)}
      sx={{ bgcolor: "background.paper", "& .MuiToggleButton-root": { px: 1.5, fontWeight: 700, border: (t) => `1px solid ${t.palette.divider}` }, "& .Mui-selected, & .Mui-selected:hover": { bgcolor: (t) => `${t.palette.primary.main} !important`, color: "#fff !important" } }}
    >
      {[["today", "Today"], ["7d", "7D"], ["30d", "30D"], ["90d", "90D"], ["1y", "1Y"]].map(([k, l]) => (
        <ToggleButton key={k} value={k}>{l}</ToggleButton>
      ))}
    </ToggleButtonGroup>
    <Stack direction="row" spacing={1}>
      <TextField type="date" label="From" value={from} onChange={(e) => onCustom({ from: e.target.value, to })} InputLabelProps={{ shrink: true }} inputProps={{ max: to }} sx={{ bgcolor: "background.paper", flex: 1, minWidth: 140 }} />
      <TextField type="date" label="To" value={to} onChange={(e) => onCustom({ from, to: e.target.value })} InputLabelProps={{ shrink: true }} inputProps={{ min: from }} sx={{ bgcolor: "background.paper", flex: 1, minWidth: 140 }} />
    </Stack>
  </Stack>
);
DateRangeBar.propTypes = { preset: PropTypes.string, onPreset: PropTypes.func, from: PropTypes.string, to: PropTypes.string, onCustom: PropTypes.func };

// Recharts tooltip in the panel's style
export const ChartTooltip = ({ active, payload, label, formatter, labelFormatter }) => {
  if (!active || !payload?.length) return null;
  return (
    <Box sx={{ bgcolor: "#1c0a0a", color: "#fff", px: 1.5, py: 1, borderRadius: 2, boxShadow: 6, minWidth: 140 }}>
      <Typography variant="caption" sx={{ opacity: 0.7 }}>{labelFormatter ? labelFormatter(label) : label}</Typography>
      {payload.map((p) => (
        <Stack key={p.dataKey} direction="row" alignItems="center" spacing={1} sx={{ mt: 0.25 }}>
          <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: p.color }} />
          <Typography variant="body2" sx={{ flex: 1 }}>{p.name}</Typography>
          <Typography variant="body2" fontWeight={700}>{formatter ? formatter(p.value, p.dataKey) : p.value}</Typography>
        </Stack>
      ))}
    </Box>
  );
};
ChartTooltip.propTypes = { active: PropTypes.bool, payload: PropTypes.array, label: PropTypes.any, formatter: PropTypes.func, labelFormatter: PropTypes.func };

export const PageHeader = ({ title, subtitle, actions }) => (
  <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems={{ xs: "stretch", md: "flex-end" }} justifyContent="space-between" sx={{ mb: 2.5 }}>
    <Box>
      <Typography variant="h4" sx={{ fontSize: { xs: 24, sm: 30 } }}>{title}</Typography>
      {subtitle && <Typography color="text.secondary" sx={{ mt: 0.25 }}>{subtitle}</Typography>}
    </Box>
    {actions}
  </Stack>
);
PageHeader.propTypes = { title: PropTypes.node, subtitle: PropTypes.node, actions: PropTypes.node };
