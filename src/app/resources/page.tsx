import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { Scale, Download, ExternalLink, Lock, Building2, ShieldCheck, Sparkles, Megaphone } from "lucide-react";
import SeychellesFlag from "@/components/SeychellesFlag";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { archivedAnnouncements, type Announcement, type ArchiveTarget } from "@/data/announcements";
import { getAnnouncements, getResources, type StoredResource } from "@/lib/kv";
import { storedFirst } from "@/lib/merge";

export const metadata: Metadata = {
  title: "Resources",
  description:
    "STC price lists, FTC notices, and Seychelles retail laws — official documents and compliance resources for RAS members.",
  alternates: { canonical: "https://ras.sc/resources" },
};

const breadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: "https://ras.sc" },
    { "@type": "ListItem", position: 2, name: "Resources", item: "https://ras.sc/resources" },
  ],
};

const categories: Category[] = [
  {
    id: "ras",
    icon: Megaphone,
    title: "RAS Notices & Member Benefits",
    description: "Past notices, meetings, and member offers from the Retailers Association of Seychelles.",
    resources: [],
  },
  {
    id: "ftc",
    icon: ShieldCheck,
    title: "FTC Notices & Regulatory Updates",
    description: "Press releases and enforcement notices from the Fair Trading Commission of Seychelles.",
    resources: [
      {
        title: "Minutes — RAS × FTC Meeting, 1 June 2026",
        description: "Formally signed minutes of the meeting between the RAS Executive Committee and the Fair Trading Commission. Covers the RRP clarification, STC tied/bundled sales complaint, and SIBA wholesale licensing concerns. Signed by the RAS Chairman and FTC Head of Competition on 10 June 2026.",
        type: "PDF",
        access: "member",
        href: "/docs/RAS%20Minutes%20of%20FTC%20Meeting.pdf",
        summary: [
          {
            section: "Recommended Retail Price (RRP)",
            points: [
              "RRP is a recommendation only — you are not required to sell at that price.",
              "You have the full legal right to independently set your own selling prices.",
              "RRP may only appear on the product itself — not on posters, shelf displays, stickers on chillers, or any promotional materials.",
              "Displaying your own selling price alongside the RRP does not constitute dual pricing.",
              "Supplier-applied RRP markings must not be altered, removed, covered, or modified.",
              "Compliance deadline for manufacturers, distributors, and wholesalers: 24 August 2026.",
            ],
          },
          {
            section: "STC Tied/Bundled Sales Complaint",
            points: [
              "RAS formally complained to FTC about STC requiring purchase of unwanted products (e.g., soya bean oil) to access popular items.",
              "FTC investigation is ongoing — STC claims the practice has since been discontinued.",
              "RAS is not seeking penalties; it only requests that affected members be permitted to return unsold soya bean oil stock.",
              "FTC confirmed: complaints can be filed based on verbal arrangements alone — written evidence is not required.",
              "Similar allegations were raised against IFS; FTC is investigating those separately.",
            ],
          },
          {
            section: "Wholesale Licensing (SIBA)",
            points: [
              "RAS raised concerns about wholesalers engaging in retail sales without holding the appropriate retail licence.",
              "FTC will liaise with the Seychelles Licensing Authority (SLA) to clarify licence requirements.",
              "RAS to meet with SLA once a date is confirmed — further updates will follow.",
            ],
          },
        ],
      },
      { title: "FTC Press Release — Enforcement of Recommended Resale Price (RRP) Provisions", description: "The Fair Trading Commission clarifies Section 127(5) of the Fair Trading Act 2022: RRPs must appear on the product only — not on posters, shelf displays, or stickers affixed to chillers. Retailers retain the right to independently set their own resale prices. Date of commencement: 23 February 2026. Deadline for full compliance: 24 August 2026.", type: "Image", access: "public", href: "/images/FTCpressrelease.jpg" },
    ],
  },
  {
    id: "stc",
    icon: Building2,
    title: "STC Notices & Price Lists",
    description: "Official notices, press releases, and Maximum Retail Price lists from the Seychelles Trading Corporation.",
    resources: [
      { title: "STC Press Release — Category 1 Product Expansion", description: "STC expands Category 1 essential product list to include pasta, juice, tea, corn flakes, liquid milk, chicken franks, long life yogurt, biscuits, and household essentials. Dated 20 February 2026.", type: "Image", access: "public", href: "/images/stcpressrelease.jpeg" },
      { title: "STC Revised Category 1 MRP — Food Essentials", description: "Revised MRP for lentils, margarine, milk powder, salt (SCR 3.00), white sugar (SCR 17.50), sunflower oil (SCR 25.60), rice, flour, pasta, juice, tea, corn flakes, and perishables.", type: "Image", access: "member", href: "/images/stccataegoryrevised1.jpeg" },
      { title: "STC Revised Category 1 MRP — Household Essentials", description: "Revised MRP for liquid milk (SCR 20.00), chicken franks, long life yogurt, biscuits, toilet paper, baby diapers (Confy range), adult diapers, baby wipes, and dishwashing paste.", type: "Image", access: "member", href: "/images/stcproduct1.jpeg" },
      { title: "STC Delivery Schedule — Tuesday & Thursday (North Mahé)", description: "New STC delivery routes: Bel Ombre, Beau Vallon, St Louis, Glasic, Anse Etoile, Perseverance, English River, Central Victoria, Bel Air, Mont Fleuri, Plaisance, Les Mamelles, Cascade, Pointe Laure.", type: "Image", access: "member", href: "/images/stc1.jpeg" },
      { title: "STC Delivery Schedule — Wednesday & Friday (South & Central Mahé)", description: "New STC delivery routes: La Louise, Fair View, La Misere, Grand Anse, Anse Boileau, Anse Aux Pins, Au Cap, Anse Royale, Anse Forbans, Takamaka. Orders via WhatsApp before 1:00 PM two days prior.", type: "Image", access: "member", href: "/images/stc2.jpeg" },
    ],
  },
  {
    id: "laws",
    icon: Scale,
    title: "Laws & Regulations",
    description: "Key legislation and regulatory orders that directly affect retail operations in Seychelles.",
    resources: [
      { title: "Seychelles Pension Fund (Amendment) Act, 2026 (Act 27 of 2026)", description: "In force from 1 January 2027. Workers who are not Seychellois citizens must join the Pension Fund as non-Seychellois members, with employer contributions for them as for citizens. Employers must submit an electronic payroll to the Fund every month — a surcharge applies for each month it is missing. Unpaid contributions can be recovered by garnishee notice after a written demand (at least 30 days to pay or object). Non-Seychellois members with 6+ months of contributions get a lump sum with interest at pensionable age or on death. Gazetted 22 December 2026.", type: "PDF", access: "public", href: "/docs/seychelles-pension-fund-amendment-act-2026.pdf" },
      { title: "Quota System for Recruitment of Migrant Workers — January 2027", description: "Revised GOP quota system from the Ministry of Employment and Human Resource Planning. Retail quotas: over the counter 2, corner shop 4, mini-market 6, supermarket 8 migrant workers; hypermarket/department store 40% of total workforce. Also covers the Certificate of Entitlement, posts reserved for Seychellois and the 4-month Certificate of Approval validity.", type: "PDF", access: "public", href: "/docs/quota-system-migrant-workers-jan-2027.pdf" },
      { title: "National Labour Migration Policy 2027–2030", description: "Ministry of Employment and Human Resource Planning policy on the governance of labour migration, protecting the rights of all workers, skills transfer and localisation, and fair, ethical recruitment. The Retailers Association is a core member of the Non-Seychellois Employment Committee (NSEC) that monitors it.", type: "PDF", access: "public", href: "/docs/national-labour-migration-policy-2027-2030.pdf" },
      { title: "National Employment Policy 2027–2030", description: "Ministry of Employment and Human Resource Planning framework for 2027–2030, built on eight strategic priorities including youth employment, labour migration and localisation, decent work and safe workplaces, and productivity and the future of work.", type: "PDF", access: "public", href: "/docs/national-employment-policy-2027-2030.pdf" },
      { title: "GSP Price List — Effective 1 June 2026", description: "GSP private firm price list effective from 1st June 2026. Reference pricing for goods supplied by GSP.", type: "PDF", access: "member", href: "/docs/GSP%20Price%20List%20w.e.f_%201st%20Jun%202026.pdf" },
      { title: "Control of Supplies and Services Order 2026", description: "Maximum wholesale and retail mark-up now in effect. Category 1: 15% maximum margin. Category 2: 18% maximum margin (temporary — valid until 6 March 2027).", type: "PDF", access: "member", href: "/docs/SI%208%202026%20-%20Control%20of%20Supplies%20and%20Services%20(Maximum%20Wholesale%20and%20Retail%20Mark-up)%20Order%202026%20(1).pdf" },
      { title: "Competition Law in Seychelles", description: "Essential guide to competition law applicable to Seychelles retailers — anti-competitive practices, fair pricing obligations, and regulatory requirements.", type: "PDF", access: "member", href: "/docs/Competition-Law-in-Seychelles-148-x-210-mm-1.pdf" },
    ],
  },
];

