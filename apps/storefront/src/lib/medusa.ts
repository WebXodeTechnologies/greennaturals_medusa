const BASE_URL =
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"
const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""

export async function fetchStoreProducts(regionId: string) {
  const params = new URLSearchParams({
    limit: "50",
    region_id: regionId,
    fields: "*variants,*variants.calculated_price,*images,*categories",
  })

  const res = await fetch(`${BASE_URL}/store/products?${params.toString()}`, {
    headers: {
      "x-publishable-api-key": PUBLISHABLE_KEY,
    },
    cache: "no-store",
  })

  if (!res.ok) {
    throw new Error(`Store API error (${res.status}): ${await res.text()}`)
  }

  const data = await res.json()
  return data.products ?? []
}
