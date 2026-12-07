import { useState } from 'react';
import { Github, Menu, Palette, X } from 'lucide-react';
import { GITHUB_REPO_URL } from '../data/researchContent';
import type { ThemeId } from '../types/memory';

interface NavbarProps {
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
  apiOnline: boolean;
  demoMode: boolean;
}

const NAV_LINKS = [
  { label: 'Overview', href: '#overview' },
  { label: 'Features', href: '#features' },
  { label: 'Architecture', href: '#architecture' },
  { label: 'Live Demo', href: '#live-demo' },
  { label: 'Research', href: '#research' },
  { label: 'Experiments', href: '#experiments' },
  { label: 'Documentation', href: '#documentation' },
];

const THEMES: Array<{ id: ThemeId; label: string; dot: string }> = [
  { id: 'obsidian', label: 'Obsidian Matrix', dot: '#10b981' },
  { id: 'amber', label: '70s Amber CRT', dot: '#f59e0b' },
  { id: 'cyber', label: 'Phosphor Cyan', dot: '#06b6d4' },
  { id: 'paper', label: 'Paper Lab', dot: '#059669' },
];

export function Navbar({ theme, onThemeChange, apiOnline, demoMode }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);

  return (
    <header
      className="sticky top-0 z-50 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 88%, transparent)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        {/* Original Continual Memory SVG Brand */}
        <a href="#overview" className="flex items-center gap-2.5 group">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-md border transition-colors"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--accent-primary)',
            }}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
              <circle cx="6" cy="7" r="2.2" stroke="var(--accent-primary)" strokeWidth="1.8" />
              <circle cx="18" cy="7" r="2.2" stroke="var(--accent-secondary)" strokeWidth="1.8" />
              <circle cx="12" cy="18" r="2.4" stroke="var(--accent-primary)" strokeWidth="1.8" />
              <path
                d="M8.1 7.6L15.9 7.6M7.2 8.9L10.8 16M16.8 8.9L13.2 16"
                stroke="var(--text-secondary)"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="flex flex-col">
            <span className="font-mono-tech text-xs font-bold tracking-[0.18em] text-[var(--text-primary)]">
              CONTINUAL MEMORY
            </span>
            <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
              MEMCON EXTENSION · v0.1
            </span>
          </div>
        </a>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-5 lg:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-xs font-medium tracking-wide text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-primary)]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right Utilities */}
        <div className="flex items-center gap-2.5">
          {/* API Status Pill */}
          <div
            className="hidden items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono-tech text-[11px] sm:flex"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
            title={apiOnline ? 'Connected to FastAPI + SQLite memory engine' : 'Backend offline'}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor: apiOnline ? 'var(--accent-primary)' : 'var(--accent-danger)',
              }}
            />
            <span>{apiOnline ? (demoMode ? 'API · DEMO' : 'API · LLM') : 'API · OFFLINE'}</span>
          </div>

          {/* Theme Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setThemeOpen((prev) => !prev)}
              className="flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono-tech text-xs transition-colors hover:border-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
              aria-label="Switch theme"
            >
              <Palette className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span className="hidden md:inline">Theme</span>
            </button>
            {themeOpen && (
              <div
                className="absolute right-0 mt-2 w-48 rounded-lg border p-1.5 shadow-xl"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-strong)',
                }}
              >
                {THEMES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onThemeChange(item.id);
                      setThemeOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left font-mono-tech text-xs transition-colors hover:bg-white/5"
                    style={{
                      color: theme === item.id ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    }}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.dot }}
                      />
                      {item.label}
                    </span>
                    {theme === item.id && <span>●</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* GitHub */}
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono-tech text-xs transition-colors hover:border-[var(--accent-primary)]"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <Github className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">GitHub</span>
          </a>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-md border p-1.5 lg:hidden"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="border-t px-4 py-3 lg:hidden"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="grid grid-cols-2 gap-2">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
