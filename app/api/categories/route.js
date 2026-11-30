import { NextResponse } from "next/server";
import { fetchCompactCategories } from "../../lib/product-summaries";

export const dynamic = "force-dynamic";

export async function GET() {
  const categories = await fetchCompactCategories();
  return NextResponse.json({ data: categories });
}
