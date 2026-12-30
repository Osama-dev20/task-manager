import { useState } from "react";
import { LuDownload, LuTrash2, LuMail, LuUsersRound } from "react-icons/lu";
import toast from "react-hot-toast";
import api from "../../utils/axiosinstance";
import { API_PATHS as P } from "../../utils/apiPaths";
import { downloadReport, errorMessage } from "../../utils/services";
import useResource from "../../hooks/useResource";
import { Avatar, Empty, PageHeader, ResourceState, SearchField } from "../../components/workspace/UI";

export default function ManageUsers() {
  const resource = useResource(P.USERS.GET_ALL_USERS);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const members = (resource.data || []).filter(u => `${u.name} ${u.email}`.toLowerCase().includes(query.toLowerCase()));
  async function remove() {
    setBusy(true);
    try { await api.delete(P.USERS.DELETE_USER(selected._id)); toast.success("Member removed"); setSelected(null); resource.refresh(); }
    catch (err) { toast.error(errorMessage(err)); }
    finally { setBusy(false); }
  }
  async function exportUsers() {
    setExporting(true);
    try { await downloadReport("users"); toast.success("Report downloaded"); }
    catch { toast.error("Could not download the report."); }
    finally { setExporting(false); }
  }
  return <><PageHeader title="Team members" subtitle="View your team and their current task workload."><button className="btn secondary" disabled={exporting} onClick={exportUsers}><LuDownload /> {exporting ? "Downloading…" : "Export Excel"}</button></PageHeader>
    <ResourceState resource={resource}><div className="surface member-toolbar"><strong>{members.length} members</strong><SearchField placeholder="Search members…" value={query} onChange={setQuery} /></div>
      {members.length ? <div className="member-grid">{members.map(u => <section className="surface member-card" key={u._id}><div className="member-card-top"><Avatar user={u} size={52} /><div><h3>{u.name}</h3><span className="muted small"><LuMail /> {u.email}</span></div><button className="icon-btn danger-text" onClick={() => setSelected(u)} title={`Remove ${u.name}`}><LuTrash2 /></button></div><div className="member-stats">{[["Pending", u.pendingTasks, "pending"], ["In progress", u.inProgressTasks, "in-progress"], ["Completed", u.completedTasks, "completed"]].map(([label, count, color]) => <div key={label} className={color}><strong>{count || 0}</strong><span>{label}</span></div>)}</div></section>)}</div> : <div className="surface"><Empty icon={LuUsersRound} title="No members found" message={query ? "Try another name or email." : "New member accounts will appear here when they register."} /></div>}
    </ResourceState>
    {selected && <div className="modal-backdrop" onClick={() => !busy && setSelected(null)}><section className="surface modal" role="dialog" aria-modal="true" aria-labelledby="remove-member" onClick={e => e.stopPropagation()}><h2 id="remove-member">Remove {selected.name}?</h2><p>The account will be deleted and unassigned from tasks. This cannot be undone.</p><div className="heading-actions"><button className="btn secondary" disabled={busy} onClick={() => setSelected(null)}>Cancel</button><button className="btn danger solid" disabled={busy} onClick={remove}>{busy ? "Removing…" : "Remove member"}</button></div></section></div>}
  </>;
}
