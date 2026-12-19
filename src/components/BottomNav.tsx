import { BookOpen, Crown, ShoppingBag, User, Wrench } from 'lucide-react';
import { TABS } from '../data/items';
import type { TabId } from '../types';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
}

function TabIcon({ id, active }: { id: TabId; active: boolean }) {
  const strokeWidth = active ? 2.3 : 1.8;
  switch (id) {
    case 'manuals':
      return <BookOpen className="w-5 h-5" strokeWidth={strokeWidth} />;
    case 'subscriptions':
      return <Crown className="w-5 h-5" strokeWidth={strokeWidth} />;
    case 'services':
      return <Wrench className="w-5 h-5" strokeWidth={strokeWidth} />;
    case 'profile':
      return <User className="w-5 h-5" strokeWidth={strokeWidth} />;
    case 'products':
    default:
      return <ShoppingBag className="w-5 h-5" strokeWidth={strokeWidth} />;
  }
}

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Основные разделы магазина"
      className="fixed bottom-nav-offset left-2 right-2 mx-auto max-w-[464px] z-40"
    >
      <div className="grid grid-cols-5 h-[58px] p-1 rounded-[22px] bg-white/92 dark:bg-[#10141C]/92 backdrop-blur-xl border border-slate-900/[0.08] dark:border-white/[0.1] shadow-[0_10px_32px_rgba(15,23,42,0.14)] dark:shadow-[0_16px_42px_rgba(0,0,0,0.65)]">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[48px] rounded-[17px] px-0.5 flex flex-col items-center justify-center gap-0.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring active:scale-[0.95] ${
                isActive
                  ? 'bg-accent-soft text-accent-ink'
                  : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              <TabIcon id={tab.id} active={isActive} />
              <span className="text-[10px] font-semibold leading-none whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
