import { Container } from "@/components/ui/Container";

/** Readable long-form layout for the Privacy and Cookie Policy pages. */
export function LegalArticle({ updated, children }: { updated: string; children: React.ReactNode }) {
  return (
    <Container className="max-w-[820px] py-14 lg:py-20">
      <p className="text-[0.9375rem] text-muted">Last updated {updated}</p>
      <div className="mt-8 max-w-[68ch] space-y-5 text-[1.0625rem] leading-[1.75] [&_a]:font-medium [&_a]:underline [&_a]:decoration-navy/30 [&_a]:underline-offset-3 hover:[&_a]:decoration-accent [&_h2]:pt-8 [&_h2]:text-h3 [&_h2]:leading-snug [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6 [&_ul]:marker:text-accent">
        {children}
      </div>
    </Container>
  );
}
