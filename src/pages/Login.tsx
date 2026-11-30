import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button, Input, Logo, TmMark } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/lib/session';

export default function Login() {
  const navigate = useNavigate();
  const { session, business, loadingBusinesses } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (session && !loadingBusinesses) navigate(business ? '/app' : '/start', { replace: true });
  }, [session, business, loadingBusinesses, navigate]);

  const login = async () => {
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) toast.error(/invalid/i.test(error.message) ? 'That email and password don’t match' : error.message);
  };
  const reset = async () => {
    if (!email.trim()) return toast.error('Type your email first');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/login` });
    if (error) toast.error(error.message);
    else toast.success('Check your inbox for a reset link');
  };

  return (
    <div className="min-h-[100dvh] bg-white text-ink lg:grid lg:grid-cols-2">
      <div className="flex min-h-[100dvh] flex-col px-5 sm:px-10 lg:px-16">
        <header className="flex h-20 items-center">
          <Link to="/">
            <Logo />
          </Link>
        </header>
        <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center pb-16">
          <h1 className="text-4xl font-extrabold tracking-[-0.03em] sm:text-5xl">Welcome back</h1>
          <p className="mt-3 text-ink/60">Log in to manage your card, your customers and your messages.</p>
          <form
            className="mt-8 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              void login();
            }}
          >
            <Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
            <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" />
            <Button type="submit" size="lg" className="w-full" loading={busy}>
              Log in
            </Button>
          </form>
          <div className="mt-5 flex justify-between text-sm font-semibold text-ink/55">
            <button type="button" onClick={() => void reset()} className="hover:text-ink">
              Forgot password?
            </button>
            <Link to="/start" className="text-brand-deep hover:underline">
              Create a card
            </Link>
          </div>
        </main>
      </div>
      <div className="relative hidden overflow-hidden bg-brand-deep lg:flex lg:flex-col lg:items-center lg:justify-center lg:p-16">
        <div className="bg-grid absolute inset-0 opacity-70" />
        <div className="absolute -right-32 -top-32 h-[420px] w-[420px] rounded-full bg-brand/40 blur-[110px]" />
        <div className="relative max-w-md text-white">
          <TmMark className="h-16 w-[72px]" />
          <p className="mt-8 text-4xl font-extrabold leading-tight tracking-[-0.02em]">Every visit counts. Every customer comes back.</p>
          <p className="mt-4 text-lg text-white/70">Wallet loyalty cards and texts, from Text Management.</p>
        </div>
      </div>
    </div>
  );
}
