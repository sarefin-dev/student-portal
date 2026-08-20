import { ForgotPasswordForm } from "./forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <div>
      <h1 className="text-xl font-semibold">Reset your password</h1>
      <p className="text-muted-foreground mt-1 mb-6 text-sm">
        Enter your email and we&apos;ll send you a reset link.
      </p>
      <ForgotPasswordForm />
    </div>
  );
}
