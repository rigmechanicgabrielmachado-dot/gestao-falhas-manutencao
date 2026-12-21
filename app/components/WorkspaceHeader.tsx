'use client';

import Link from 'next/link';
import Image from 'next/image';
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
    <span className="brand-mark">
      <Image src="/constellation.jpg" alt="Constellation" width={547} height={365} unoptimized />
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
