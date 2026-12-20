// src/lib/regions.ts
export const SUPPORTED_COUNTRIES = [
  {
    code: "in",
    label: "India",
    currency: "INR",
    symbol: "₹",
    regionId: process.env.NEXT_PUBLIC_REGION_INR!,
  },
  {
    code: "us",
    label: "United States",
    currency: "USD",
    symbol: "$",
    regionId: process.env.NEXT_PUBLIC_REGION_USD!,
  },
] as const

export type SupportedCountryCode = (typeof SUPPORTED_COUNTRIES)[number]["code"]

export function getRegionByCountry(countryCode?: string) {
  return (
    SUPPORTED_COUNTRIES.find((c) => c.code === countryCode?.toLowerCase()) ??
    SUPPORTED_COUNTRIES[0] // default to India (INR)
  )
}
