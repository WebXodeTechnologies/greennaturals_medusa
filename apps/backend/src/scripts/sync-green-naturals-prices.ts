import fs from "fs";
import path from "path";
import { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";

const CATALOG_PATH = path.resolve(
  process.cwd(),
  "src/scripts/green-naturals-products.json",
);

const DESCRIPTIONS: Record<string, string> = {
  "organic-sesame-oil":
    "Cold-pressed sesame oil extracted for everyday South Indian cooking, tempering, and traditional preparations.",
  "organic-mustard-oil":
    "Cold-pressed mustard oil with natural pungency and aroma for pickling, sauteing, and regional dishes.",
  "pure-sesame-oil":
    "Unrefined sesame oil pressed in small batches without chemical solvents.",
  "organic-coconut-oil":
    "Cold-pressed coconut oil suited for cooking, baking, and daily kitchen use.",
  "roasted-sesame-oil":
    "Pressed from naturally roasted sesame seeds for a deeper, nutty finish.",
  "banana-chips-salted":
    "Thin, crisp plantain chips lightly seasoned with salt for tea-time snacking.",
  "banana-chips-mirchi":
    "Crunchy plantain chips coated with a spicy chilli blend.",
  "biryani-masala":
    "Aromatic whole- and ground-spice blend crafted for layered rice dishes.",
  "red-chilli-powder":
    "Sun-dried chilli powder milled for color and balanced heat.",
  "turmeric-powder":
    "Homemade turmeric powder for curries, dals, and daily tempering.",
  "chicken-curry-masala":
    "Slow-roasted spice blend formulated for rich gravies.",
  "chicken-dry-fry-masala":
    "Roasted masala mix for dry-fried and varuval-style preparations.",
  "mirchi-coriander-masala":
    "Balanced chilli and coriander blend for everyday kulambu and curries.",
  "groundnut-chikki":
    "Traditional peanut and jaggery brittle made in small batches.",
  "seva-mixture":
    "Crisp homemade South Indian mixture for festive and daily snacking.",
  "kaipola-chips":
    "Crunchy traditional chips prepared for crisp texture and savory flavor.",
  "ragi-murukku":
    "Spiral finger-millet snack seasoned for a light, earthy crunch.",
  "kara-sev": "Peppery gram-flour sev made for snack bowls and chaat toppings.",
};
type PriceInput = {
  currency_code: string;
  amount: number;
};

export default async function syncGreenNaturalsPrices({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const productService = container.resolve(Modules.PRODUCT);
  const pricingService = container.resolve(Modules.PRICING);

  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf-8"));
  const skuPriceMap = new Map<string, Record<string, number>>();

  for (const prod of catalog.products) {
    for (const v of prod.variants || []) {
      skuPriceMap.set(v.sku, v.prices || {});
    }
  }

  const { data: products } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "handle",
      "description",
      "variants.id",
      "variants.sku",
      "variants.price_set.id",
      "variants.price_set.prices.id",
      "variants.price_set.prices.currency_code",
    ],
  });

  for (const prod of products as any[]) {
    const nextDesc = DESCRIPTIONS[prod.handle];
    if (!prod.description && nextDesc) {
      await productService.updateProducts(prod.id, { description: nextDesc });
    }

    for (const variant of prod.variants || []) {
      const priceSetId = variant.price_set?.id;
      const targetPrices = skuPriceMap.get(variant.sku);
      if (!priceSetId || !targetPrices) continue;

      const existingByCurrency = new Map<string, string>(
        (variant.price_set?.prices || []).map((p: any) => [
          p.currency_code.toLowerCase(),
          p.id,
        ]),
      );

      const pricesToCreate: PriceInput[] = [];
      for (const [code, amount] of Object.entries(targetPrices)) {
        const currencyCode = code.toLowerCase();
        if (!existingByCurrency.has(currencyCode)) {
          pricesToCreate.push({
            currency_code: currencyCode,
            amount: Number(amount),
          });
        }
      }

      if (pricesToCreate.length > 0) {
        await pricingService.addPrices({
          priceSetId,
          prices: pricesToCreate,
        } as any);
      }

      if (pricesToCreate.length > 0) {
        await pricingService.addPrices({
          priceSetId,
          prices: pricesToCreate,
        } as any);
      }
      if (pricesToCreate.length > 0) {
        await pricingService.addPrices({
          priceSetId,
          prices: pricesToCreate,
        });
      }
    }
  }

  logger.info("Synced prices and descriptions for Green Naturals catalog.");
}
