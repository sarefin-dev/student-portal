import { ResetPasswordForm } from "./reset-password-form";

export default function ResetPasswordPage() {
  return (
    <div>
      <h1 className="text-xl font-semibold">Set a new password</h1>
      <p className="text-muted-foreground mt-1 mb-6 text-sm">Choose a new password for your account.</p>
      <ResetPasswordForm />
    </div>
  );
}
