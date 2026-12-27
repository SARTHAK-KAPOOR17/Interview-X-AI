import PracticeNav from "@/components/coding-practice/PracticeNav";
export default function CodingPracticeLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-[calc(100vh-4rem)] bg-well text-ink"><PracticeNav/>{children}</div>;
}
