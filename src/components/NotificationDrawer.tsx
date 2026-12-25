import { ArrowRight, Bell, CheckCircle2, X } from 'lucide-react';
import type { NavSection, Persona } from '../types';

export interface ScopedNotification {
  id: string;
  title: string;
  detail: string;
  severity: 'info' | 'warn';
  targetSection: NavSection;
}

interface NotificationDrawerProps {
  open: boolean;
  persona: Persona;
  items: ScopedNotification[];
  onClose: () => void;
  onNavigate: (section: NavSection) => void;
}

const PERSONA_LABEL: Record<Persona, string> = {
  hr: 'HR & Recruiting',
  candidate: 'Candidate Portal',
  employee: 'Employee Workspace',
  leadership: 'Leadership',
  ai_agents: 'AI Agents',
};

export function NotificationDrawer({
  open,
  persona,
  items,
  onClose,
  onNavigate,
}: NotificationDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0C0E12]/40 backdrop-blur-[1px] no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-white border-l border-[#E2DFD7] h-full flex flex-col shadow-2xl humios-slide-in-right"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E2DFD7] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#0C0E12]" />
            <div>
              <div className="text-sm font-semibold text-[#0C0E12]">Action queue</div>
              <div className="text-[11px] text-[#68707C]">Scoped strictly to {PERSONA_LABEL[persona]}</div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close notifications"
            onClick={onClose}
            className="p-1.5 text-[#68707C] hover:text-[#0C0E12] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#E2DFD7]">
          {items.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <CheckCircle2 className="w-6 h-6 text-[#0E6245] mx-auto" />
              <div className="text-xs font-medium text-[#0C0E12]">All caught up</div>
              <div className="text-[11px] text-[#68707C]">No pending actions for your role.</div>
            </div>
          ) : (
            items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.targetSection);
                  onClose();
                }}
                className="w-full px-5 py-4 text-left hover:bg-[#F9F8F5] transition-colors flex items-start justify-between gap-3 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className={`text-xs font-semibold ${item.severity === 'warn' ? 'text-[#9A5810]' : 'text-[#0C0E12]'}`}>
                    {item.title}
                  </div>
                  <div className="text-[11px] text-[#68707C] mt-0.5 leading-relaxed">
                    {item.detail}
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-[#68707C] shrink-0 mt-0.5" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
