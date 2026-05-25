'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useAuth } from '@/components/auth/AuthProvider';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { Spinner } from '@/components/ui/Spinner';
import { signOutUser } from '@/lib/firebase/auth';
import { formatDate } from '@/lib/utils/formatters';

export default function ProfilePage() {
  const { user, idToken, loading: authLoading } = useAuth();
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [recCount, setRecCount] = useState<number | null>(null);

  useEffect(() => {
    if (user) setName(user.displayName || '');
  }, [user]);

  useEffect(() => {
    if (!idToken) return;
    fetch('/api/analytics', { headers: { Authorization: `Bearer ${idToken}` } })
      .then((res) => res.json())
      .then((data) => { if (data.analytics) setRecCount(data.analytics.totalRecommendations); })
      .catch(() => null);
  }, [idToken]);

  const handleSave = async () => {
    if (!idToken) return;
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/user', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
      } else {
        setError('Failed to update profile');
      }
    } catch {
      setError('Network error');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    router.push('/');
  };

  if (authLoading) {
    return <div className="flex min-h-96 items-center justify-center"><Spinner size="lg" /></div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mb-4 text-6xl">👤</div>
        <h2 className="mb-4 text-2xl font-bold text-gray-900">Sign In Required</h2>
        <Button onClick={() => router.push('/login')} size="lg">Sign In</Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900">👤 Profile</h1>

      {success && <Alert type="success">Profile updated successfully!</Alert>}
      {error && <Alert type="error">{error}</Alert>}

      <Card>
        <div className="mb-6 flex items-center gap-4">
          {user.photoURL ? (
            <Image src={user.photoURL} alt="Profile" width={72} height={72} className="rounded-full border-4 border-green-400" />
          ) : (
            <div className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-green-600 text-3xl font-bold text-white">
              {(user.displayName || user.email || 'U')[0].toUpperCase()}
            </div>
          )}
          <div>
            <h2 className="text-xl font-bold text-gray-900">{user.displayName || 'Farmer'}</h2>
            <p className="text-gray-500">{user.email || user.phoneNumber}</p>
            <p className="mt-1 text-xs text-gray-400">Member since {formatDate(new Date(user.metadata.creationTime || ''))}</p>
          </div>
        </div>

        <div className="mb-6 grid grid-cols-3 gap-3 rounded-xl bg-gray-50 p-3">
          <div className="text-center">
            <p className="text-2xl font-bold text-green-600">{recCount ?? '—'}</p>
            <p className="text-xs text-gray-500">Recommendations</p>
          </div>
          <div className="border-x border-gray-200 text-center">
            <p className="text-2xl font-bold text-blue-600">{user.emailVerified ? '✓' : '—'}</p>
            <p className="text-xs text-gray-500">Verified</p>
          </div>
          <div className="text-center">
            <p className="text-2xl">🌾</p>
            <p className="text-xs text-gray-500">Farmer</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Full Name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-gray-200 px-3 py-2" placeholder="Your name" />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Email / Phone</label>
            <input type="text" value={user.email || user.phoneNumber || ''} disabled className="w-full cursor-not-allowed rounded-lg border border-gray-200 px-3 py-2 opacity-50" />
          </div>

          <div className="flex gap-3">
            <Button variant="primary" onClick={handleSave} loading={saving} fullWidth>Save Changes</Button>
            <Button variant="danger" onClick={handleSignOut}>Sign Out</Button>
          </div>
        </div>
      </Card>

      <Card>
        <h3 className="mb-3 font-semibold text-gray-900">Quick Actions</h3>
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: '🌾 New Recommendation', href: '/dashboard' },
            { label: '📋 History', href: '/history' },
            { label: '📊 Analytics', href: '/analytics' },
            { label: '🏠 Home', href: '/' },
          ].map((link) => (
            <button key={link.href} onClick={() => router.push(link.href)} className="rounded-xl bg-gray-50 p-3 text-left text-sm font-medium transition-colors hover:bg-green-50 hover:text-green-700">{link.label}</button>
          ))}
        </div>
      </Card>
    </div>
  );
}