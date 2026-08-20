import { MailCheck } from "lucide-react";
import { ResendButton } from "./resend-button";

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const { email } = await searchParams;

  return (
    <div className="text-center">
      <MailCheck className="text-primary mx-auto h-10 w-10" />
      <h1 className="mt-4 text-xl font-semibold">Check your email</h1>
      <p className="text-muted-foreground mt-2 text-sm">
        We&apos;ve sent a verification link{email ? ` to ${email}` : ""}. Click it to activate your
        account. Didn&apos;t get it? Check your spam folder.
      </p>
      <ResendButton email={email} />
    </div>
  );
}
