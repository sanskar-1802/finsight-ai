import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Forgot password | FinSight AI" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="text-3xl font-bold">Reset your password</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
        Password reset by email is not available yet, because this app does not send email. If you signed up with Google, use Continue with Google. Otherwise, create a new account with the same details.
      </p>
      <div className="mt-6 flex flex-wrap gap-2.5">
        <Button asChild>
          <Link href="/login">
            <ArrowLeftIcon size={16} aria-hidden="true" />
            Back to sign in
          </Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/signup">Create an account</Link>
        </Button>
      </div>
    </>
  );
}
