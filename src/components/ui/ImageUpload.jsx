import { useRef, useState } from "react";
import PropTypes from "prop-types";
import { Box, Button, CircularProgress, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import { MdDeleteOutline, MdOutlineAddPhotoAlternate } from "react-icons/md";
import { toast } from "react-hot-toast";
import { errorMessage } from "../../utils/api";
import { mediaUrl, uploadImages } from "../../utils/media";


const ImageUpload = ({ value, onChange, label = "Image", helper = "JPG, PNG or WebP · up to 15 MB · resized automatically" }) => {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);

  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) return toast.error("Image must be under 15 MB");
    setBusy(true);
    try {
      const [saved] = await uploadImages([file]);
      onChange(saved.id);
    } catch (err) {
      toast.error(errorMessage(err, "Upload failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box>
      <Typography variant="subtitle2" sx={{ mb: 1 }}>{label}</Typography>
      <Stack direction="row" spacing={2} alignItems="center">
        <Box
          onClick={() => !busy && input.current?.click()}
          sx={{
            width: 160, height: 110, borderRadius: 3, overflow: "hidden", flexShrink: 0, cursor: "pointer", position: "relative",
            border: "2px dashed", borderColor: value ? "transparent" : "divider", bgcolor: alpha("#991b1b", 0.04),
            display: "grid", placeItems: "center", "&:hover": { borderColor: "primary.main" },
          }}
        >
          {value ? <Box component="img" src={mediaUrl(value, true)} alt="" sx={{ width: "100%", height: "100%", objectFit: "cover" }} />
            : <MdOutlineAddPhotoAlternate size={30} color="#991b1b" />}
          {busy && <Box sx={{ position: "absolute", inset: 0, bgcolor: alpha("#fff", 0.7), display: "grid", placeItems: "center" }}><CircularProgress size={26} /></Box>}
        </Box>
        <Stack spacing={1}>
          <Button variant="outlined" size="small" onClick={() => input.current?.click()} disabled={busy}>{value ? "Replace image" : "Upload image"}</Button>
          {value && (
            <Tooltip title="Remove image">
              <IconButton size="small" color="error" onClick={() => onChange(null)} sx={{ alignSelf: "flex-start" }}><MdDeleteOutline /></IconButton>
            </Tooltip>
          )}
          <Typography variant="caption" color="text.secondary">{helper}</Typography>
        </Stack>
      </Stack>
      <input ref={input} type="file" accept="image/*" hidden onChange={pick} />
    </Box>
  );
};

ImageUpload.propTypes = { value: PropTypes.string, onChange: PropTypes.func.isRequired, label: PropTypes.string, helper: PropTypes.string };

export default ImageUpload;
