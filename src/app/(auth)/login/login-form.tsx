"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";
import { createClient } from "@/lib/supabase/client";
import { dashboardPathForRole, type Profile } from "@/lib/profile";
import { safeRedirectPath } from "@/lib/safe-redirect";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(values: LoginInput) {
    setServerError(null);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });

    if (error || !data.user) {
      setServerError("Email or password is incorrect.");
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .single();

    const role = (profile?.role ?? "student") as Profile["role"];
    const next = safeRedirectPath(searchParams.get("next"), dashboardPathForRole(role));
    router.push(next);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label htmlFor="email" className="text-sm font-medium">
          Email
        </label>
        <input
          id="email"
          type="email"
          {...register("email")}
          className="border-input mt-1 w-full rounded-sm border bg-transparent px-3 py-2 text-sm"
        />
        {errors.email && <p className="text-destructive mt-1 text-xs">{errors.email.message}</p>}
      </div>
      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="password" className="text-sm font-medium">
            Password
          </label>
          <a href="/forgot-password" className="text-primary text-xs font-medium">
            Forgot password?
          </a>
        </div>
        <input
          id="password"
          type="password"
          {...register("password")}
          className="border-input mt-1 w-full rounded-sm border bg-transparent px-3 py-2 text-sm"
        />
        {errors.password && <p className="text-destructive mt-1 text-xs">{errors.password.message}</p>}
      </div>
      {serverError && <p className="text-destructive text-sm">{serverError}</p>}
      <button
        type="submit"
        disabled={isSubmitting}
        className="bg-primary text-primary-foreground w-full rounded-sm px-4 py-2 text-sm font-medium disabled:opacity-50"
      >
        {isSubmitting ? "Logging in..." : "Log in"}
      </button>
    </form>
  );
}
