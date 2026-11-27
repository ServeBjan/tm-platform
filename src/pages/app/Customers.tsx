import { useDeferredValue, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Apple, Check, MessageSquare, Search, Smartphone } from 'lucide-react';
import { Card, Input, Pill, Spinner } from '@/components/ui';
import { Sheet } from '@/components/kit';
import { PassActions, Progress } from '@/components/PassActions';
import { useSession } from '@/lib/session';
import { api } from '@/lib/api';

const ago = (iso: string | null) => {
  if (!iso) return 'Not yet';
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : d < 30 ? `${d} days ago` : new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};

export default function Customers() {
  const { business } = useSession();
  const bid = business!.id;
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const q = useDeferredValue(search);
  const list = useQuery({ queryKey: ['customers', bid, q], queryFn: () => api.customers(bid, q) });
  const prog = useQuery({ queryKey: ['program', bid], queryFn: () => api.program(bid) });
  const [open, setOpen] = useState<string | null>(null);
  const row = list.data?.find((r) => r.id === open) ?? null;

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Customers</h1>
          <p className="text-neutral-500">{list.data ? `${list.data.length}${list.data.length === 300 ? '+' : ''} members` : ' '}</p>
        </div>
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, mobile or email" className="pl-11" />
      </div>
      {list.isLoading ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : !list.data?.length ? (
        <Card className="py-14 text-center">
          <p className="font-semibold">{q ? 'Nobody matches that' : 'No members yet'}</p>
          <p className="mt-1 text-sm text-neutral-500">{q ? 'Try a different name or number.' : 'Put your QR code by the till — people join in seconds.'}</p>
        </Card>
      ) : (
        <Card className="divide-y divide-black/[0.06] p-0 sm:p-0">
          {list.data.map((r) => (
            <button key={r.id} type="button" onClick={() => setOpen(r.id)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-black/[0.02] sm:px-5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft font-bold text-brand">{r.customers.name.charAt(0).toUpperCase()}</div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate font-semibold">{r.customers.name}</span>
                  {r.apple_added_at ? <Apple className="h-3.5 w-3.5 shrink-0 text-neutral-400" /> : null}
                  {r.google_saved_at ? <Smartphone className="h-3.5 w-3.5 shrink-0 text-neutral-400" /> : null}
                  {r.customers.marketing_consent ? <MessageSquare className="h-3.5 w-3.5 shrink-0 text-emerald-500" /> : null}
                </div>
                <div className="truncate text-xs text-neutral-500">
                  {r.customers.phone ?? r.customers.email ?? ''} · Last visit: {ago(r.last_visit_at)}
                </div>
              </div>
              <div className="hidden w-40 sm:block">{prog.data ? <Progress balance={r.balance} goal={prog.data.goal} /> : null}</div>
              <div className="w-16 text-right font-display text-lg font-bold tabular-nums">
                {r.balance}
                {prog.data ? <span className="text-xs text-neutral-400">/{prog.data.goal}</span> : null}
              </div>
            </button>
          ))}
        </Card>
      )}

      <Sheet open={Boolean(row)} onClose={() => setOpen(null)} title={row?.customers.name ?? ''} description={row ? `Member since ${new Date(row.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}>
        {row && prog.data ? (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                ['Now', row.balance],
                ['All time', row.lifetime],
                ['Rewards', row.rewards_redeemed],
              ].map(([l, v]) => (
                <div key={String(l)} className="rounded-2xl bg-[#F6F7FB] py-3">
                  <div className="font-display text-2xl font-bold">{v}</div>
                  <div className="text-xs text-neutral-500">{l}</div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {row.customers.phone ? <Pill>{row.customers.phone}</Pill> : null}
              {row.customers.email ? <Pill>{row.customers.email}</Pill> : null}
              {row.customers.marketing_consent ? (
                <Pill tone="good">
                  <Check className="h-3 w-3" /> Happy to get offers
                </Pill>
              ) : (
                <Pill>No offers</Pill>
              )}
            </div>
            <PassActions passId={row.id} businessId={bid} balance={row.balance} program={prog.data} onDone={() => void qc.invalidateQueries({ queryKey: ['customers', bid] })} />
          </div>
        ) : null}
      </Sheet>
    </div>
  );
}
