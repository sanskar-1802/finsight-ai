import type { Metadata } from "next";
import { SignupForm } from "@/components/auth-forms";
import { features } from "@/lib/env";

export const metadata: Metadata = { title: "Create an account | FinSight AI" };

export default function SignupPage() {
  return <SignupForm google={features.googleSignIn} persistent={features.database} />;
}
