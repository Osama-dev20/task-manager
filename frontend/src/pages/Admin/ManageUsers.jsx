import { useState } from "react";
import { LuDownload, LuTrash2, LuMail, LuUsersRound, LuShieldCheck } from "react-icons/lu";
import toast from "react-hot-toast";
import api from "../../utils/axiosinstance";
import { API_PATHS as P } from "../../utils/apiPaths";
import { downloadReport, errorMessage } from "../../utils/services";
import useResource from "../../hooks/useResource";
import { useAuth } from "../../context/AuthContext";
import { canManageAccounts, roleLabel } from "../../utils/roles";
import { Avatar, Empty, PageHeader, ResourceState, SearchField } from "../../components/workspace/UI";

export default function ManageUsers() {
  const { user } = useAuth();
  const admin = canManageAccounts(user.role);
  const resource = useResource(P.USERS.GET_ALL_USERS);
  const [query, setQuery] = useState("");
  const [action, setAction] = useState(null);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const members = (resource.data || []).filter(u => `${u.name} ${u.email} ${roleLabel(u.role)}`.toLowerCase().includes(query.toLowerCase()));

  async function confirm() {
    setBusy(true);
    try {
      if (action.type === "remove") {
        await api.delete(P.USERS.DELETE_USER(action.user._id));
        toast.success("Team member removed");
      } else {
        await api.put(P.USERS.UPDATE_ROLE(action.user._id), { role: action.role });
        toast.success(`${action.user.name} is now a ${roleLabel(action.role)}`);
      }
      setAction(null);
      resource.refresh();
    } catch (err) { toast.error(errorMessage(err)); }
    finally { setBusy(false); }
  }
  async function exportUsers() {
    setExporting(true);
    try { await downloadReport("users"); toast.success("Report downloaded"); }
    catch { toast.error("Could not download the report."); }
    finally { setExporting(false); }
  }
  return <>
    <PageHeader title="Team members" subtitle={admin ? "View team workload and manage account roles." : "View your team and their current task workload."}>
      {admin && <button className="btn secondary" disabled={exporting} onClick={exportUsers}><LuDownload /> {exporting ? "Downloading…" : "Export Excel"}</button>}
    </PageHeader>
    <ResourceState resource={resource}>
      <div className="surface member-toolbar"><strong>{members.length} members</strong><SearchField placeholder="Search members…" value={query} onChange={setQuery} /></div>
      {members.length ? <div className="member-grid">
        {members.map(u => <section className="surface member-card" key={u._id}>
          <div className="member-card-top">
            <Avatar user={u} size={52} />
            <div>
              <h3>{u.name}</h3>
              <span className="muted small"><LuMail /> {u.email}</span>
              <span className={`role-pill role-${u.role || "member"} member-role`}>{roleLabel(u.role)}</span>
            </div>
            {admin && <button className="icon-btn danger-text" onClick={() => setAction({ type: "remove", user: u })} title={`Remove ${u.name}`} aria-label={`Remove ${u.name}`}><LuTrash2 /></button>}
          </div>
          <div className="member-stats">
            {[["Pending", u.pendingTasks, "pending"], ["In progress", u.inProgressTasks, "in-progress"], ["Completed", u.completedTasks, "completed"]].map(([label, count, color]) => <div key={label} className={color}><strong>{count || 0}</strong><span>{label}</span></div>)}
          </div>
          {admin && <div className="member-role-actions">
            <button className="btn secondary full" onClick={() => setAction({ type: "role", user: u, role: u.role === "manager" ? "member" : "manager" })} aria-label={`${u.role === "manager" ? "Make member" : "Make manager"}: ${u.name}`}>
              <LuShieldCheck /> {u.role === "manager" ? "Make member" : "Make manager"}
            </button>
          </div>}
        </section>)}
      </div> : <div className="surface"><Empty icon={LuUsersRound} title="No members found" message={query ? "Try another name, email or role." : "New accounts will appear here when members register."} /></div>}
    </ResourceState>
    {action && <div className="modal-backdrop" onClick={() => !busy && setAction(null)}>
      <section className="surface modal" role="dialog" aria-modal="true" aria-labelledby="member-action-title" onClick={e => e.stopPropagation()}>
        <h2 id="member-action-title">{action.type === "remove" ? `Remove ${action.user.name}?` : `Make ${action.user.name} a ${roleLabel(action.role)}?`}</h2>
        <p>{action.type === "remove" ? "The account will be deleted and unassigned from tasks. This cannot be undone." : action.role === "manager" ? "Managers can view, create, assign and edit all tasks and export task reports. They cannot delete tasks, remove accounts, or change roles." : "This account will return to member permissions and see only tasks assigned to it."}</p>
        <div className="heading-actions">
          <button className="btn secondary" disabled={busy} onClick={() => setAction(null)}>Cancel</button>
          <button className={`btn ${action.type === "remove" ? "danger solid" : "primary"}`} disabled={busy} onClick={confirm}>{busy ? "Saving…" : action.type === "remove" ? "Remove member" : "Confirm role change"}</button>
        </div>
      </section>
    </div>}
  </>;
}
