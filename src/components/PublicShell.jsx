import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

export default function PublicShell({ children }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-sidebar">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-5">
          <Link to="/" className="flex items-center gap-2 text-white">
            <ShieldAlert className="h-4 w-4 text-sidebar-primary" />
            <span className="font-display text-[16px]">Venus Shield</span>
          </Link>
          <nav className="flex gap-5 text-[13px] text-white/70">
            <Link to="/about" className="hover:text-white">About</Link>
            <Link to="/contact" className="hover:text-white">Contact</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-12">{children}</main>
    </div>
  );
}