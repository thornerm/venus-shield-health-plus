import { Link } from 'react-router-dom';
import VenusLogo from '@/components/brand/VenusLogo';

export default function PublicShell({ children }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-sidebar">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-5">
          <Link to="/"><VenusLogo onDark /></Link>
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