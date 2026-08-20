import Link from "next/link";
import { RegisterForm } from "./register-form";

export default function RegisterPage() {
  return (
    <div>
      <h1 className="text-xl font-semibold">Create your account</h1>
      <p className="text-muted-foreground mt-1 mb-6 text-sm">
        Enroll in courses and track your progress.
      </p>
      <RegisterForm />
      <p className="text-muted-foreground mt-6 text-center text-sm">
        Already have an account?{" "}
        <Link href="/login" className="text-primary font-medium">
          Log in
        </Link>
      </p>
    </div>
  );
}
