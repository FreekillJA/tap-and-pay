import './shell.css';

export function Shell(props: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="shell">
      <header className="shell__header">
        <div className="shell__brand">
          <div className="shell__logo">T</div>
          <div className="shell__titles">
            <div className="shell__title">{props.title}</div>
            {props.subtitle && <div className="shell__subtitle">{props.subtitle}</div>}
          </div>
        </div>

        <div className="shell__right">
          <span className="shell__badge">Tap & Pay</span>
        </div>
      </header>

      <main className="shell__main">{props.children}</main>
    </div>
  );
}
