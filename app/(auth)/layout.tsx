import { Logo } from "@/components/brand/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-screen relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8">
      <div className="auth-orb auth-orb-blue" aria-hidden />
      <div className="auth-orb auth-orb-red" aria-hidden />
      <div className="auth-orb auth-orb-shine" aria-hidden />
      <div className="auth-pole" aria-hidden />
      <div className="relative z-10 w-full max-w-md animate-rise">
        <div className="auth-card">
          <Logo variant="hero" priority />
          <div className="mt-5">{children}</div>
        </div>
      </div>
    </div>
  );
}
