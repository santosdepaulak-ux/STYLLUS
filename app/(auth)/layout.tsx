export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-screen flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md animate-rise">{children}</div>
    </div>
  );
}
