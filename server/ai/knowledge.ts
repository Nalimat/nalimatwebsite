/**
 * Public Nalimat knowledge for Nali, the AI assistant.
 *
 * Built from the same files the website renders (src/content/*), so the
 * chatbot and the site never disagree: edit the content files and both update.
 * Only confirmed, public information is included. Values still marked as
 * [placeholders] are left out, exactly as the website hides them.
 *
 * The FAQ below adds answers to common questions, written only from facts
 * already published on the site. Add an entry here when a new question comes
 * up often; keep every answer verifiable.
 *
 * Imports are relative (no "@/" alias) so the Vercel function bundler can
 * resolve them without the Vite config.
 */
import { site, contactDetails } from "../../src/content/site";
import { services } from "../../src/content/services";
import { products } from "../../src/content/products";
import { industries } from "../../src/content/industries";
import { about } from "../../src/content/about";
import { reasons, processSteps } from "../../src/content/approach";
import { technologies } from "../../src/content/technologies";
import { roles } from "../../src/content/careers";

/** Website pages the assistant may link to (relative links open on this site). */
const pages = [
  { path: "/", label: "Home" },
  { path: "/about", label: "About NALIMAT" },
  { path: "/services", label: "Services" },
  { path: "/products", label: "Products (Invoicy and Studata)" },
  { path: "/industries", label: "Who we work with" },
  { path: "/careers", label: "Careers" },
  { path: "/contact", label: "Contact form" },
  { path: "/contact?topic=project", label: "Start a project (contact form, topic preselected)" },
  { path: "/contact?topic=product&product=invoicy", label: "Ask about Invoicy (contact form, prefilled)" },
  { path: "/contact?topic=product&product=studata", label: "Ask about Studata (contact form, prefilled)" },
];

/** Questions visitors are likely to ask, answered only from published facts. */
const faq: { q: string; a: string }[] = [
  {
    q: "How do I start a project with NALIMAT?",
    a: "Use the contact form at /contact?topic=project. Describe what you want to build (website, mobile app, business software or design), who it is for, and any timeline. The team replies to enquiries sent through the form.",
  },
  {
    q: "How much does a project cost?",
    a: "Pricing is not published. It depends on the project's scope, so the team discusses it after an enquiry. NALIMAT aims for affordable, scalable solutions.",
  },
  {
    q: "Can I use or buy Invoicy today?",
    a: "Not yet. Invoicy is currently being developed and is not available to buy or download. Visitors can ask about it or register interest through /contact?topic=product&product=invoicy.",
  },
  {
    q: "When will Studata launch?",
    a: "No launch date has been announced. Studata is an upcoming project; its feature list describes potential features, not a finished product.",
  },
  {
    q: "Does NALIMAT have case studies, clients or testimonials?",
    a: "None are published yet. Do not name clients or describe past projects.",
  },
  {
    q: "What is NALIMAT's email, phone number or office address?",
    a: "These are not published on the website yet. The contact form at /contact is the way to reach the team.",
  },
  {
    q: "Is NALIMAT hiring?",
    a: "Open roles are listed on /careers when there are any. The careers page also accepts general applications.",
  },
];

function bullet(lines: string[]) {
  return lines.map((l) => `- ${l}`).join("\n");
}

function buildKnowledge() {
  const contact = [
    contactDetails.email ? `Email: ${contactDetails.email}` : null,
    contactDetails.phone ? `Phone: ${contactDetails.phone}` : null,
    contactDetails.address ? `Address: ${contactDetails.address.join(", ")}` : null,
    contactDetails.hours ? `Hours: ${contactDetails.hours}` : null,
  ].filter(Boolean) as string[];

  const sections = [
    `## Company
Name: ${site.name} (also written NALIMAT or Nalimat). Website: ${site.url}
Tagline: "${site.tagline}"
Brand line: "Rooted in Tamil. Built for Business."
Description: ${site.description}
${about.story.join("\n")}
Mission: ${about.mission}
Vision: ${about.vision}
Facts:
${bullet(about.facts.map((f) => `${f.label}: ${f.value}`))}
Values:
${bullet(about.values.map((v) => `${v.title}: ${v.body}`))}
Why choose NALIMAT:
${bullet(reasons.map((r) => `${r.title}: ${r.body}`))}`,

    `## Services (the complete list; NALIMAT offers no other services)
${bullet(services.map((s) => `${s.name}: ${s.summary}${s.includes.length ? ` Includes: ${s.includes.join("; ")}.` : ""}`))}
Delivery process, in order:
${bullet(processSteps.map((p, i) => `${i + 1}. ${p.title}: ${p.body}`))}
Technologies the team works with:
${bullet(technologies.map((t) => `${t.area}: ${t.items.join(", ")}`))}`,

    `## Who NALIMAT works with
${bullet(industries.map((i) => `${i.name}: ${i.summary}`))}`,

    `## Products (NALIMAT's own software)
${products
  .map(
    (p) => `### ${p.name}: ${p.category}
Status: ${p.status}${p.status === "Available" ? "" : " (not available to use or buy yet)"}
Tagline: ${p.tagline}
Description: ${p.description}
Audience: ${p.audience}
${p.featuresLabel}${p.status === "Available" ? "" : " (planned; the final feature set is not confirmed)"}:
${bullet(p.capabilities)}
Statement: ${p.statement}
${p.url ? `Product site: ${p.url}` : "No public product site or demo link yet."}`,
  )
  .join("\n\n")}
No public documentation, pricing, release dates, user guides or downloads exist yet for these products.`,

    `## Contact and project enquiries
${contact.length ? bullet(contact) : "No email address, phone number or office address is published yet. Visitors reach the team through the contact form."}
Contact form topics: Start a project, Product demo, Product question, Partnership, Careers, General enquiry.
The visitor fills in and sends the form themselves. Nali cannot send enquiries.
${roles.length ? `Open roles: ${roles.map((r) => `${r.title} (${r.type}, ${r.location})`).join("; ")}` : "No open roles are published right now."}`,

    `## Website pages
${bullet(pages.map((p) => `${p.label}: ${p.path}`))}`,

    `## Frequently asked questions
${faq.map((f) => `Q: ${f.q}\nA: ${f.a}`).join("\n\n")}`,
  ];

  return sections.join("\n\n");
}

/** Computed once per server instance; the content only changes on redeploy. */
export const nalimatKnowledge = buildKnowledge();
