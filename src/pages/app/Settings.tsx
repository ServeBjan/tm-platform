import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Apple, Copy, ExternalLink, LogOut, Smartphone, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Card, Field, Input, Pill, Segmented } from '@/components/ui';
import { useSession } from '@/lib/session';
import { api } from '@/lib/api';
import { callFn, supabase } from '@/lib/supabase';

export default function Settings() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { business, refresh, signOut } = useSession();
  const b = business!;
  const canEdit = b.role !== 'staff';
  const prog = useQuery({ queryKey: ['program', b.id], queryFn: () => api.program(b.id) });
  const wallet = useQuery({ queryKey: ['wallet-status'], queryFn: () => callFn<{ apple: boolean; google: boolean }>('wallet-status', {}), retry: false });

  const [name, setName] = useState(b.name);
  const [primary, setPrimary] = useState(b.brand.primary ?? '#1E2A78');
  const [secondary, setSecondary] = useState(b.brand.secondary ?? '#FFB703');
  const [goal, setGoal] = useState(8);
  const [reward, setReward] = useState('');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (prog.data) {
      setGoal(prog.data.goal);
      setReward(prog.data.reward);
      setActive(prog.data.active);
    }
  }, [prog.data]);

  const joinUrl = `${window.location.origin}/j/${b.slug}`;

  const save = async () => {
    setSaving(true);
    try {
      const { error } = await supabase.from('businesses').update({ name: name.trim() || b.name, brand: { ...b.brand, primary, secondary } }).eq('id', b.id);
      if (error) throw error;
      await api.saveProgram(b.id, { goal: Math.max(1, goal), reward: reward.trim() || 'a free treat', active });
      await refresh();
      void qc.invalidateQueries({ queryKey: ['program', b.id] });
      toast.success('Saved');
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const uploadLogo = async (f: File | undefined) => {
    if (!f) return;
    try {
      const url = await api.upload(`b/${b.id}/logo-${Date.now()}.${f.name.split('.').pop() || 'png'}`, f, f.type);
      const { error } = await supabase.from('businesses').update({ logo_url: url }).eq('id', b.id);
      if (error) throw error;
      await refresh();
      toast.success('Logo updated — add it to your card in the card designer');
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <h1 className="font-display text-3xl font-bold tracking-tight">Settings</h1>

      <Card className="space-y-4">
        <h2 className="font-semibold">Your business</h2>
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-28 items-center justify-center rounded-2xl border border-black/10 bg-white p-2">
            {b.logo_url ? <img src={b.logo_url} alt="" className="max-h-full max-w-full object-contain" /> : <span className="text-xs text-neutral-400">No logo</span>}
          </div>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => void uploadLogo(e.target.files?.[0])} />
          <Button variant="outline" size="sm" disabled={!canEdit} icon={<Upload className="h-4 w-4" />} onClick={() => fileRef.current?.click()}>
            Change logo
          </Button>
        </div>
        <Field label="Name">
          <Input value={name} onChange={(e) => setName(e.target.value)} disabled={!canEdit} />
        </Field>
        <div className="flex flex-wrap gap-4">
          {[
            ['Main colour', primary, setPrimary],
            ['Highlight colour', secondary, setSecondary],
          ].map(([l, v, setter]) => (
            <label key={String(l)} className="relative flex cursor-pointer items-center gap-2 rounded-full border border-black/10 py-1.5 pl-1.5 pr-3">
              <span className="h-8 w-8 rounded-full ring-1 ring-black/10" style={{ background: String(v) }} />
              <span className="text-sm">{String(l)}</span>
              <input type="color" value={String(v).toLowerCase()} disabled={!canEdit} onChange={(e) => (setter as (s: string) => void)(e.target.value.toUpperCase())} className="absolute inset-0 cursor-pointer opacity-0" />
            </label>
          ))}
        </div>
      </Card>

      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Loyalty</h2>
          <Pill tone={active ? 'good' : 'muted'}>{active ? 'Running' : 'Paused'}</Pill>
        </div>
        <p className="text-sm text-neutral-500">Customers earn {prog.data?.type === 'points' ? 'points (1 per £1)' : 'a stamp every visit'}.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={prog.data?.type === 'points' ? 'Points for a reward' : 'Stamps for a reward'}>
            <Input type="number" min={1} value={goal} onChange={(e) => setGoal(Number(e.target.value))} disabled={!canEdit} />
          </Field>
          <Field label="The reward">
            <Input value={reward} maxLength={40} onChange={(e) => setReward(e.target.value)} disabled={!canEdit} />
          </Field>
        </div>
        <Segmented value={active ? 'on' : 'off'} onChange={(v) => setActive(v === 'on')} options={[{ id: 'on', label: 'Running' }, { id: 'off', label: 'Paused' }]} />
        {canEdit ? (
          <Button onClick={() => void save()} loading={saving}>
            Save changes
          </Button>
        ) : null}
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold">Your join link</h2>
        <div className="flex gap-2">
          <Input readOnly value={joinUrl} onFocus={(e) => e.target.select()} />
          <Button
            variant="outline"
            className="shrink-0"
            icon={<Copy className="h-4 w-4" />}
            onClick={() => {
              void navigator.clipboard?.writeText(joinUrl);
              toast.success('Copied');
            }}
          >
            Copy
          </Button>
          <a href={joinUrl} target="_blank" rel="noreferrer">
            <Button variant="outline" className="shrink-0" icon={<ExternalLink className="h-4 w-4" />} aria-label="Open" />
          </a>
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold">Wallets</h2>
        <div className="flex flex-wrap gap-2">
          <Pill tone={wallet.data?.apple ? 'good' : 'warn'}>
            <Apple className="h-3.5 w-3.5" /> Apple Wallet {wallet.data?.apple ? 'on' : 'being set up'}
          </Pill>
          <Pill tone={wallet.data?.google ? 'good' : 'warn'}>
            <Smartphone className="h-3.5 w-3.5" /> Google Wallet {wallet.data?.google ? 'on' : 'being set up'}
          </Pill>
        </div>
        <p className="text-sm text-neutral-500">Until a wallet is switched on, customers can still show their card page at the till.</p>
      </Card>

      <Button
        variant="outline"
        icon={<LogOut className="h-4 w-4" />}
        onClick={async () => {
          await signOut();
          navigate('/');
        }}
      >
        Log out
      </Button>
    </div>
  );
}
