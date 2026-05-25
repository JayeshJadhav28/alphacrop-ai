"use client";

import { useState } from "react";
import { loginWithEmail, loginWithGoogle } from "@/lib/auth";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await loginWithEmail(email, password);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = () => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);

    // Call sign-in without awaiting to preserve the user gesture for popup
    loginWithGoogle()
      .then(() => router.push("/dashboard"))
      .catch((err) => setError(err instanceof Error ? err.message : "Google sign-in failed."))
      .finally(() => setSubmitting(false));
  };

  return (
    <div className="flex min-h-screen">
      {/* Left Banner */}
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
          <h1 className="text-4xl font-bold leading-tight">Building trust, one harvest at a time</h1>
          <p className="mt-4 text-lg text-emerald-50">Join farmers building financial identity.</p>
        </div>
      </div>

      {/* Right Form */}
      <div className="w-1/2 flex items-center justify-center bg-green-50">
        <div className="bg-white p-8 rounded-xl shadow-md w-96">
          <h2 className="text-2xl font-semibold mb-6">Welcome back</h2>

          <button
            onClick={handleGoogleLogin}
            disabled={submitting}
            className="w-full border py-2 rounded mb-4 disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Continue with Google'}
          </button>

          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

          <input
            type="email"
            placeholder="Email"
            className="w-full border p-2 rounded mb-3"
            onChange={(e) => setEmail(e.target.value)}
          />

          <input
            type="password"
            placeholder="Password"
            className="w-full border p-2 rounded mb-3"
            onChange={(e) => setPassword(e.target.value)}
          />

          <button
            onClick={handleLogin}
            disabled={submitting}
            className="w-full bg-green-600 text-white py-2 rounded disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>

          <p className="text-sm mt-4">
            Don’t have an account?{" "}
            <a href="/register" className="text-green-700">
              Create one
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
