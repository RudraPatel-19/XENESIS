import Link from "next/link";
export default function NotFound() {
  return (
    <main className="centerPage">
      <h1>Page not found</h1>
      <Link href="/home" className="btn">
        Return to Xenesis
      </Link>
    </main>
  );
}
