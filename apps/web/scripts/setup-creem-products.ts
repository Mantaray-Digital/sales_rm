/**
 * Setup Creem Products
 * 
 * This script creates the SalesRM products in Creem via API.
 * Run with: npx tsx scripts/setup-creem-products.ts
 * 
 * Requires CREEM_API_KEY environment variable.
 */

const CREEM_API_KEY = process.env.CREEM_API_KEY || "creem_test_6SOPh0h1RIGRZx8k0GJW5G";
const CREEM_TEST_MODE = process.env.CREEM_TEST_MODE !== "false";
const BASE_URL = CREEM_TEST_MODE ? "https://test-api.creem.io" : "https://api.creem.io";

interface CreemProduct {
  name: string;
  description: string;
  price: number;
  currency: string;
  billing_type: "recurring" | "onetime";
  billing_period?: string;
  tax_mode: "inclusive" | "exclusive";
  tax_category: string;
  default_success_url: string;
}

const products: Record<string, CreemProduct> = {
  PRO: {
    name: "SalesRM Pro",
    description: "Full CRM access with unlimited contacts, deals, and team collaboration. Per-seat pricing for growing teams.",
    price: 1000,
    currency: "USD",
    billing_type: "recurring",
    billing_period: "every-month",
    tax_mode: "exclusive",
    tax_category: "saas",
    default_success_url: "https://salesrm.mantaray.digital/settings/billing?success=true",
  },
  PREMIUM: {
    name: "SalesRM Premium",
    description: "Enterprise features including SSO, audit logs, approvals, and advanced integrations. Per-seat pricing.",
    price: 2500,
    currency: "USD",
    billing_type: "recurring",
    billing_period: "every-month",
    tax_mode: "exclusive",
    tax_category: "saas",
    default_success_url: "https://salesrm.mantaray.digital/settings/billing?success=true",
  },
};

async function createProduct(key: string, product: CreemProduct): Promise<{ id: string; name: string }> {
  const response = await fetch(`${BASE_URL}/v1/products`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": CREEM_API_KEY,
    },
    body: JSON.stringify(product),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to create ${key} product: ${response.status} ${error}`);
  }

  const data = await response.json();
  return { id: data.id, name: data.name };
}

async function listProducts(): Promise<any[]> {
  const response = await fetch(`${BASE_URL}/v1/products/search`, {
    method: "GET",
    headers: {
      "x-api-key": CREEM_API_KEY,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to list products: ${response.status} ${error}`);
  }

  const data = await response.json();
  return data.items || [];
}

async function main() {
  console.log("🚀 Setting up Creem products for SalesRM...");
  console.log(`Mode: ${CREEM_TEST_MODE ? "TEST" : "PRODUCTION"}`);
  console.log(`API URL: ${BASE_URL}\n`);

  console.log("Checking existing products...");
  const existingProducts = await listProducts();
  
  const existingNames = new Set(existingProducts.map((p: any) => p.name));
  const createdProducts: Record<string, string> = {};

  for (const [key, product] of Object.entries(products)) {
    if (existingNames.has(product.name)) {
      const existing = existingProducts.find((p: any) => p.name === product.name);
      console.log(`✓ ${key}: Already exists (${existing.id})`);
      createdProducts[key] = existing.id;
    } else {
      console.log(`Creating ${key}...`);
      const result = await createProduct(key, product);
      console.log(`✓ ${key}: Created (${result.id})`);
      createdProducts[key] = result.id;
    }
  }

  console.log("\n📋 Product IDs (add these to your .env.local):\n");
  console.log(`CREEM_PRODUCT_PRO_ID=${createdProducts.PRO}`);
  console.log(`CREEM_PRODUCT_PREMIUM_ID=${createdProducts.PREMIUM}`);
  
  console.log("\n⚠️  IMPORTANT: Enable 7-day trial for SalesRM Pro in Creem Dashboard:");
  console.log("1. Go to https://creem.io/dashboard/products");
  console.log("2. Click on 'SalesRM Pro'");
  console.log("3. Enable 'Trial Period' and set to 7 days");
  
  console.log("\n⚠️  IMPORTANT: Update webhook URL in Creem Dashboard:");
  console.log("1. Go to https://creem.io/dashboard/developers");
  console.log("2. Set webhook URL to: https://accomplished-wolverine-912.convex.site/webhooks/creem");
  console.log("3. Select all subscription events");
  
  console.log("\n✅ Setup complete!");
}

main().catch(console.error);
