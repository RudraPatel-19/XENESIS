import { Auth } from "@/components/Auth";
export const metadata = {
  title: "Xenesis | Administrator sign-in",
  robots: { index: false, follow: false },
};
export default function AdminAccess() {
  return <Auth adminOnly />;
}
