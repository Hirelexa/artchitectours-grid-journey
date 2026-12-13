import { createFileRoute, Link } from "@tanstack/react-router";
import { PageFrame } from "@/components/site/PageFrame";
import { buildHead } from "@/lib/seo";
import { t } from "@/lib/i18n";
import { useLicenceNumber } from "@/lib/rootData";
import {
  ShieldCheck,
  FileText,
  Lock,
  Scale,
  Building2,
  Globe,
  Mail,
  Phone,
  MapPin,
  Cookie,
  AlertCircle,
} from "lucide-react";

export const Route = createFileRoute("/legal-note")({
  head: () =>
    buildHead({
      title: t("pg.legal.metaTitle", "Legal Note"),
      description: t(
        "pg.legal.metaDescription",
        "Legal notice, terms of use, intellectual property, and data protection privacy information for Artchitectours Travel.",
      ),
      path: "/legal-note",
    }),
  component: LegalNotePage,
});

const MARQUEE = "LEGAL NOTE · AVISO LEGAL · MENTIONS LÉGALES · LEGAL NOTE · AVISO LEGAL";

function LegalNotePage() {
  // QA 12/12 batch 2 #7: Admin → Site settings → licence number (GC-002148 until set).
  const licence = useLicenceNumber("GC-002148");
  return (
    <PageFrame marquee="paper" marqueeMessage={MARQUEE}>
      {/* Header Banner */}
      <section className="bg-[var(--ink)] text-[var(--paper)] px-6 md:px-12 py-12 md:py-16 border-b border-[var(--ink)]">
        <div className="max-w-5xl mx-auto space-y-4">
          <div className="flex items-center gap-2 text-xs md:text-sm font-bold uppercase tracking-widest text-[var(--coral)]">
            <ShieldCheck className="w-4 h-4" />
            <span>{t("pg.legal.eyebrow", "Official Information & Legal Terms")}</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black uppercase tracking-tight leading-tight">
            {t("pg.legal.heading", "Legal Note")}
          </h1>
          <p className="text-sm md:text-lg text-neutral-300 max-w-3xl leading-relaxed">
            In compliance with information society services and electronic commerce regulations, this document establishes the general terms, legal conditions, privacy frameworks, and intellectual property rights governing Artchitectours Travel services.
          </p>
        </div>
      </section>

      {/* Main Content Area */}
      <section className="px-6 md:px-12 py-12 md:py-16 bg-[var(--paper)] text-[var(--ink)]">
        <div className="max-w-5xl mx-auto space-y-12">

          {/* Section 1: Entity Identification */}
          <div className="p-6 md:p-8 rounded-xl border-2 border-[var(--ink)] bg-neutral-50 shadow-sm space-y-6">
            <div className="flex items-center gap-3 border-b border-neutral-300 pb-4">
              <Building2 className="w-6 h-6 text-[var(--coral)]" />
              <h2 className="text-xl md:text-2xl font-black uppercase tracking-tight">
                1. General Information & Identity
              </h2>
            </div>
            <p className="text-sm md:text-base leading-relaxed text-neutral-700">
              The website and online booking platform are operated by <strong>Artchitectours Educational & Cultural Travel S.L.</strong>, an officially registered travel agency specializing in architectural, urbanism, and cultural study tours worldwide.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 text-sm md:text-base">
              <div className="flex items-start gap-3 p-4 rounded-lg bg-white border border-neutral-200">
                <ShieldCheck className="w-5 h-5 text-[var(--coral)] flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block text-black">Official License</span>
                  <span className="text-neutral-600">Travel Agency License {licence}</span>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 rounded-lg bg-white border border-neutral-200">
                <MapPin className="w-5 h-5 text-[var(--coral)] flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block text-black">Headquarters</span>
                  <span className="text-neutral-600">Calle Aribau 240, 7º 2ª, 08006 Barcelona, Spain</span>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 rounded-lg bg-white border border-neutral-200">
                <Mail className="w-5 h-5 text-[var(--coral)] flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block text-black">Direct Contact Email</span>
                  <a href="mailto:info@artchitectours.com" className="text-[var(--coral)] hover:underline font-medium">
                    info@artchitectours.com
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 rounded-lg bg-white border border-neutral-200">
                <Phone className="w-5 h-5 text-[var(--coral)] flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block text-black">Telephone Assistance</span>
                  <a href="tel:+34934141572" className="text-[var(--coral)] hover:underline font-medium">
                    +34 934 141 572
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Conditions of Use */}
          <div className="space-y-4">
            <div className="flex items-center gap-3 border-b-2 border-[var(--ink)] pb-3">
              <FileText className="w-6 h-6 text-[var(--coral)]" />
              <h2 className="text-xl md:text-2xl font-black uppercase tracking-tight">
                2. General Conditions of Use
              </h2>
            </div>
            <p className="text-sm md:text-base leading-relaxed text-neutral-700">
              Access to and use of this website grant you the status of User, which implies full, unreserved acceptance of all provisions included in this Legal Note upon accessing the site.
            </p>
            <p className="text-sm md:text-base leading-relaxed text-neutral-700">
              The User agrees to use the website, its services, and contents in accordance with current legislation, good faith, accepted customs, and public order. Users shall refrain from using the site for unlawful purposes or any actions that may harm or disable the rights of Artchitectours or third parties.
            </p>
          </div>

          {/* Section 3: Intellectual Property */}
          <div className="space-y-4">
            <div className="flex items-center gap-3 border-b-2 border-[var(--ink)] pb-3">
              <Globe className="w-6 h-6 text-[var(--coral)]" />
              <h2 className="text-xl md:text-2xl font-black uppercase tracking-tight">
                3. Intellectual & Industrial Property
              </h2>
            </div>
            <p className="text-sm md:text-base leading-relaxed text-neutral-700">
              All contents of this website — including but not limited to texts, high-resolution photographs, architectural route graphics, brand logos, software, design structures, audio-visual materials, and custom trip itineraries — are the exclusive property of <strong>Artchitectours</strong> or its licensors and are protected under international intellectual property laws.
            </p>
            <p className="text-sm md:text-base leading-relaxed text-neutral-700">
              Any total or partial reproduction, distribution, public communication, transformation, or extraction of website contents without explicit written consent from Artchitectours is strictly prohibited.
            </p>
          </div>

          {/* Section 4: User Responsibility */}
          <div className="space-y-4">
            <div className="flex items-center gap-3 border-b-2 border-[var(--ink)] pb-3">
              <AlertCircle className="w-6 h-6 text-[var(--coral)]" />
              <h2 className="text-xl md:text-2xl font-black uppercase tracking-tight">
                4. User Responsibility & Conduct
              </h2>
            </div>
            <p className="text-sm md:text-base leading-relaxed text-neutral-700">
              Users undertake not to carry out any conduct that could damage the image, interests, or rights of Artchitectours or prevent other users from utilizing the website normally. Prohibited acts include:
            </p>
            <ul className="list-disc list-inside space-y-2 text-sm md:text-base text-neutral-700 pl-2">
              <li>Using automated systems, scrapers, or spiders to collect data without prior authorization.</li>
              <li>Introducing or spreading computer viruses, malware, or compromised code into the network infrastructure.</li>
              <li>Attempting to bypass security controls, alter server configurations, or access restricted database areas.</li>
            </ul>
          </div>

          {/* Section 5: Limitation of Liability */}
          <div className="space-y-4">
            <div className="flex items-center gap-3 border-b-2 border-[var(--ink)] pb-3">
              <Scale className="w-6 h-6 text-[var(--coral)]" />
              <h2 className="text-xl md:text-2xl font-black uppercase tracking-tight">
                5. Exemption & Limitations of Liability
              </h2>
            </div>
            <p className="text-sm md:text-base leading-relaxed text-neutral-700">
              Artchitectours adopts all necessary security and technical measures to ensure continuous access to the website. However, we cannot guarantee the absolute absence of technical errors, service interruptions, or line failures caused by third-party telecommunication providers.
            </p>
            <p className="text-sm md:text-base leading-relaxed text-neutral-700">
              Our website may contain hyperlinks to external third-party websites (such as institutional partners or flight providers). Artchitectours does not exercise control over external content and assumes no responsibility for the policies, accessibility, or practices of external platforms.
            </p>
          </div>

          {/* Section 6: Data Protection & Privacy */}
          <div className="p-6 md:p-8 rounded-xl border-2 border-[var(--ink)] bg-neutral-900 text-white space-y-4">
            <div className="flex items-center gap-3 border-b border-neutral-700 pb-3">
              <Lock className="w-6 h-6 text-[var(--coral)]" />
              <h2 className="text-xl md:text-2xl font-black uppercase tracking-tight text-white">
                6. Data Protection & Privacy (GDPR / LOPD)
              </h2>
            </div>
            <p className="text-sm md:text-base leading-relaxed text-neutral-200">
              In accordance with Regulation (EU) 2016/679 (GDPR) and Spanish Organic Law 3/2018 (LOPD-GDD), Artchitectours ensures that all personal data submitted through contact forms, booking systems, or newsletter subscriptions are treated with strict confidentiality.
            </p>
            <p className="text-sm md:text-base leading-relaxed text-neutral-200">
              You have the right to request access, rectification, erasure, restriction of processing, data portability, and opposition regarding your personal data. To exercise your rights, please send a written request to <a href="mailto:info@artchitectours.com" className="text-[var(--coral)] underline font-bold">info@artchitectours.com</a> specifying your request.
            </p>
          </div>

          {/* Section 7: Cookies & Jurisdiction */}
          <div className="space-y-4">
            <div className="flex items-center gap-3 border-b-2 border-[var(--ink)] pb-3">
              <Cookie className="w-6 h-6 text-[var(--coral)]" />
              <h2 className="text-xl md:text-2xl font-black uppercase tracking-tight">
                7. Cookies Policy & Legal Jurisdiction
              </h2>
            </div>
            <p className="text-sm md:text-base leading-relaxed text-neutral-700">
              This website uses cookies to enhance navigation experience, remember user preferences, and collect anonymous statistical traffic data. Users can customize or disable cookies through their browser options at any time.
            </p>
            <p className="text-sm md:text-base leading-relaxed text-neutral-700">
              This Legal Note is governed in each of its points by Spanish legislation. Any controversy or conflict arising from or related to the use of this website shall be submitted to the exclusive jurisdiction of the Courts of <strong>Barcelona, Spain</strong>.
            </p>
          </div>

          {/* Back Action */}
          <div className="pt-6 border-t border-neutral-300 flex justify-between items-center">
            <Link
              to="/"
              className="px-6 py-3 rounded-lg bg-[var(--ink)] text-[var(--paper)] font-bold uppercase tracking-wider text-sm hover:bg-[var(--coral)] transition-colors"
            >
              {t("pg.legal.backHome", "Back to Home")}
            </Link>
            <Link
              to="/contact"
              className="px-6 py-3 rounded-lg border-2 border-[var(--ink)] font-bold uppercase tracking-wider text-sm hover:bg-neutral-100 transition-colors"
            >
              {t("pg.legal.contact", "Contact Support")}
            </Link>
          </div>

        </div>
      </section>
    </PageFrame>
  );
}
