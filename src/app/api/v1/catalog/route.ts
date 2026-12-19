import { NextResponse } from "next/server";
import { catalog } from "@/lib/generator";

export const dynamic = "force-static";

// Public: [equipment, ...primaryMuscles] for every exercise the generator can pick.
export function GET() {
  return NextResponse.json({ data: catalog() });
}
