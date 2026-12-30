import { useState } from "react";
import { Link } from "react-router-dom";
import { LuChevronLeft, LuChevronRight, LuCalendarDays } from "react-icons/lu";
import { useAuth } from "../../context/AuthContext";
import { API_PATHS as P } from "../../utils/apiPaths";
import { dateKey, formatDate, STATUS_COLORS, taskUrl, todayKey } from "../../utils/taskUtils";
import useResource from "../../hooks/useResource";
import { Badge, Empty, PageHeader, ResourceState } from "../../components/workspace/UI";

export default function Calendar() {
  const { user } = useAuth();
  const resource = useResource(P.TASKS.GET_ALL_TASKS);
  const [month, setMonth] = useState(() => { const now = new Date(); return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)); });
  const [selected, setSelected] = useState(todayKey);
  const year = month.getUTCFullYear(), m = month.getUTCMonth();
  const first = new Date(Date.UTC(year, m, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
  const calendarDays = Array.from({length: Math.ceil((first + days) / 7) * 7}, (_, i) => new Date(Date.UTC(year, m, i - first + 1)));
  const tasks = resource.data?.tasks || [];
  const forDay = key => tasks.filter(t => dateKey(t.dueDate) === key);
  function shift(amount) {
    const next = new Date(Date.UTC(year, m + amount, 1));
    setMonth(next); setSelected(dateKey(next));
  }
  return <><PageHeader title="Calendar" subtitle="See task deadlines at a glance." />
    <ResourceState resource={resource}><div className="calendar-layout">
      <section className="surface calendar-panel"><div className="section-head"><h2>{month.toLocaleDateString("en", { month: "long", year: "numeric", timeZone: "UTC" })}</h2><div className="heading-actions"><button className="icon-btn" aria-label="Previous month" onClick={() => shift(-1)}><LuChevronLeft /></button><button className="btn secondary" onClick={() => { const d = new Date(); setMonth(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1))); setSelected(todayKey()); }}>Today</button><button className="icon-btn" aria-label="Next month" onClick={() => shift(1)}><LuChevronRight /></button></div></div>
      <div className="calendar-grid">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => <div key={d} className="day-name">{d}</div>)}{calendarDays.map(d => {const key = dateKey(d), items = forDay(key); return <button key={key} className={`calendar-day ${d.getUTCMonth() !== m ? "outside" : ""} ${selected === key ? "selected" : ""}`} onClick={() => setSelected(key)} aria-label={`${formatDate(key)}, ${items.length} tasks`} aria-pressed={selected === key}><span className={key === todayKey() ? "today-number" : ""}>{d.getUTCDate()}</span>{items.slice(0, 2).map(t => <span className="day-task" key={t._id} style={{"--accent": STATUS_COLORS[t.status]}}>{t.title}</span>)}{items.length > 2 && <small>+{items.length - 2} more</small>}</button>;})}</div></section>
      <section className="surface calendar-agenda"><h2>{formatDate(selected)}</h2><p className="muted small">{forDay(selected).length} deadlines</p>{forDay(selected).length ? forDay(selected).map(t => <Link className="agenda-item" key={t._id} to={taskUrl(user.role, t._id)}><strong>{t.title}</strong><Badge value={t.status} /><span className="muted small">{t.priority} priority</span></Link>) : <Empty title="No deadlines" icon={LuCalendarDays} message="Select another day to explore tasks." />}</section>
    </div></ResourceState>
  </>;
}
