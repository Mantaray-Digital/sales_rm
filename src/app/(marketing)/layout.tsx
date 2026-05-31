import { Navbar } from '@/components/marketing/Navbar';
import { Footer } from '@/components/marketing/Footer';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://salesrm.mantaray.digital';

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${siteUrl}/#organization`,
      name: 'SalesRM',
      url: siteUrl,
      description:
        'CRM for small to mid-size sales teams — visual pipeline management, client health tracking, and sales analytics.',
    },
    {
      '@type': 'SoftwareApplication',
      name: 'SalesRM',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: siteUrl,
      description:
        'Visual pipeline management, client health tracking, and sales analytics for small and mid-size sales teams.',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    },
  ],
};

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
