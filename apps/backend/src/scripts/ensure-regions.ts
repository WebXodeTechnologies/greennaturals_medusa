import { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import { createRegionsWorkflow } from "@medusajs/medusa/core-flows";

export default async function ensureRegions({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const regionService = container.resolve(Modules.REGION);
  const storeService = container.resolve(Modules.STORE);
  const salesChannelService = container.resolve(Modules.SALES_CHANNEL);

  const [store] = await storeService.listStores();
  const [defaultSalesChannel] = await salesChannelService.listSalesChannels({
    name: "Default Sales Channel",
  });

  // 1. Ensure supported currencies exist on the Store
  const desiredCurrencies = ["inr", "usd", "cad", "eur"];
  const existingCodes = new Set(
    (store.supported_currencies || []).map((c: any) =>
      c.currency_code.toLowerCase(),
    ),
  );

  const missingCurrencies = desiredCurrencies.filter(
    (code) => !existingCodes.has(code),
  );

  if (missingCurrencies.length > 0) {
    await storeService.updateStores(store.id, {
      supported_currencies: [
        ...(store.supported_currencies || []).map((c: any) => ({
          currency_code: c.currency_code,
          is_default: c.currency_code.toLowerCase() === "inr",
        })),
        ...missingCurrencies.map((currency_code) => ({
          currency_code,
          is_default: currency_code === "inr",
        })),
      ],
    });
    logger.info(`Added store currencies: ${missingCurrencies.join(", ")}`);
  }

  // 2. Ensure dedicated regions exist for INR, USD, and CAD
  const existingRegions = await regionService.listRegions();
  const existingByCurrency = new Map(
    existingRegions.map((r: any) => [r.currency_code.toLowerCase(), r]),
  );

  const targets = [
    {
      name: "India",
      currency_code: "inr",
      countries: ["in"],
    },
    {
      name: "United States",
      currency_code: "usd",
      countries: ["us"],
    },
    {
      name: "Canada",
      currency_code: "cad",
      countries: ["ca"],
    },
  ];

  for (const target of targets) {
    if (existingByCurrency.has(target.currency_code)) {
      logger.info(
        `Region for ${target.currency_code.toUpperCase()} already exists: ${
          existingByCurrency.get(target.currency_code).id
        }`,
      );
      continue;
    }

    const { result } = await createRegionsWorkflow(container).run({
      input: {
        regions: [
          {
            name: target.name,
            currency_code: target.currency_code,
            countries: target.countries,
            payment_providers: ["pp_system_default"],
            ...(defaultSalesChannel ? {} : {}),
          },
        ],
      },
    });
    logger.info(
      `Created ${target.name} (${target.currency_code.toUpperCase()}): ${
        result[0]?.id
      }`,
    );
  }
}
