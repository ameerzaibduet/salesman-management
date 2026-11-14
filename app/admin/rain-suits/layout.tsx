import { RainNav } from "@/components/RainNav";

export default function RainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <RainNav />
      {children}
    </>
  );
}
