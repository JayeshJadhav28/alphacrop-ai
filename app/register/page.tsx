"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { registerWithEmail, loginWithGoogle } from "@/lib/auth";

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleRegister = async () => {
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      await registerWithEmail(email, password);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleRegister = () => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);

    loginWithGoogle()
      .then(() => router.push('/dashboard'))
      .catch((err) => setError(err instanceof Error ? err.message : 'Google sign-in failed.'))
      .finally(() => setSubmitting(false));
  };

  return (
    <div className="flex min-h-screen">
      <div className="relative hidden w-1/2 overflow-hidden text-white p-12 lg:flex flex-col justify-center">
        <div className="absolute inset-0 h-full w-full">
          <video
            className="h-full w-full object-cover"
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
          >
            <source src="/videos/landing-bg.mp4" type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-emerald-950/70" />
        </div>
        <div className="relative z-10">
          <h1 className="text-4xl font-bold leading-tight">Grow with AlphaCrop AI</h1>
          <p className="mt-4 text-lg text-emerald-50">Create your farm account and get personalized recommendations.</p>
        </div>
      </div>

      <div className="w-1/2 flex items-center justify-center bg-green-50">
        <div className="bg-white p-8 rounded-xl shadow-md w-96">
          <h2 className="text-2xl font-semibold mb-6">Create your account</h2>

          <button
            type="button"
            onClick={handleGoogleRegister}
            disabled={submitting}
            className="w-full border py-2 rounded mb-4 disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Continue with Google'}
          </button>

          <input
            type="email"
            placeholder="Email"
            className="w-full border p-2 rounded mb-3"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <input
            type="password"
            placeholder="Password"
            className="w-full border p-2 rounded mb-3"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <input
            type="password"
            placeholder="Confirm password"
            className="w-full border p-2 rounded mb-3"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />

          <button
            type="button"
            onClick={handleRegister}
            disabled={submitting}
            className="w-full bg-green-600 text-white py-2 rounded disabled:opacity-60"
          >
            {submitting ? "Creating account..." : "Create account"}
          </button>

          {error && (
            <p className="mt-4 text-sm text-red-600">{error}</p>
          )}

          <p className="text-sm mt-4">
            Already have an account?{" "}
            <Link href="/login" className="text-green-700">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
