'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  { href: '/', label: 'Ocorrências' },
  { href: '/nova-falha', label: 'Registrar' },
  { href: '/supervisor', label: 'Supervisão' },
  { href: '/supervisor/dashboard', label: 'Indicadores' },
  { href: '/supervisor/relatorio', label: 'Relatórios' },
];

export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 40 40" fill="none">
        <path d="M20 4 34 12v16l-14 8L6 28V12L20 4Z" stroke="currentColor" strokeWidth="2.4" />
        <path d="M10 22h7l3-9 4 14 3-8h4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export default function WorkspaceHeader() {
  const pathname = usePathname();
  const acesso = pathname === '/login' || pathname === '/cadastro';

  return (
    <header className="workspace-header print:hidden">
      <div className="workspace-header-inner">
        <Link href="/" className="workspace-brand" aria-label="Gestão da Manutenção, início">
          <BrandMark />
          <span>
            <strong>Gestão da Manutenção</strong>
            <small>Inteligência de manutenção</small>
          </span>
        </Link>
        {!acesso && (
          <nav className="workspace-nav" aria-label="Navegação principal">
            {links.map(({ href, label }) => (
              <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined}>
                {label}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}
