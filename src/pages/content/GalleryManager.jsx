import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert, Autocomplete, Box, Button, Card, CardActions, CardMedia, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  IconButton, LinearProgress, MenuItem, Pagination, Stack, Switch, TextField, Tooltip, Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import { MdCloudUpload, MdDeleteOutline, MdEdit } from "react-icons/md";
import { toast } from "react-hot-toast";
import api, { errorMessage } from "../../utils/api";
import { mediaUrl, uploadImages } from "../../utils/media";
import { PageHeader } from "../../components/ui/DashboardKit";

const PAGE = 48;
const DEFAULT_CATEGORIES = ["Temple", "Darshan", "Puja", "Hawan", "Prasad", "Festival", "Seva", "Acharya"];

const GalleryManager = () => {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [upload, setUpload] = useState({ title: "Mangal Grah Mandir", category: "Temple" });
  const [progress, setProgress] = useState(null); // "3 / 10"
  const [drag, setDrag] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const input = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await api.get("content/gallery/admin", { params: { page, limit: PAGE, category } });
      setItems(r.data.data);
      setTotal(r.data.pagination.total);
    } catch (err) {
      setError(errorMessage(err, "Could not load the gallery"));
    } finally {
      setLoading(false);
    }
  }, [page, category]);
  useEffect(() => { load(); }, [load]);

  const categories = useMemo(() => [...new Set([...DEFAULT_CATEGORIES, ...items.map((i) => i.category).filter(Boolean)])], [items]);

  // Upload in small batches so a big selection shows progress and never times out
  const addFiles = async (fileList) => {
    const files = [...fileList].filter((f) => f.type.startsWith("image/"));
    const tooBig = files.filter((f) => f.size > 15 * 1024 * 1024);
    if (tooBig.length) toast.error(`${tooBig.length} photo(s) over 15 MB were skipped`);
    const ok = files.filter((f) => f.size <= 15 * 1024 * 1024);
    if (!ok.length) return;
    try {
      const saved = [];
      for (let i = 0; i < ok.length; i += 4) {
        setProgress(`${i} / ${ok.length}`);
        saved.push(...(await uploadImages(ok.slice(i, i + 4))));
      }
      setProgress(`${ok.length} / ${ok.length}`);
      await api.post("content/gallery/bulk", { items: saved.map((s) => ({ image: s.id, title: upload.title, category: upload.category })) });
      toast.success(`${saved.length} photo${saved.length > 1 ? "s" : ""} added to the gallery`);
      setPage(1);
      load();
    } catch (err) {
      toast.error(errorMessage(err, "Upload failed"));
    } finally {
      setProgress(null);
    }
  };

  const update = async (item, changes, msg = "Saved") => {
    try {
      await api.put(`content/gallery/${item._id}`, changes);
      toast.success(msg);
      load();
      return true;
    } catch (err) {
      toast.error(errorMessage(err));
      return false;
    }
  };

  const remove = async () => {
    try {
      await api.delete(`content/gallery/${confirm._id}`);
      toast.success("Photo deleted");
      setConfirm(null);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <Box>
      <PageHeader title="Gallery" subtitle="Photos on the Gallery page and the home page slider. Uploads are compressed automatically." />

      {/* Upload */}
      <Card sx={{ mb: 2, p: 2.5 }}>
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", md: "1fr 1.2fr" }, alignItems: "stretch" }}>
          <Box
            onClick={() => !progress && input.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); if (!progress) addFiles(e.dataTransfer.files); }}
            sx={{
              p: 3, borderRadius: 3, textAlign: "center", cursor: progress ? "wait" : "pointer", border: "2px dashed",
              borderColor: drag ? "primary.main" : "divider", bgcolor: drag ? alpha("#991b1b", 0.06) : alpha("#991b1b", 0.02), transition: ".2s",
            }}
          >
            <MdCloudUpload size={40} color="#991b1b" />
            <Typography fontWeight={700} sx={{ mt: 1 }}>{progress ? `Uploading ${progress}…` : "Drop photos here or click to choose"}</Typography>
            <Typography variant="caption" color="text.secondary">Select many at once · JPG, PNG, WebP · up to 15 MB each</Typography>
            {progress && <LinearProgress sx={{ mt: 2 }} />}
          </Box>
          <Stack spacing={2} justifyContent="center">
            <Typography variant="subtitle2">New photos will be added with:</Typography>
            <TextField label="Title" value={upload.title} onChange={(e) => setUpload((u) => ({ ...u, title: e.target.value }))} />
            <Autocomplete freeSolo options={categories} value={upload.category} onInputChange={(_, v) => setUpload((u) => ({ ...u, category: v }))}
              renderInput={(p) => <TextField {...p} label="Category" helperText="Pick or type a new one" />} />
          </Stack>
        </Box>
        <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
      </Card>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems={{ sm: "center" }} justifyContent="space-between" sx={{ mb: 2 }}>
        <Typography fontWeight={700}>{total} photo{total === 1 ? "" : "s"}</Typography>
        <TextField select label="Category" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} sx={{ minWidth: 200, bgcolor: "background.paper" }}>
          <MenuItem value="">All categories</MenuItem>
          {categories.map((c) => <MenuItem key={c} value={c}>{c}</MenuItem>)}
        </TextField>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading && <LinearProgress sx={{ mb: 2 }} />}

      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(3, 1fr)", lg: "repeat(4, 1fr)", xl: "repeat(6, 1fr)" } }}>
        {items.map((it) => (
          <Card key={it._id} sx={{ opacity: it.isActive === false ? 0.5 : 1, transition: ".2s", "&:hover": { boxShadow: 6 } }}>
            <CardMedia component="img" image={mediaUrl(it.image, true)} alt={it.title} loading="lazy" sx={{ aspectRatio: "4 / 3", objectFit: "cover", bgcolor: alpha("#991b1b", 0.05) }} />
            <Box sx={{ px: 1.5, pt: 1 }}>
              <Typography variant="body2" fontWeight={700} noWrap>{it.title}</Typography>
              <Chip size="small" label={it.category} sx={{ mt: 0.5 }} />
            </Box>
            <CardActions sx={{ justifyContent: "space-between", px: 1 }}>
              <Tooltip title={it.isActive === false ? "Hidden — click to show" : "Visible — click to hide"}>
                <Switch size="small" checked={it.isActive !== false} onChange={() => update(it, { isActive: it.isActive === false }, it.isActive === false ? "Shown on website" : "Hidden")} />
              </Tooltip>
              <Box>
                <IconButton size="small" onClick={() => setEditing({ ...it })}><MdEdit /></IconButton>
                <IconButton size="small" color="error" onClick={() => setConfirm(it)}><MdDeleteOutline /></IconButton>
              </Box>
            </CardActions>
          </Card>
        ))}
      </Box>
      {!loading && !items.length && <Alert severity="info">No photos yet. Upload some above.</Alert>}
      {total > PAGE && (
        <Stack alignItems="center" sx={{ mt: 3 }}>
          <Pagination count={Math.ceil(total / PAGE)} page={page} onChange={(_, p) => setPage(p)} color="primary" />
        </Stack>
      )}

      <Dialog open={!!editing} onClose={() => setEditing(null)} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: 4 } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>Edit photo</DialogTitle>
        {editing && (
          <DialogContent>
            <Box component="img" src={mediaUrl(editing.image)} alt="" sx={{ width: "100%", borderRadius: 3, mb: 2, maxHeight: 320, objectFit: "contain", bgcolor: "#111" }} />
            <Stack spacing={2}>
              <TextField label="Title" value={editing.title} onChange={(e) => setEditing((x) => ({ ...x, title: e.target.value }))} />
              <Autocomplete freeSolo options={categories} value={editing.category} onInputChange={(_, v) => setEditing((x) => ({ ...x, category: v }))} renderInput={(p) => <TextField {...p} label="Category" />} />
              <TextField type="number" label="Display order" value={editing.order} onChange={(e) => setEditing((x) => ({ ...x, order: Number(e.target.value) }))} helperText="Smaller numbers appear first" />
            </Stack>
          </DialogContent>
        )}
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setEditing(null)}>Cancel</Button>
          <Button variant="contained" onClick={async () => { if (await update(editing, { title: editing.title, category: editing.category, order: editing.order })) setEditing(null); }}>Save</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!confirm} onClose={() => setConfirm(null)} PaperProps={{ sx: { borderRadius: 4 } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>Delete this photo?</DialogTitle>
        <DialogContent><Typography>It will be removed from the website and deleted permanently.</Typography></DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setConfirm(null)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={remove}>Delete</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default GalleryManager;
