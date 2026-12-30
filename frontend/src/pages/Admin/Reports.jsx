import { useState } from "react";
import { LuFileSpreadsheet, LuDownload, LuClipboardList, LuUsersRound } from "react-icons/lu";
import toast from "react-hot-toast";
import { API_PATHS as P } from "../../utils/apiPaths";
import { downloadReport } from "../../utils/services";
import useResource from "../../hooks/useResource";
import { PageHeader, ResourceState } from "../../components/workspace/UI";

export default function Reports() {
  const resource = useResource(P.TASKS.GET_DASHBOARD_DATA);
  const members = useResource(P.USERS.GET_ALL_USERS);
  const [busy, setBusy] = useState("");
  async function run(type) {
    setBusy(type);
    try { await downloadReport(type); toast.success("Report downloaded"); }
    catch { toast.error("Unable to download the report."); }
    finally { setBusy(""); }
  }
  return <><PageHeader title="Reports" subtitle="Export actual workspace data as Excel spreadsheets." />
    <div className="report-grid">{[
      {type:"tasks", name:"Task report", message:"Task names, status, priority, completion, due dates and assigned members.", icon:LuClipboardList, resource, count:resource.data?.total, unit:"tasks"},
      {type:"users", name:"Team workload report", message:"Member names, email addresses and task counts grouped by status.", icon:LuUsersRound, resource:members, count:members.data?.length, unit:"members"}
    ].map(item => <section className="surface report-card" key={item.type}><span className="report-icon"><item.icon /></span><h2>{item.name}</h2><p>{item.message}</p><ResourceState resource={item.resource}><span className="muted small">{item.count ?? 0} {item.unit} included</span></ResourceState><div className="report-foot"><span className="file-type"><LuFileSpreadsheet /> .XLSX</span><button className="btn primary" onClick={() => run(item.type)} disabled={Boolean(busy)}><LuDownload /> {busy === item.type ? "Downloading…" : "Download report"}</button></div></section>)}</div>
  </>;
}
