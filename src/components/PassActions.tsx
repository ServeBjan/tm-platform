/** Big friendly buttons for staff: add a stamp / points, or give the reward. Used by Scan and Customers. */
import { useState } from 'react';
import { Gift, Minus, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui';
import { api } from '@/lib/api';
import { callFn } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import type { Program } from '@/lib/pass';

export function PassActions({
  passId,
  businessId,
  balance,
  program,
  onDone,
}: {
  passId: string;
  businessId: string;
  balance: number;
  program: Program;
  onDone: (r: { balance: number; reward_ready: boolean; kind: 'add' | 'redeem'; change: number }) => void;
}) {
  const [n, setN] = useState(program.type === 'stamps' ? 1 : 10);
  const [busy, setBusy] = useState<null | 'add' | 'redeem'>(null);
  const ready = balance >= program.goal;
  const go = async (kind: 'add' | 'redeem') => {
    setBusy(kind);
    try {
      const r = await api.applyToPass(passId, kind, n);
      void callFn('wallet-push', { business_id: businessId, serial: r.serial }).catch(() => undefined);
      onDone({ balance: r.balance, reward_ready: r.reward_ready, kind, change: kind === 'add' ? n : -program.goal });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  const unit = program.type === 'stamps' ? (n === 1 ? 'stamp' : 'stamps') : n === 1 ? 'point' : 'points';
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => setN((x) => Math.max(1, x - (program.type === 'stamps' ? 1 : 5)))} className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-black/[0.05] hover:bg-black/10" aria-label="Fewer">
          <Minus className="h-5 w-5" />
        </button>
        <Button size="lg" className="h-14 flex-1 text-lg" loading={busy === 'add'} onClick={() => void go('add')} icon={<Plus className="h-5 w-5" />}>
          Add {n} {unit}
        </Button>
        <button type="button" onClick={() => setN((x) => x + (program.type === 'stamps' ? 1 : 5))} className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-black/[0.05] hover:bg-black/10" aria-label="More">
          <Plus className="h-5 w-5" />
        </button>
      </div>
      {program.type === 'points' ? (
        <div className="flex flex-wrap gap-2">
          {[5, 10, 20, 50].map((v) => (
            <button key={v} type="button" onClick={() => setN(v)} className={cn('rounded-full px-3 py-1.5 text-sm font-semibold', n === v ? 'bg-brand-deep text-white' : 'bg-mint text-brand-deep')}>
              £{v} spend
            </button>
          ))}
        </div>
      ) : null}
      <Button
        size="lg"
        variant={ready ? 'dark' : 'outline'}
        className={cn('h-14 w-full text-lg', ready && 'bg-emerald-600 hover:bg-emerald-700')}
        disabled={!ready}
        loading={busy === 'redeem'}
        onClick={() => void go('redeem')}
        icon={<Gift className="h-5 w-5" />}
      >
        {ready ? `Give reward: ${program.reward}` : `${program.goal - balance} more for ${program.reward}`}
      </Button>
    </div>
  );
}

export function Progress({ balance, goal }: { balance: number; goal: number }) {
  const pct = Math.min(100, Math.round((balance / Math.max(1, goal)) * 100));
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/[0.06]">
      <div className={cn('h-full rounded-full transition-all duration-700', pct >= 100 ? 'bg-emerald-500' : 'bg-brand')} style={{ width: `${pct}%` }} />
    </div>
  );
}
