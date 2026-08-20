"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { resetPasswordSchema, type ResetPasswordInput } from "@/lib/validations/auth";
import { createClient } from "@/lib/supabase/client";

export function ResetPasswordForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({ resolver: zodResolver(resetPasswordSchema) });

  async function onSubmit(values: ResetPasswordInput) {
    setServerError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: values.password });
    if (error) {
      setServerError(
        "This reset link may have expired. Request a new one from the forgot-password page.",
      );
      return;
    }
    router.push("/login");
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label htmlFor="password" className="text-sm font-medium">
          New password
        </label>
        <input
          id="password"
          type="password"
          {...register("password")}
          className="border-input mt-1 w-full rounded-sm border bg-transparent px-3 py-2 text-sm"
        />
        {errors.password && <p className="text-destructive mt-1 text-xs">{errors.password.message}</p>}
      </div>
      <div>
        <label htmlFor="confirmPassword" className="text-sm font-medium">
          Confirm new password
        </label>
        <input
          id="confirmPassword"
          type="password"
          {...register("confirmPassword")}
          className="border-input mt-1 w-full rounded-sm border bg-transparent px-3 py-2 text-sm"
        />
        {errors.confirmPassword && (
          <p className="text-destructive mt-1 text-xs">{errors.confirmPassword.message}</p>
        )}
      </div>
      {serverError && <p className="text-destructive text-sm">{serverError}</p>}
      <button
        type="submit"
        disabled={isSubmitting}
        className="bg-primary text-primary-foreground w-full rounded-sm px-4 py-2 text-sm font-medium disabled:opacity-50"
      >
        {isSubmitting ? "Saving..." : "Save new password"}
      </button>
    </form>
  );
}