type ResourceSummaryGroup = { section: string; points: string[] };
type Resource = {
  title: string;
  description: string;
  type: string;
  access: string;
  href: string | null;
  date?: string;
  summary?: ResourceSummaryGroup[];
};
// Documents added through the bot (stored in Blob) render like the built-in ones.
function toStoredResourceCard(r: StoredResource): Resource {
  return { title: r.title, description: r.description, type: r.type, access: r.access, href: r.href, date: r.date };
}

type Category = {
  id: ArchiveTarget;
  icon: React.ElementType;
  title: string;
  description: string;
  resources: Resource[];
};

// Announcements that rolled off the homepage carousel, shown as resource cards.
function toResource(a: Announcement): Resource {
  return {
    title: a.title,
    description: a.description,
    date: a.date,
    type: a.preview.type === "pdf" ? "PDF" : "Image",
    access: a.access,
    href: a.preview.type === "image" || a.preview.type === "pdf" ? a.preview.src : a.href,
  };
}

function ResourceAction({ resource, showAll }: Readonly<{ resource: Resource; showAll: boolean }>) {
  const canAccess = resource.access === "public" || showAll;
  if (!canAccess) {
    return (
      <div className="flex items-center gap-2">
        <Lock className="h-3.5 w-3.5 text-[#0D3572]/40" />
        <Link href="/sign-in" className="text-xs text-[#0D3572] font-medium hover:text-[#C9A227] transition-colors">
          Sign in to download
        </Link>
      </div>
    );
  }
  if (!resource.href) {
    return (
      <Button size="sm" variant="outline" className="self-start border-gray-200 text-gray-400 gap-1.5 cursor-default" disabled>
        <Download className="h-3.5 w-3.5" />Coming soon
      </Button>
    );
  }
  return (
    <a href={resource.href} target="_blank" rel="noopener noreferrer" download={resource.type === "PDF" || resource.type === "DOCX"}>
      <Button size="sm" variant="outline" className="self-start border-[#0D3572]/30 text-[#0D3572] hover:bg-[#0D3572] hover:text-white gap-1.5">
        {resource.type === "Link" || resource.type === "Image" ? (
          <><ExternalLink className="h-3.5 w-3.5" />{resource.type === "Image" ? "View" : "Visit"}</>
        ) : (
          <><Download className="h-3.5 w-3.5" />Download</>
        )}
      </Button>
    </a>
  );
}

