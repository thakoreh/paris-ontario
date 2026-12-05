import type { ReactNode } from "react";

export function PageIntro({
  section,
  title,
  children,
  action,
}: {
  section: string;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="page-intro-banner">
      <div>
        <p className="section-kicker">
          Paris Pulse <span aria-hidden="true">/</span> {section}
        </p>
        <h1>{title}</h1>
        {children && <p className="intro-summary">{children}</p>}
      </div>
      {action && <div className="intro-actions">{action}</div>}
    </header>
  );
}
