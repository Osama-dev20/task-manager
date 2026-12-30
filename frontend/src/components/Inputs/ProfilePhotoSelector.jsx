import { useEffect, useState } from "react";
import { LuUser, LuUpload } from "react-icons/lu";

export default function ProfilePhotoSelector({ onSelect, currentImage }) {
  const [preview, setPreview] = useState(null);
  useEffect(() => {
    if (preview) return () => URL.revokeObjectURL(preview);
  }, [preview]);
  return (
    <label className="photo" title="Choose a profile photo">
      {preview || currentImage ? <img src={preview || currentImage} alt="Profile" /> : <LuUser />}
      <span className="photo-icon"><LuUpload /></span>
      <input aria-label="Profile photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={e => {
        const selected = e.target.files[0];
        if (selected) { setPreview(URL.createObjectURL(selected)); onSelect(selected); }
      }} />
    </label>
  );
}
