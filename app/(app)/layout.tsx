import { Sidebar } from "@/components/app-shell/sidebar";
import { Providers } from "@/components/providers";
import { requireContext } from "@/lib/context";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile, user } = await requireContext();
  const companyName = profile?.businessName ?? user.name;
  const companyDetail = profile ? `${profile.industry}, ${profile.location}` : "Profile not set up";

  return (
    <Providers>
      <a
        href="#main"
        className="absolute top-3 -left-[9999px] z-10 rounded-md bg-brand px-3.5 py-2.5 font-semibold text-brand-foreground focus:left-3"
      >
        Skip to content
      </a>
      <div className="flex min-h-dvh flex-col bg-background md:flex-row">
        <Sidebar companyName={companyName} companyDetail={companyDetail} />
        <main id="main" className="min-w-0 flex-1 px-4 pt-6 pb-12 sm:px-6 md:pt-8 lg:px-8">
          <div className="mx-auto max-w-[1240px]">{children}</div>
        </main>
      </div>
    </Providers>
  );
}
