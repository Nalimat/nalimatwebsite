import { contactDetails, site } from "@/content/site";
import { PageHeader } from "@/components/sections/PageHeader";
import { LegalArticle } from "@/components/sections/LegalArticle";
import { AppLink as Link } from "@/components/ui/AppLink";
import { pageMetadata } from "@/lib/seo";
import { Seo } from "@/components/layout/Seo";

const metadata = pageMetadata({
  title: "Privacy Policy",
  description:
    "How NALIMAT Technology handles the details you share through our website: contact enquiries, the Nalimat AI assistant and optional analytics.",
  path: "/privacy",
  crumb: "Privacy Policy",
});

/** Describes only what the website actually does (see server/contact.ts, server/chat.ts, src/lib/analytics.ts). */
export default function PrivacyPage() {
  const contact = contactDetails.email ? (
    <a href={`mailto:${contactDetails.email}`}>{contactDetails.email}</a>
  ) : (
    <Link href="/contact">our contact page</Link>
  );

  return (
    <>
      <Seo {...metadata} />
      <PageHeader
        eyebrow="Legal"
        title="Privacy Policy"
        intro="What information this website collects, why, and the choices you have."
      />
      <LegalArticle updated="3 December 2026">
        <p>
          This policy explains how {site.name} (&ldquo;we&rdquo;, &ldquo;us&rdquo;) handles information when you visit{" "}
          {site.url.replace("https://", "")}. We collect as little as we can, and we never sell your information.
        </p>

        <h2>Enquiries through the contact form</h2>
        <p>
          When you send an enquiry we receive your name, email address, the topic and your message, plus your business
          name and phone number if you add them. We use these details only to reply to you and follow up on your
          request. They are delivered to the tools we use to manage enquiries and are not shared for anyone else&rsquo;s
          marketing.
        </p>

        <h2>The Nalimat AI assistant</h2>
        <p>
          Messages you type into Nalimat AI are sent to the AI service that powers it (currently Anthropic) so it can
          write an answer. We do not keep a copy of your conversation, and our logs never include what you write. To
          prevent misuse we limit how many messages can be sent; for this we briefly keep a one-way coded form of your
          IP address in memory, not the address itself. Please don&rsquo;t share sensitive personal information in the
          chat.
        </p>

        <h2>Analytics, only with your permission</h2>
        <p>
          If you allow analytics cookies, we use Google Analytics to understand which pages are visited and how the
          website is used: for example pages viewed, the type of device and browser, and an approximate location. We
          never send your name, email address, phone number or messages to Google. If you do not allow analytics, Google
          Analytics is not loaded at all.
        </p>

        <h2>Technical information</h2>
        <p>
          Like any website, the servers that deliver this site may record basic technical details of each request, such
          as the IP address, browser and time, to keep the site secure and running.
        </p>

        <h2>Cookies</h2>
        <p>
          The <Link href="/cookies">Cookie Policy</Link> lists every cookie and browser storage item this site uses. You
          can change your choice at any time with &ldquo;Cookie settings&rdquo; at the bottom of every page.
        </p>

        <h2>Your choices and rights</h2>
        <ul>
          <li>Ask us what information we hold about you, and ask us to correct or delete it.</li>
          <li>Withdraw your analytics consent at any time from &ldquo;Cookie settings&rdquo;.</li>
          <li>Ask us any question about this policy.</li>
        </ul>
        <p>To make a request, contact us through {contact}.</p>

        <h2>Changes to this policy</h2>
        <p>
          If the way we handle information changes, we will update this page and the date at the top. If the cookies we
          use change, we will ask for your consent again.
        </p>
      </LegalArticle>
    </>
  );
}
