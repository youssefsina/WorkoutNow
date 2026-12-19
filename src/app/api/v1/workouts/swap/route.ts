import { NextRequest, NextResponse } from "next/server";
import { alternatives, replacement } from "@/lib/generator";
import type { Goal } from "@/lib/training";

// Public. mode "one" returns a single replacement, mode "list" returns alternatives to choose from.
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const input = {
      muscle: String(body.muscle || ""),
      equipment: Array.isArray(body.equipment) ? body.equipment.map(String) : [],
      exclude: Array.isArray(body.exclude) ? body.exclude.map(String) : [],
      goal: (["strength", "muscle", "endurance"].includes(body.goal) ? body.goal : "muscle") as Goal,
      mechanic: body.mechanic === "compound" || body.mechanic === "isolation" ? body.mechanic : undefined,
    };
    if (!input.muscle) return NextResponse.json({ error: "Missing muscle" }, { status: 400 });

    if (body.mode === "list") {
      return NextResponse.json({ data: alternatives({ ...input, limit: 40 }) });
    }
    return NextResponse.json({ data: replacement(input) });
  } catch (error) {
    console.error("Swap exercise error:", error);
    return NextResponse.json({ error: "Failed to find an alternative" }, { status: 500 });
  }
}
