import { Sun, Moon, Loader2 } from 'lucide-react';
import DatabricksLogo from './DatabricksLogo';
import { useTheme } from '../ThemeContext';
import { APP_TABS, tabTitle } from '../lib/tabs';
import { FRAME } from '../lib/layout';
import { aiLabel, useAiStatus } from '../lib/aiStatus';
import NextBuildNudge from './NextBuildNudge';

const START_PAGES = ['launch', 'generate-data'];
const NAV = APP_TABS.map((tab, i) => ({ ...tab, step: i + 1 }));

export default function Header({
  page,
  setPage,
  canLaunch,
  canMonitor,
  canResults,
  canImplement,
  canRun,
  navReady = true,
  releaseTag = '',
  runName = '',
  userName = '',
  nextBuild = null,
  onOpenNextBuild,
}) {
  const { theme, toggle } = useTheme();
  const ai = useAiStatus();
  const aiState = aiLabel(ai);
  const enabled = {
    choose: true,
    monitor: canMonitor,
    results: canResults,
    implement: canImplement,
    run: canRun,
  };

  return (
    <header className="bg-surface/80 backdrop-blur-xl border-b border-border sticky top-0 z-40">
      <div className={FRAME}>
        <div className="flex flex-nowrap items-center justify-between gap-2 h-14 min-w-0">
          {/* Brand */}
          <button data-variant="secondary"
            onClick={() => setPage('landing')}
            className="flex shrink-0 items-center gap-2.5 group"
            title="go/inspire home"
          >
            <DatabricksLogo className="w-7 h-7" />
            <span className="whitespace-nowrap text-text-primary font-bold text-xl tracking-tight">
              go/inspire
            </span>
          </button>
          {releaseTag && (
            <span data-release-tag="" className="hidden md:inline shrink-0 whitespace-nowrap font-mono text-caption text-text-tertiary">{releaseTag}</span>
          )}

          {/* Navigation */}
          <nav className="flex min-w-0 items-center gap-0.5 overflow-x-auto">
            {navReady && NAV.map((item) => {
              const active = page === item.id || (item.id === 'choose' && START_PAGES.includes(page));
              const can = enabled[item.id];
              return (
                <button data-variant="secondary"
                  key={item.id}
                  onClick={() => can && setPage(item.id)}
                  disabled={!can}
                  aria-current={active ? 'page' : undefined}
                  title={tabTitle(item, can)}
                  className={`
                    relative shrink-0 whitespace-nowrap px-1.5 lg:px-4 py-2 text-sm font-medium rounded-md transition-smooth
                    ${active
                      ? 'text-db-red-fg bg-db-red-50'
                      : can
                        ? 'text-text-secondary hover:text-text-primary hover:bg-bg-subtle'
                        : 'text-text-tertiary cursor-not-allowed' // home#3: a locked tab keeps 4.5:1 text; its title holds the reason
                    }
                  `}
                >
                  <span className="flex items-center gap-1.5">
                    {item.step && (
                      <span className={`text-xs font-mono ${active ? 'text-db-red-fg' : 'text-text-tertiary'}`}>
                        {String(item.step).padStart(2, '0')}
                      </span>
                    )}
                    <span className="sr-only lg:not-sr-only">{item.label}</span>
                  </span>
                  {active && (
                    <span className="absolute bottom-0 inset-x-3 h-0.5 bg-db-red rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Theme toggle */}
          <div className="flex min-w-0 shrink-0 items-center gap-1">
            {runName && <span data-header-run="" title="The open run" className="hidden max-w-[16ch] truncate text-caption font-semibold text-text-primary lg:inline">{runName}</span>}
            {userName && <span data-header-user="" title="Signed in" className="hidden max-w-[20ch] truncate text-caption text-text-secondary md:inline">{userName}</span>}
            <span data-ai-status={aiState} role="status"
              title={aiState === 'unavailable' ? `The last AI call failed: ${ai.error}` : aiState === 'working' ? 'An AI call is running' : 'AI calls from this App are going through'}
              className={`hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap text-caption font-medium ${aiState === 'unavailable' ? 'text-error-fg' : 'text-text-secondary'}`}>
              {aiState === 'working' && <Loader2 size={14} className="animate-spin" aria-hidden />}
              {`AI: ${aiState}`}
            </span>
            <button data-variant="secondary"
              onClick={toggle}
              className="p-2 rounded-md text-text-secondary hover:text-db-red-fg hover:bg-db-red-50 transition-smooth"
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>
      </div>
      <NextBuildNudge next={nextBuild} runKey={runName} onOpen={onOpenNextBuild} />
    </header>
  );
}
