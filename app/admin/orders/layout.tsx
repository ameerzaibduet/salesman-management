import { NavLinks } from "@/components/NavLinks";

export default function OrdersLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <nav aria-label="Orders" className="no-scrollbar flex gap-1 overflow-x-auto text-sm">
        <NavLinks
          links={[
            { href: "/admin/orders", label: "All orders" },
            { href: "/admin/orders/book", label: "Book orders" },
            { href: "/admin/orders/check", label: "Entry check" },
            { href: "/admin/orders/accounts", label: "PostEx tokens" },
          ]}
        />
      </nav>
      {children}
    </>
  );
}
