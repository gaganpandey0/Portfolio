import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, Command, CornerDownLeft, Terminal as TerminalIcon, X } from 'lucide-react';
import { trackVisitorEvent } from './lib/visitor-analytics';

type Props = { projectCount: number; onOpenTerminal: () => void };

export function CommandPalette({ projectCount, onOpenTerminal }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const commands = useMemo(
    () => [
      { label: 'Go to selected work', hint: 'Section', run: () => scrollTo('#work') },
      { label: 'Go to experience', hint: 'Section', run: () => scrollTo('#experience') },
      { label: 'Go to about', hint: 'Section', run: () => scrollTo('#about') },
      { label: 'Go to contact', hint: 'Section', run: () => scrollTo('#contact') },
      { label: 'Open developer terminal', hint: 'Interactive', run: onOpenTerminal },
      { label: `Browse ${projectCount} projects`, hint: 'Projects', run: () => scrollTo('#work') },
    ],
    [onOpenTerminal, projectCount],
  );
  const filtered = commands.filter((item) =>
    item.label.toLowerCase().includes(query.toLowerCase()),
  );

  function runCommand(index: number) {
    const item = filtered[index];
    if (!item) return;
    setOpen(false);
    item.run();
  }

  function openPalette(trigger: 'shortcut' | 'button') {
    setOpen(true);
    setQuery('');
    trackVisitorEvent({
      eventType: 'COMMAND_PALETTE_OPEN',
      pagePath: window.location.pathname,
      metadata: { trigger },
    });
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        openPalette('shortcut');
      }
      if (event.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  return (
    <>
      <button
        className="palette-trigger"
        type="button"
        onClick={() => openPalette('button')}
        aria-label="Open command palette"
      >
        <Command size={16} />
        <span>Quick jump</span>
        <kbd>⌘ K</kbd>
      </button>
      {open && (
        <div
          className="overlay-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <section
            className="palette-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="palette-title"
          >
            <h2 id="palette-title" className="visually-hidden">
              Quick navigation
            </h2>
            <div className="palette-search">
              <Command size={17} />
              <input
                ref={input}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown') {
                    event.preventDefault();
                    setActiveIndex((index) =>
                      Math.min(index + 1, Math.max(0, filtered.length - 1)),
                    );
                  }
                  if (event.key === 'ArrowUp') {
                    event.preventDefault();
                    setActiveIndex((index) => Math.max(0, index - 1));
                  }
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    runCommand(activeIndex);
                  }
                }}
                placeholder="Where would you like to go?"
                aria-label="Where would you like to go?"
              />
              <kbd>ESC</kbd>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close command palette"
              >
                <X size={17} />
              </button>
            </div>
            <ul role="listbox">
              {filtered.length ? (
                filtered.map((item, index) => (
                  <li key={item.label}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={activeIndex === index}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => runCommand(index)}
                    >
                      <span>{item.label}</span>
                      <small>
                        {item.hint}
                        <ArrowRight size={13} />
                      </small>
                    </button>
                  </li>
                ))
              ) : (
                <li className="palette-empty">No matching commands.</li>
              )}
            </ul>
            <div className="palette-footer">
              <span>
                <CornerDownLeft size={13} /> select
              </span>
              <span>
                <kbd>↑</kbd>
                <kbd>↓</kbd> navigate
              </span>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

const terminalCommands: Record<string, string> = {
  help: 'Available commands: help, whoami, projects, experience, contact, clear',
  whoami:
    'A software engineer who enjoys building reliable applications and improving developer workflows.',
  projects: 'Scroll to #work to browse the published project list.',
  experience: 'Scroll to #experience to browse published roles.',
  contact: 'Scroll to #contact to send a message.',
};

export function DeveloperTerminal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [command, setCommand] = useState('');
  const [lines, setLines] = useState<string[]>([
    'GP Studio shell · simulated commands only',
    'Type help to see the available commands.',
  ]);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);
  if (!open) return null;

  function submit(event: FormEvent) {
    event.preventDefault();
    const value = command.trim().toLowerCase();
    if (!value) return;
    if (value === 'clear') setLines([]);
    else
      setLines((current) =>
        [
          ...current,
          `gagan@portfolio:~$ ${value}`,
          terminalCommands[value] ?? `Command not found: ${value}. Type help for a list.`,
        ].slice(-12),
      );
    setCommand('');
  }

  return (
    <div
      className="overlay-backdrop terminal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="terminal-window"
        role="dialog"
        aria-modal="true"
        aria-labelledby="terminal-title"
      >
        <header>
          <div>
            <span />
            <span />
            <span />
          </div>
          <h2 id="terminal-title">
            <TerminalIcon size={14} /> developer terminal
          </h2>
          <button type="button" onClick={onClose} aria-label="Close terminal">
            <X size={17} />
          </button>
        </header>
        <div className="terminal-output" aria-live="polite">
          {lines.map((line, index) => (
            <p key={`${index}-${line}`}>{line}</p>
          ))}
        </div>
        <form onSubmit={submit}>
          <label htmlFor="terminal-command">gagan@portfolio:~$</label>
          <input
            id="terminal-command"
            ref={input}
            value={command}
            onChange={(event) => setCommand(event.target.value)}
            autoComplete="off"
            spellCheck={false}
            aria-label="Terminal command"
          />
        </form>
        <p className="terminal-note">This terminal accepts portfolio navigation commands only.</p>
      </section>
    </div>
  );
}

export function TerminalButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      className="terminal-trigger"
      type="button"
      onClick={() => {
        trackVisitorEvent({
          eventType: 'TERMINAL_OPEN',
          pagePath: window.location.pathname,
          metadata: { trigger: 'button' },
        });
        onClick();
      }}
    >
      <TerminalIcon size={15} /> Open terminal
    </button>
  );
}

function scrollTo(selector: string) {
  document.querySelector(selector)?.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
  });
}