function ResourceCard({ resource, showAll }: Readonly<{ resource: Resource; showAll: boolean }>) {
  const canAccess = resource.access === "public" || showAll;
  return (
    <Card className="bg-white border border-[#0D3572]/10 shadow-sm hover:shadow-md transition-shadow">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-[#0D3572] text-sm font-semibold leading-snug">
            {resource.title}
          </CardTitle>
          <div className="flex items-center gap-1.5 shrink-0">
            <Badge variant="outline" className="text-xs border-gray-300 text-gray-500">
              {resource.type}
            </Badge>
            {resource.access === "member" && (
              <Badge className="text-xs bg-[#0D3572] text-white">Members</Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {resource.date && <p className="text-xs text-gray-400 font-medium">{resource.date}</p>}
        {canAccess && (
          <CardDescription className="text-gray-600 text-sm leading-relaxed">
            {resource.description}
          </CardDescription>
        )}
        {canAccess && resource.summary && (
          <div className="rounded-md bg-blue-50/70 border border-blue-100 p-3.5">
            <p className="text-[11px] font-semibold text-blue-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Sparkles className="h-3 w-3" />AI Summary
            </p>
            <div className="space-y-3">
              {resource.summary.map((group) => (
                <div key={group.section}>
                  <p className="text-[11px] font-semibold text-[#0D3572] mb-1.5">{group.section}</p>
                  <ul className="space-y-1">
                    {group.points.map((point) => (
                      <li key={point} className="text-[11px] text-gray-700 flex gap-2 leading-relaxed">
                        <span className="text-[#1B8A4B] shrink-0 mt-0.5">•</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
        {canAccess && resource.href && resource.type === "Image" && (
          <div className="rounded-md overflow-hidden border border-[#0D3572]/10 bg-gray-50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={resource.href} alt={resource.title} className="w-full h-44 object-contain" />
          </div>
        )}
        {canAccess && resource.href && resource.type === "PDF" && (
          <div className="hidden md:block rounded-md overflow-hidden border border-[#0D3572]/10 h-44">
            <iframe
              src={`${resource.href}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
              className="w-full h-full"
              title={resource.title}
            />
          </div>
        )}
        <ResourceAction resource={resource} showAll={showAll} />
      </CardContent>
    </Card>
  );
}

function ResourceCategory({ category, showAll }: Readonly<{ category: Category; showAll: boolean }>) {
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D3572]">
          <category.icon className="h-5 w-5 text-white" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-[#0D3572]">{category.title}</h2>
          <p className="text-sm text-gray-600">{category.description}</p>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {category.resources.map((resource) => (
          <ResourceCard key={resource.title} resource={resource} showAll={showAll} />
        ))}
      </div>
    </div>
  );
}

export default async function ResourcesPage() {
  const { userId } = await auth();
  const isLoggedIn = !!userId;
  const storedAnnouncements = await getAnnouncements();
  const storedResources = await getResources();

  return (
    <div className="flex flex-col">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      {/* Hero */}
      <section className="relative bg-[#0D3572] text-white overflow-hidden min-h-[320px] sm:min-h-[380px] flex items-center">
        <Image src="/images/hero-resources.jpg" alt="Library resource shelves" fill className="object-cover object-center" priority />
        <div className="absolute inset-0 bg-[#0D3572]/85" />
        <div className="absolute inset-0 opacity-5" style={{ backgroundImage: "repeating-linear-gradient(45deg, #C9A227 0, #C9A227 1px, transparent 0, transparent 50%)", backgroundSize: "20px 20px" }} />
        <div className="absolute top-0 right-0 opacity-15 pointer-events-none">
          <SeychellesFlag width={420} height={280} />
        </div>
        <div className="relative w-full mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <div className="max-w-3xl">
            <p className="text-[#C9A227] text-sm font-semibold uppercase tracking-wider mb-3">Resources</p>
            <h1 className="text-4xl md:text-5xl font-bold mb-6">Your Retail Resource Library</h1>
            <p className="text-white/80 text-lg leading-relaxed">
              Laws, forms, guides, training materials, and government links — everything a
              Seychelles retailer needs in one place.{" "}
              {isLoggedIn ? "Full access unlocked." : "Join Retailers Association of Seychelles for complete access."}
            </p>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-[#1B8A4B] via-[#C9A227] to-[#1B8A4B]" />
      </section>


      {/* Resource Categories */}
      <section className="py-12 bg-[#EFF4FF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          {categories.map((category) => {
            const resources = [
              ...archivedAnnouncements(category.id, isLoggedIn, storedAnnouncements).map(toResource),
              ...storedFirst(
                storedResources?.filter((r) => r.categoryId === category.id),
                category.resources,
                toStoredResourceCard,
                (r) => r.addedAt,
              ),
            ];
            return resources.length > 0 && (
              <ResourceCategory key={category.id} category={{ ...category, resources }} showAll={isLoggedIn} />
            );
          })}
        </div>
      </section>

    </div>
  );
}
