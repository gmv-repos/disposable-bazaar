import { NextResponse } from "next/server";
import { fetchCompactProducts } from "../../lib/product-summaries";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const query = request.nextUrl.searchParams.toString();
  const products = await fetchCompactProducts(query ? `?${query}` : "");
  return NextResponse.json({ data: products });
}
