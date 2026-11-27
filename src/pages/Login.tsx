import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button, Input, Logo } from '@/components/ui';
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
    <div className="flex min-h-[100dvh] items-center justify-center bg-ink px-5 text-white">
      <div className="bg-grid pointer-events-none fixed inset-0 opacity-60" />
      <div className="relative w-full max-w-sm">
        <Link to="/">
          <Logo dark />
        </Link>
        <h1 className="mt-8 font-display text-4xl font-bold tracking-tight">Welcome back</h1>
        <form
          className="mt-6 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void login();
          }}
        >
          <Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="border-white/10 bg-white/[0.06] text-white placeholder:text-white/35" />
          <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="border-white/10 bg-white/[0.06] text-white placeholder:text-white/35" />
          <Button type="submit" size="lg" className="w-full" loading={busy}>
            Log in
          </Button>
        </form>
        <div className="mt-4 flex justify-between text-sm text-white/55">
          <button type="button" onClick={() => void reset()} className="hover:text-white">
            Forgot password?
          </button>
          <Link to="/start" className="font-semibold text-white hover:underline">
            Create a card
          </Link>
        </div>
      </div>
    </div>
  );
}
