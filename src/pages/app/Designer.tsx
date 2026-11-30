/**
 * Card designer — same feel as ServeMate's Board Designer: live canvas, simple tabs
 * (Looks · Card art · Details · Preview). Drafts save by themselves; Publish draws the
 * artwork, saves it and updates every card already on customers' phones.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check, CreditCard, Eye, Layers, Loader2, Palette, Redo2, Sparkles, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Spinner } from '@/components/ui';
import { Sheet } from '@/components/kit';
import { cn } from '@/lib/utils';
import { useSession } from '@/lib/session';
import { api } from '@/lib/api';
import { callFn } from '@/lib/supabase';
import { publishCard } from '@/lib/publish';
import { ART_H, ART_W, LOOKS, defaultDesign, normaliseDesign, type ArtEl, type CardDesign, type LookBrand, type PassCtx } from '@/lib/pass';
import { EditLayerWrap } from '@/components/pass/EditLayerWrap';
import { PhonePreviews } from '@/components/pass/Previews';
import { ArtPanel, CardPanel, LooksPanel, PreviewPanel } from '@/components/pass/Panels';

type TabId = 'looks' | 'art' | 'card' | 'preview';
const TABS: { id: TabId; label: string; icon: ReactNode }[] = [
  { id: 'looks', label: 'Looks', icon: <Sparkles className="h-5 w-5" /> },
  { id: 'art', label: 'Card art', icon: <Palette className="h-5 w-5" /> },
  { id: 'card', label: 'Details', icon: <CreditCard className="h-5 w-5" /> },
  { id: 'preview', label: 'Preview', icon: <Eye className="h-5 w-5" /> },
];
const HISTORY_LIMIT = 60;
const COALESCE_MS = 700;
const AUTOSAVE_MS = 1500;
const niceDate = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export default function Designer() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { business } = useSession();
  const bid = business?.id ?? '';
  const progQ = useQuery({ queryKey: ['program', bid], queryFn: () => api.program(bid), enabled: Boolean(bid) });
  const designQ = useQuery({ queryKey: ['design', bid], queryFn: () => api.design(bid), enabled: Boolean(bid), refetchOnWindowFocus: false });

  const program = progQ.data ?? { type: 'stamps' as const, goal: 8, reward: 'Free coffee', active: true };
  const [sample, setSample] = useState<number | null>(null);
  const balance = sample ?? (program.type === 'stamps' ? Math.max(1, program.goal - 3) : Math.round(program.goal * 0.6));
  const ctx: PassCtx = useMemo(
    () => ({ type: program.type, goal: program.goal, reward: program.reward, balance: Math.min(balance, program.goal), shop: business?.name ?? '', name: 'Alex Taylor' }),
    [program.type, program.goal, program.reward, balance, business?.name],
  );
  const photos = useMemo(() => business?.brand?.photos ?? [], [business]);
  const lookBrand: LookBrand = useMemo(
    () => ({ name: business?.name ?? '', logoUrl: business?.logo_url ?? null, primary: business?.brand?.primary ?? '#1E2A78', secondary: business?.brand?.secondary ?? '#FFB703', photo: photos[0] ?? null }),
    [business, photos],
  );

  /* design + undo */
  const [design, setDesign] = useState<CardDesign | null>(null);
  const [past, setPast] = useState<CardDesign[]>([]);
  const [future, setFuture] = useState<CardDesign[]>([]);
  const lastEdit = useRef<{ key: string; at: number } | null>(null);
  const designRef = useRef<CardDesign | null>(null);
  designRef.current = design;

  useEffect(() => {
    if (design || !designQ.isSuccess || !progQ.isSuccess || !business) return;
    setDesign(normaliseDesign(designQ.data?.draft, defaultDesign(lookBrand, ctx)));
  }, [design, designQ.isSuccess, designQ.data, progQ.isSuccess, business, lookBrand, ctx]);

  const snapshot = useCallback(() => {
    const cur = designRef.current;
    if (!cur) return;
    setPast((p) => [...p.slice(-(HISTORY_LIMIT - 1)), cur]);
    setFuture([]);
  }, []);
  const update = useCallback(
    (fn: (d: CardDesign) => CardDesign, key?: string) => {
      const now = Date.now();
      const l = lastEdit.current;
      if (!(key && l && l.key === key && now - l.at < COALESCE_MS)) snapshot();
      lastEdit.current = key ? { key, at: now } : null;
      setDesign((d) => (d ? fn(d) : d));
    },
    [snapshot],
  );
  const undo = () => {
    if (!past.length || !design) return;
    setFuture((f) => [design, ...f]);
    setDesign(past[past.length - 1]);
    setPast((p) => p.slice(0, -1));
  };
  const redo = () => {
    if (!future.length || !design) return;
    setPast((p) => [...p, design]);
    setDesign(future[0]);
    setFuture((f) => f.slice(1));
  };

  /* canvas selection */
  const [tab, setTabRaw] = useState<TabId>('looks');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zones, setZones] = useState(true);
  const [phonesOpen, setPhonesOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const setTab = (t: TabId) => {
    setTabRaw(t);
    if (t !== 'art') setSelectedId(null);
    panelRef.current?.scrollTo({ top: 0 });
  };
  const select = (id: string | null) => {
    setSelectedId(id);
    if (id) {
      setTabRaw('art');
      panelRef.current?.scrollTo({ top: 0 });
    }
  };
  const changeEl = useCallback((id: string, p: Partial<ArtEl>) => setDesign((d) => (d ? { ...d, art: { ...d.art, elements: d.art.elements.map((e) => (e.id === id ? ({ ...e, ...p } as ArtEl) : e)) } } : d)), []);
  const deleteEl = (id: string) => {
    update((d) => ({ ...d, art: { ...d.art, elements: d.art.elements.filter((e) => e.id !== id) } }));
    setSelectedId(null);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        deleteEl(selectedId);
      } else if (e.key === 'Escape') setSelectedId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const applyLook = (id: string) => {
    const look = LOOKS.find((l) => l.id === id);
    if (!look) return;
    update((d) => ({ ...d, ...look.build(lookBrand, ctx) }));
    setSelectedId(null);
  };

  /* saving */
  const json = design ? JSON.stringify(design) : '';
  const [savedJson, setSavedJson] = useState<string | null>(null);
  const [publishedJson, setPublishedJson] = useState<string | null>(null);
  const [publishedAt, setPublishedAt] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [artSaved, setArtSaved] = useState(false);
  useEffect(() => {
    if (!design || savedJson !== null) return;
    const r = designQ.data;
    setSavedJson(r?.draft ? JSON.stringify(normaliseDesign(r.draft, design)) : '');
    setPublishedJson(r?.published ? JSON.stringify(normaliseDesign(r.published, design)) : null);
    setPublishedAt(r?.published_at ?? null);
  }, [design, savedJson, designQ.data]);

  const flush = useCallback(async () => {
    const d = designRef.current;
    if (!d || !bid) return;
    const j = JSON.stringify(d);
    if (j === savedJson) return;
    setSaving(true);
    try {
      await api.saveDesign(bid, d, false);
      setSavedJson(j);
    } catch (e) {
      toast.error(`Couldn't save: ${(e as Error).message}`);
    } finally {
      setSaving(false);
    }
  }, [bid, savedJson]);
  useEffect(() => {
    if (!design || savedJson === null || json === savedJson) return;
    const t = setTimeout(() => void flush(), AUTOSAVE_MS);
    return () => clearTimeout(t);
  }, [json, savedJson, design, flush]);

  const publish = async () => {
    if (!design || !bid) return;
    setPublishing(true);
    try {
      const r = await publishCard(bid, design, program, business?.name ?? '', (d, t) => setProgress(t ? Math.round((d / t) * 100) : 0));
      setSavedJson(json);
      setPublishedJson(json);
      setPublishedAt(r.published_at);
      setArtSaved(true);
      void qc.invalidateQueries({ queryKey: ['design', bid] });
      void callFn('wallet-push', { business_id: bid, all: true }).catch(() => undefined);
      toast.success('Published — every card updates on customers’ phones');
    } catch (e) {
      toast.error(`Couldn't publish: ${(e as Error).message}`);
    } finally {
      setPublishing(false);
    }
  };

  if (!business) return null;
  if (!design) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <Spinner />
      </div>
    );
  }

  // The card art has to be drawn and saved too, or wallet cards would go out without it.
  const hasArt = Array.isArray(designQ.data?.artwork_urls) && designQ.data!.artwork_urls.length > 0;
  const live = publishedJson !== null && publishedJson === json && (hasArt || artSaved);
  const status = saving
    ? { dot: 'bg-sky-500', text: 'Saving…' }
    : live
      ? { dot: 'bg-emerald-500', text: `Live${publishedAt ? ` · ${niceDate(publishedAt)}` : ''}` }
      : { dot: 'bg-amber-500', text: 'Changes not published yet' };

  const editor = (
    <EditLayerWrap design={design} ctx={ctx} selectedId={selectedId} onSelect={select} onChange={changeEl} onCommit={() => { snapshot(); lastEdit.current = null; }} onDelete={deleteEl} showZones={zones} />
  );

  let panel: ReactNode;
  if (tab === 'looks') panel = <LooksPanel design={design} ctx={ctx} brand={lookBrand} onApply={applyLook} />;
  else if (tab === 'art') panel = <ArtPanel design={design} ctx={ctx} update={update} selectedId={design.art.elements.some((e) => e.id === selectedId) ? selectedId : null} setSelectedId={setSelectedId} photos={photos} businessId={bid} />;
  else if (tab === 'card') panel = <CardPanel design={design} update={update} shopLogo={business.logo_url} businessId={bid} />;
  else panel = <PreviewPanel design={design} ctx={ctx} setSample={setSample} />;

  return (
    <div className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-white">
      <header className="z-20 flex h-14 shrink-0 items-center gap-1.5 border-b border-black/[0.06] bg-white/95 px-2 backdrop-blur sm:px-4">
        <button type="button" onClick={() => void flush().then(() => navigate('/app'))} className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-black/5" aria-label="Back">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold leading-tight sm:text-base">Your wallet card</p>
          <p className="flex items-center gap-1 truncate text-[11px] leading-tight text-neutral-500">
            <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', status.dot)} /> {status.text}
          </p>
        </div>
        <button type="button" onClick={undo} disabled={!past.length} className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-black/5 disabled:opacity-30" aria-label="Undo">
          <Undo2 className="h-5 w-5" />
        </button>
        <button type="button" onClick={redo} disabled={!future.length} className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-black/5 disabled:opacity-30" aria-label="Redo">
          <Redo2 className="h-5 w-5" />
        </button>
        <Button onClick={() => void publish()} disabled={publishing || live} className="min-w-[104px] rounded-full">
          {publishing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> {progress}%
            </>
          ) : live ? (
            <>
              <Check className="h-4 w-4" /> Live
            </>
          ) : (
            'Publish'
          )}
        </Button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[84px_minmax(360px,400px)_minmax(0,1fr)]">
        <nav className="hidden border-r border-black/[0.06] bg-mint-2 lg:flex lg:flex-col lg:items-center lg:gap-1 lg:py-3">
          {TABS.map((t) => (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} className={cn('flex w-[72px] flex-col items-center gap-1 rounded-2xl py-2.5 text-[11px] font-semibold transition-colors', tab === t.id ? 'bg-brand-deep text-white shadow-soft' : 'text-ink/55 hover:bg-mint hover:text-brand-deep')}>
              {t.icon}
              {t.label}
            </button>
          ))}
        </nav>

        {/* Canvas: top on phones and small tablets, right on big screens */}
        <div className="relative shrink-0 bg-ink lg:order-3 lg:min-h-0 lg:overflow-y-auto">
          <div className="bg-grid absolute inset-0 opacity-50" />
          <div className="relative flex flex-col items-center gap-8 px-4 py-3 lg:flex-row lg:items-start lg:justify-center lg:px-8 lg:py-8">
            <div className="flex flex-col items-center">
              <div className="h-[38dvh] max-h-[460px] lg:h-auto lg:max-h-none lg:w-[340px] xl:w-[380px]" style={{ aspectRatio: `${ART_W} / ${ART_H}` }}>
                {editor}
              </div>
              <div className="mt-2 flex items-center gap-3 text-[11px] text-white/50">
                <span className="hidden sm:inline">Drag to move · tap to change</span>
                <button type="button" onClick={() => setZones((z) => !z)} className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 font-semibold text-white/80 hover:bg-white/15">
                  <Layers className="h-3 w-3" /> {zones ? 'Hide' : 'Show'} Wallet areas
                </button>
                <button type="button" onClick={() => setPhonesOpen(true)} className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 font-semibold text-white/80 hover:bg-white/15 lg:hidden">
                  <Eye className="h-3 w-3" /> Phones
                </button>
              </div>
            </div>
            <div className="hidden w-full max-w-[400px] lg:block">
              <PhonePreviews design={design} ctx={ctx} dark />
            </div>
          </div>
        </div>

        <div ref={panelRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain lg:order-2 lg:border-r lg:border-black/[0.06]">
          <div className="px-4 pb-10 pt-4">{panel}</div>
        </div>
      </div>

      <nav className="z-20 grid shrink-0 grid-cols-4 border-t border-black/[0.06] bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)} className={cn('relative flex flex-col items-center gap-0.5 py-2 text-[10px] font-semibold', tab === t.id ? 'text-brand' : 'text-neutral-500')}>
            {tab === t.id ? <span className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-brand" /> : null}
            {t.icon}
            {t.label}
          </button>
        ))}
      </nav>

      <Sheet open={phonesOpen} onClose={() => setPhonesOpen(false)} title="On customers’ phones" wide>
        <PhonePreviews design={design} ctx={ctx} />
      </Sheet>
    </div>
  );
}
