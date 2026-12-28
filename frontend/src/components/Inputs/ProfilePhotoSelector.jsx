import { useState } from "react";
import { LuUser, LuUpload } from "react-icons/lu";

export default function ProfilePhotoSelector({ onSelect }) {
  const [preview, setPreview] = useState(null);

  const handleChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    onSelect(file);
  };

  return (
    <label className="photo">
      {preview ? <img src={preview} alt="Profile" /> : <LuUser />}
      <span className="photo-icon">
        <LuUpload />
      </span>
      <input type="file" accept="image/*" onChange={handleChange} />
    </label>
  );
}
