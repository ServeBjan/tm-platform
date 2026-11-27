/**
 * Staff scanner: point the camera at a customer's card (or type their mobile number),
 * then add a stamp / points or give their reward. Works on any phone or tablet.
 */
import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import QrScanner from 'qr-scanner';
import { Camera, CameraOff, Check, PartyPopper, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Card, Input } from '@/components/ui';
import { PassActions, Progress } from '@/components/PassActions';
import { useSession } from '@/lib/session';
import { api } from '@/lib/api';

type Found = NonNullable<Awaited<ReturnType<typeof api.findPass>>>;

export default function Scan() {
  const { business } = useSession();
  const bid = business!.id;
  const qc = useQueryClient();
  const prog = useQuery({ queryKey: ['program', bid], queryFn: () => api.program(bid) });
  const video = useRef<HTMLVideoElement>(null);
  const scanner = useRef<QrScanner | null>(null);
  const [camOn, setCamOn] = useState(false);
  const [camError, setCamError] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [found, setFound] = useState<Found | null>(null);
  const [looking, setLooking] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const busy = useRef(false);

  const lookup = async (raw: string) => {
    if (busy.current) return;
    // Our card QR codes hold the pass serial (or a full link ending in it).
    const value = raw.trim().split(/[/?#=]/).filter(Boolean).pop() ?? raw.trim();
    if (!value) return;
    busy.current = true;
    setLooking(true);
    try {
      const r = await api.findPass(bid, value);
      if (!r) toast.error('No card found for that code or number');
      else {
        setFound(r);
        scanner.current?.stop();
        setCamOn(false);
        if (navigator.vibrate) navigator.vibrate(30);
      }
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLooking(false);
      busy.current = false;
    }
  };

  const startCam = async () => {
    setCamError(null);
    if (!video.current) return;
    try {
      if (!scanner.current) {
        scanner.current = new QrScanner(video.current, (res) => void lookup(res.data), { highlightScanRegion: true, highlightCodeOutline: true, preferredCamera: 'environment', maxScansPerSecond: 6 });
      }
      await scanner.current.start();
      setCamOn(true);
    } catch {
      setCamError('Camera not available — type their mobile number instead.');
      setCamOn(false);
    }
  };

  useEffect(() => {
    void startCam();
    return () => {
      scanner.current?.destroy();
      scanner.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reset = () => {
    setFound(null);
    setCode('');
    setFlash(null);
    void startCam();
  };

  return (
    <div className="mx-auto max-w-xl space-y-5 px-4 py-6 sm:px-6 lg:py-10">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Scan a card</h1>
        <p className="text-neutral-500">Scan the QR code on their phone, or type their mobile number.</p>
      </div>

      {!found ? (
        <>
          <div className="relative overflow-hidden rounded-3xl bg-ink" style={{ aspectRatio: '1 / 1' }}>
            <video ref={video} className="h-full w-full object-cover" muted playsInline />
            {!camOn ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-white/70">
                <CameraOff className="h-8 w-8" />
                <p className="text-sm">{camError ?? 'Camera is off'}</p>
                <Button variant="light" size="sm" icon={<Camera className="h-4 w-4" />} onClick={() => void startCam()}>
                  Turn camera on
                </Button>
              </div>
            ) : null}
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void lookup(code);
            }}
          >
            <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Mobile number or card code" inputMode="tel" />
            <Button type="submit" loading={looking} icon={<Search className="h-4 w-4" />} className="shrink-0">
              Find
            </Button>
          </form>
        </>
      ) : (
        <Card className="space-y-5">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-lg font-bold text-brand">{found.customer.name.charAt(0).toUpperCase()}</div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xl font-bold">{found.customer.name}</div>
              <div className="truncate text-sm text-neutral-500">{found.customer.phone ?? found.customer.email ?? ''}</div>
            </div>
            <button type="button" onClick={reset} className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-black/5" aria-label="Scan another">
              <X className="h-5 w-5" />
            </button>
          </div>
          {prog.data ? (
            <>
              <div>
                <div className="mb-2 flex items-baseline justify-between">
                  <span className="font-display text-4xl font-bold tabular-nums">
                    {found.balance}
                    <span className="text-lg text-neutral-400"> / {prog.data.goal}</span>
                  </span>
                  <span className="text-sm text-neutral-500">{prog.data.type}</span>
                </div>
                <Progress balance={found.balance} goal={prog.data.goal} />
              </div>
              {flash ? (
                <div className="flex animate-pop items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 font-semibold text-emerald-800">
                  {flash.startsWith('🎉') ? <PartyPopper className="h-5 w-5" /> : <Check className="h-5 w-5" />} {flash.replace('🎉 ', '')}
                </div>
              ) : null}
              <PassActions
                passId={found.pass_id}
                businessId={bid}
                balance={found.balance}
                program={prog.data}
                onDone={(r) => {
                  setFound({ ...found, balance: r.balance });
                  setFlash(r.kind === 'redeem' ? 'Reward given — enjoy!' : r.reward_ready ? `🎉 Reward unlocked: ${prog.data!.reward}` : `Added — their card is updating`);
                  void qc.invalidateQueries({ queryKey: ['stats', bid] });
                }}
              />
              <Button variant="ghost" className="w-full" onClick={reset}>
                Scan the next customer
              </Button>
            </>
          ) : null}
        </Card>
      )}
    </div>
  );
}
