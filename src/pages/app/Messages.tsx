import { useQuery } from '@tanstack/react-query';
import { Bell, CalendarClock, Gift, HeartHandshake, MessageSquare, Zap } from 'lucide-react';
import { Card, Pill } from '@/components/ui';
import { useSession } from '@/lib/session';
import { api } from '@/lib/api';

/** Texts & campaigns through TM's own SMS route — the next phase. Shows what's coming and who can be reached. */
export default function Messages() {
  const { business } = useSession();
  const stats = useQuery({ queryKey: ['stats', business!.id], queryFn: () => api.stats(business!.id) });
  const s = stats.data;
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="font-display text-3xl font-bold tracking-tight">Texts</h1>
          <Pill tone="brand">Coming next</Pill>
        </div>
        <p className="text-neutral-500">Send offers to your members by text and straight to their wallet card.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Card>
          <MessageSquare className="h-5 w-5 text-brand" />
          <div className="mt-3 font-display text-3xl font-bold">{s?.can_text ?? '–'}</div>
          <div className="text-sm text-neutral-500">members said yes to offers by text</div>
        </Card>
        <Card>
          <Bell className="h-5 w-5 text-brand" />
          <div className="mt-3 font-display text-3xl font-bold">{s?.in_wallet ?? '–'}</div>
          <div className="text-sm text-neutral-500">cards in a wallet — wallet messages are free</div>
        </Card>
      </div>
      <Card>
        <h2 className="font-semibold">What you’ll be able to send</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {[
            [Zap, 'Campaigns', 'Pick who, write it, send now or later.'],
            [HeartHandshake, '“We miss you”', 'Goes by itself when someone hasn’t visited for a while.'],
            [Gift, 'Reward ready', 'A nudge the moment they’ve earned their reward.'],
            [CalendarClock, 'Birthdays', 'A treat on their birthday, automatically.'],
          ].map(([I, t, h]) => {
            const Icon = I as typeof Zap;
            return (
              <div key={String(t)} className="flex gap-3 rounded-2xl bg-[#F6F7FB] p-4">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
                <div>
                  <div className="font-semibold">{String(t)}</div>
                  <div className="text-sm text-neutral-500">{String(h)}</div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
