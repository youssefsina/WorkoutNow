import { NextRequest, NextResponse } from "next/server";
import { generate } from "@/lib/generator";
import type { Goal } from "@/lib/training";

const GOALS: Goal[] = ["strength", "muscle", "endurance"];

// Public: no account needed to generate a workout.
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const equipment: string[] = Array.isArray(body.equipment) ? body.equipment.map(String) : [];
    const muscles: string[] = Array.isArray(body.muscles) ? body.muscles.map(String) : [];
    const goal: Goal = GOALS.includes(body.goal) ? body.goal : "muscle";
    const count = Math.min(12, Math.max(3, Number(body.count) || 6));

    if (equipment.length === 0 || muscles.length === 0) {
      return NextResponse.json({ error: "Pick at least one piece of equipment and one muscle." }, { status: 400 });
    }

    const result = generate({ equipment, muscles, goal, count });
    if (result.exercises.length === 0) {
      return NextResponse.json(
        { error: "No exercises match that equipment and those muscles. Try adding equipment." },
        { status: 404 }
      );
    }
    return NextResponse.json({ data: result });
  } catch (error) {
    console.error("Generate workout error:", error);
    return NextResponse.json({ error: "Failed to generate workout" }, { status: 500 });
  }
}
