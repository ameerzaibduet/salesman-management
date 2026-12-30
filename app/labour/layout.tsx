import { requireRole } from "@/lib/session";
import { Shell } from "@/components/Shell";

export default async function LabourLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireRole("labour");
  return (
    <Shell title="My Work" name={profile.full_name} links={[{ href: "/labour/dashboard", label: "Dashboard" }, { href: "/labour/orders", label: "Book Orders" }]}>
      {children}
    </Shell>
  );
}
