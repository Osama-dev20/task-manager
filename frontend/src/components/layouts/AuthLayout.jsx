
import "./auth.css";
import photo2 from "../../assets/images/img1.png";

export default function AuthLayout({ children }) {
  return (
    <div className="auth">

      <main className="auth-main">

        <header className="auth-header">
          <div className="auth-brand">
            <span>Task Manager</span>
          </div>
          <span className="auth-header-text">
            Manage smarter.
          </span>
        </header>

        <section className="auth-content">
          {children}
        </section>

        <footer className="auth-footer">
          © 2026 Task Manager. All rights reserved.
        </footer>

      </main>

      <aside className="auth-side">
        <img src={photo2} alt="Workspace" />

        <div className="auth-overlay">
          <div className="auth-side-content">
            <span className="auth-tag">
              WORK SMARTER
            </span>

            <h1>
              Organize your work.
              <br />
              Achieve more.
            </h1>

            <p>
              Stay focused, manage your tasks,
              and bring your team's productivity
              to the next level.
            </p>

            <div className="auth-dots">
              <span />
              <span />
              <span />
            </div>
          </div>
        </div>
      </aside>

    </div>
  );
}
