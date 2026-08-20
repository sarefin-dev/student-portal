import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-background flex min-h-screen flex-col items-center justify-center p-6">
      <Link href="/" className="mb-8 text-lg font-semibold tracking-tight">
        ArefinLab
      </Link>
      <div className="bg-card border-border w-full max-w-sm rounded-sm border p-8 shadow-sm">
        {children}
      </div>
    </div>
  );
}
