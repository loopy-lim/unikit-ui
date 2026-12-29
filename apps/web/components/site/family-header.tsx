import Link from 'next/link';
import { useRef, type ReactNode } from 'react';
import { ArrowUpRight, Menu } from 'lucide-react';

export type FamilyNavLink = {
  href: string;
  label: string;
  external?: boolean;
  active?: boolean;
};

type Props = {
  brand: ReactNode;
  links: FamilyNavLink[];
  github: string;
  children: ReactNode;
  mobileTools?: ReactNode;
  labels?: { mainLabel: string; menu: string; skip: string };
};

function NavItem({
  item,
  onClick,
}: {
  item: FamilyNavLink;
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  if (item.external) {
    return (
      <a
        href={item.href}
        target="_blank"
        rel="noreferrer"
        onClick={onClick}
      >
        <span>{item.label}</span>
        <ArrowUpRight size={13} aria-hidden />
      </a>
    );
  }
  if (item.href.startsWith('#')) {
    return (
      <a
        href={item.href}
        aria-current={item.active ? 'page' : undefined}
        onClick={onClick}
      >
        {item.label}
      </a>
    );
  }
  return (
    <Link
      href={item.href}
      aria-current={item.active ? 'page' : undefined}
      onClick={onClick}
    >
      {item.label}
    </Link>
  );
}

export function FamilyHeader({
  brand,
  links,
  github,
  children,
  mobileTools,
  labels = { mainLabel: '주요 메뉴', menu: '모바일 메뉴', skip: '본문 바로 가기' },
}: Props) {
  const menu = useRef<HTMLDetailsElement>(null);

  const handleMobileClick = (href: string) => (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!menu.current) return;
    menu.current.open = false;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      menu.current.querySelector('summary')?.focus();
    } else if (href.startsWith('#')) {
      requestAnimationFrame(() => {
        const heading = document.querySelector<HTMLElement>(`${href} h2`);
        if (heading) {
          heading.tabIndex = -1;
          heading.focus({ preventScroll: true });
        }
      });
    }
  };

  return (
    <header className="family-header">
      <a className="family-skip" href="#main-content">
        {labels.skip}
      </a>
      <div className="family-bar">
        {brand}
        <nav aria-label={labels.mainLabel} className="family-links">
          {links.map((item) => (
            <NavItem key={item.href} item={item} />
          ))}
        </nav>
        <div className="family-tools">
          {children}
          <details
            ref={menu}
            className="mobile-nav"
            onKeyDown={(event) => {
              if (event.key === 'Escape' && menu.current?.open) {
                menu.current.open = false;
                menu.current.querySelector('summary')?.focus();
              }
            }}
          >
            <summary aria-label={labels.menu}>
              <Menu size={17} aria-hidden />
            </summary>
            <nav aria-label={labels.menu}>
              {links.map((item) => (
                <NavItem
                  key={item.href}
                  item={item}
                  onClick={handleMobileClick(item.href)}
                />
              ))}
              <a
                href={github}
                target="_blank"
                rel="noreferrer"
                onClick={handleMobileClick(github)}
              >
                <span>GitHub</span>
                <ArrowUpRight size={14} aria-hidden />
              </a>
              {mobileTools ? <div className="family-mobile-tools">{mobileTools}</div> : null}
            </nav>
          </details>
          <a className="family-github" href={github} target="_blank" rel="noreferrer">
            GitHub <ArrowUpRight size={15} aria-hidden />
          </a>
        </div>
      </div>
    </header>
  );
}
