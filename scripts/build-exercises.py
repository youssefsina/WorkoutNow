"""Builds src/data/exercises.json from free-exercise-db (public domain, Unlicense).

Source: https://github.com/yuhonas/free-exercise-db
Usage:  python3 scripts/build-exercises.py path/to/exercises.json
"""
import json
import sys

KEEP_CATEGORIES = {"strength", "powerlifting", "olympic weightlifting"}

STAPLES = """Barbell Bench Press - Medium Grip|Barbell Incline Bench Press - Medium Grip|Dumbbell Bench Press|Incline Dumbbell Press|Dumbbell Flyes|Cable Crossover|Pushups|Dips - Chest Version|Machine Bench Press|Butterfly|Pullups|Chin-Up|Wide-Grip Lat Pulldown|V-Bar Pulldown|Bent Over Barbell Row|One-Arm Dumbbell Row|Seated Cable Rows|Inverted Row|T-Bar Row with Handle|Barbell Deadlift|Face Pull|Standing Military Press|Dumbbell Shoulder Press|Seated Dumbbell Press|Side Lateral Raise|Arnold Dumbbell Press|Reverse Flyes|Machine Shoulder (Military) Press|Cable Seated Lateral Raise|Barbell Curl|Dumbbell Bicep Curl|Hammer Curls|Preacher Curl|Triceps Pushdown|Triceps Pushdown - Rope Attachment|Lying Triceps Press|EZ-Bar Skullcrusher|Close-Grip Barbell Bench Press|Dips - Triceps Version|Cable Rope Overhead Triceps Extension|Standing Dumbbell Triceps Extension|Barbell Squat|Barbell Full Squat|Front Barbell Squat|Leg Press|Romanian Deadlift|Stiff-Legged Dumbbell Deadlift|Dumbbell Lunges|Barbell Walking Lunge|Lying Leg Curls|Seated Leg Curl|Leg Extensions|Goblet Squat|Barbell Hip Thrust|Butt Lift (Bridge)|Standing Calf Raises|Standing Barbell Calf Raise|Seated Calf Raise|Bodyweight Squat|Dumbbell Squat|One-Arm Kettlebell Swings|Plank|Hanging Leg Raise|Cable Crunch|Ab Roller|Crunches|Russian Twist|Dead Bug|Barbell Shrug|Dumbbell Shrug|Hyperextensions (Back Extensions)|Bodyweight Walking Lunge|Close-Grip Front Lat Pulldown|Bent Over Two-Dumbbell Row|Incline Hammer Curls|EZ-Bar Curl|Cable Hammer Curls - Rope Attachment|Band Pull Apart|Dumbbell Step Ups|Pallof Press|Glute Ham Raise|Hack Squat|Push-Ups With Feet Elevated|Incline Push-Up|Incline Dumbbell Flyes|Front Dumbbell Raise|Cable Rope Rear-Delt Rows|Dumbbell Lying Rear Lateral Raise|Single Leg Glute Bridge|Palms-Up Barbell Wrist Curl Over A Bench|Calf Press On The Leg Press Machine|Two-Arm Kettlebell Clean|Kettlebell Sumo High Pull|Kettlebell One-Legged Deadlift|Two-Arm Kettlebell Military Press|Alternating Kettlebell Row|Kettlebell Thruster|Sumo Deadlift|Trap Bar Deadlift|Seated Barbell Military Press|Flat Bench Lying Leg Raise|Air Bike|Band Assisted Pull-Up|Thigh Abductor|Thigh Adductor|Dumbbell Rear Lunge|Bench Dips|Parallel Bar Dip""".split("|")


def main(src: str) -> None:
    data = json.load(open(src))
    staples = set(STAPLES)
    out = []
    for x in data:
        if x["category"] not in KEEP_CATEGORIES or not x.get("images"):
            continue
        out.append({
            "id": x["id"],
            "name": x["name"],
            "level": x["level"],
            "mechanic": x.get("mechanic") or "isolation",
            "force": x.get("force"),
            "equipment": x.get("equipment") or "other",
            "primary": x["primaryMuscles"],
            "secondary": x["secondaryMuscles"],
            "category": x["category"],
            "instructions": x["instructions"],
            **({"staple": True} if x["name"] in staples else {}),
        })
    missing = staples - {x["name"] for x in out}
    if missing:
        print("warning: staples not found:", sorted(missing), file=sys.stderr)
    out.sort(key=lambda e: e["name"])
    with open("src/data/exercises.json", "w") as f:
        json.dump(out, f, separators=(",", ":"), ensure_ascii=False)
    print(f"wrote {len(out)} exercises ({sum(1 for e in out if e.get('staple'))} staples)")


if __name__ == "__main__":
    main(sys.argv[1])
