import { ButtonLink } from "@/components/ui/button";

export default function SchemeNotFound() {
  return (
    <section className="space-y-5 py-16 text-center">
      <h1 className="text-3xl font-bold">Scheme not found</h1>
      <p className="text-muted">This link doesn’t match a published scheme.</p>
      <ButtonLink href="/schemes">Explore schemes</ButtonLink>
    </section>
  );
}
