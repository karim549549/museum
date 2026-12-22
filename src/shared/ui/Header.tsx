import type { ReactNode } from 'react';

export function Header({
  title,
  actions,
  overlay = false,
  hidden = false,
  home = '/',
}: {
  title: string;
  actions?: ReactNode;
  overlay?: boolean;
  hidden?: boolean;
  home?: string;
}) {
  return (
    <header className={`header ${overlay ? 'header--overlay' : ''} ${hidden ? 'is-hidden' : ''}`}>
      <a className="header__name" href={home}>
        {title}
      </a>
      <span className="badge" title="This is a preview for client review">
        Preview
      </span>
      <nav className="header__actions" aria-label="Main">
        {actions}
      </nav>
    </header>
  );
}
