import { useState } from "react";
import { LuSave, LuSun, LuMoon, LuBell } from "react-icons/lu";
import toast from "react-hot-toast";
import api from "../../utils/axiosinstance";
import { API_PATHS as P } from "../../utils/apiPaths";
import { errorMessage, uploadPhoto } from "../../utils/services";
import { roleLabel } from "../../utils/roles";
import { useAuth } from "../../context/AuthContext";
import { readPreferences } from "../../utils/taskUtils";
import { validateEmail } from "../../utils/helper";
import { PageHeader } from "../../components/workspace/UI";
import ProfilePhotoSelector from "../../components/Inputs/ProfilePhotoSelector";

export default function Settings() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user.name || "");
  const [email, setEmail] = useState(user.email || "");
  const [password, setPassword] = useState("");
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [prefs, setPrefs] = useState(() => readPreferences(user._id));
  function changePrefs(key, value) {
    const next = {...prefs, [key]: value};
    setPrefs(next); localStorage.setItem(`task-manager-preferences-${user._id}`, JSON.stringify(next));
    window.dispatchEvent(new Event("preferences-changed"));
  }
  async function save(e) {
    e.preventDefault(); setError("");
    if (!name.trim() || !validateEmail(email.trim())) { setError("Enter your name and a valid email."); return; }
    if (password && password.length < 8) { setError("The new password must be at least 8 characters."); return; }
    if (photo && (!["image/jpeg","image/png","image/webp"].includes(photo.type) || photo.size > 2*1024*1024)) { setError("Choose a JPG, PNG or WEBP image up to 2 MB."); return; }
    setBusy(true);
    try {
      const body = { name: name.trim(), email: email.trim(), ...(password ? {password} : {}) };
      if (photo) body.profileImageUrl = await uploadPhoto(photo);
      const {data} = await api.put(P.AUTH.UPDATE_PROFILE, body);
      setUser(data.user); setPassword(""); setPhoto(null); toast.success("Profile updated");
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }
  return <><PageHeader title="Settings" subtitle="Manage your account and personalize your workspace." />
    <div className="settings-grid"><form className="surface form-panel" onSubmit={save}><h2>Profile information</h2><div className="profile-edit"><ProfilePhotoSelector onSelect={setPhoto} currentImage={user.profileImageUrl}/><div><strong>Profile photo</strong><p className="muted small">JPG, PNG or WEBP. Maximum 2 MB.</p></div></div>
      <label className="form-field">Full name<input value={name} required onChange={e => setName(e.target.value)} /></label>
      <label className="form-field">Email address<input type="email" value={email} required onChange={e => setEmail(e.target.value)} /></label>
      <label className="form-field">New password<input type="password" autoComplete="new-password" value={password} placeholder="Leave blank to keep current password" onChange={e => setPassword(e.target.value)} /></label>
      <label className="form-field">Account role<input value={roleLabel(user.role)} readOnly /></label>
      {error && <p className="form-error" role="alert">{error}</p>}<button className="btn primary" disabled={busy}><LuSave />{busy ? "Saving…" : "Save profile"}</button>
    </form>
    <section className="surface form-panel"><h2>Preferences</h2><p className="muted small">These preferences are saved on this browser.</p><hr className="soft-divider"/>
      <div className="preference-row"><div><strong>Appearance</strong><p className="muted small">Choose your color theme.</p></div><div className="segmented"><button type="button" aria-pressed={prefs.theme === "light"} className={prefs.theme === "light" ? "active" : ""} onClick={() => changePrefs("theme","light")}><LuSun/> Light</button><button type="button" aria-pressed={prefs.theme === "dark"} className={prefs.theme === "dark" ? "active" : ""} onClick={() => changePrefs("theme","dark")}><LuMoon/> Dark</button></div></div>
      <hr className="soft-divider" /><div className="preference-row"><div><strong>Card density</strong><p className="muted small">Adjust the task card spacing.</p></div><select aria-label="Card density" value={prefs.density} onChange={e => changePrefs("density",e.target.value)}><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></div><hr className="soft-divider" />
      <label className="preference-row"><div><strong><LuBell /> Deadline reminders</strong><p className="muted small">Show upcoming and overdue tasks.</p></div><input type="checkbox" checked={prefs.alerts} onChange={e => changePrefs("alerts",e.target.checked)} /></label>
    </section></div>
  </>;
}
