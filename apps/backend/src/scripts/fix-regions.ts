import { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import {
  createRegionsWorkflow,
  updateRegionsWorkflow,
} from "@medusajs/medusa/core-flows";

const INDIA_REGION_ID = "reg_01MA77WCJY10RZ12P5NEWJP6Q0";

type RegionCreateInput = {
  name: string;
  currency_code: string;
  countries: string[];
  payment_providers: string[];
};

export default async function fixRegions({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const regionService = container.resolve(Modules.REGION);

  // 1. Convert existing India region to INR with ONLY "in"
  await updateRegionsWorkflow(container).run({
    input: {
      selector: { id: INDIA_REGION_ID },
      update: {
        name: "India",
        currency_code: "inr",
        countries: ["in"],
      },
    },
  });
  logger.info(`Updated ${INDIA_REGION_ID} -> INR (in only).`);

  // 2. Create separate US (USD) and Canada (CAD) regions if missing
  const regions = await regionService.listRegions(
    {},
    { relations: ["countries"] },
  );
  const existingCurrencies = new Set(
    regions.map((r: any) => r.currency_code?.toLowerCase()),
  );

  const toCreate: RegionCreateInput[] = [];

  if (!existingCurrencies.has("usd")) {
    toCreate.push({
      name: "United States",
      currency_code: "usd",
      countries: ["us"],
      payment_providers: ["pp_system_default"],
    });
  }

  if (!existingCurrencies.has("cad")) {
    toCreate.push({
      name: "Canada",
      currency_code: "cad",
      countries: ["ca"],
      payment_providers: ["pp_system_default"],
    });
  }

  if (toCreate.length > 0) {
    const { result } = await createRegionsWorkflow(container).run({
      input: { regions: toCreate as any },
    });
    logger.info(
      `Created regions: ${result.map((r: any) => `${r.name} (${r.id})`).join(", ")}`,
    );
  }
}
