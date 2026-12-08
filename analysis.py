"""Simulate packaging inspections and flag batches with unusual reject rates."""
import csv
import json
import math
import random
import sys
from pathlib import Path

DATA = Path(__file__).with_name("inspections.csv")
BASELINE = 30
LINES = ["A", "B", "C"]


def generate():
    rng = random.Random(42)
    with DATA.open("w", newline="") as file:
        writer = csv.writer(file)
        writer.writerow(["line", "batch", "units", "rejected", "seal_temp_c"])
        for index, line in enumerate(LINES):
            for batch in range(1, 55):
                drift = (line == "B" and 45 <= batch <= 47) or (line == "A" and batch == 38)
                units = rng.randint(420, 580)
                probability = 0.012 + index * 0.003 + (0.075 if drift else 0)
                rejected = sum(rng.random() < probability for _ in range(units))
                temp = rng.gauss(160 - 9 * drift, 1.2)
                writer.writerow([line, batch, units, rejected, round(temp, 1)])


def summarize(rows):
    reference, current = rows[:BASELINE], rows[BASELINE:]
    rate = sum(r["rejected"] for r in reference) / sum(r["units"] for r in reference)
    for row in current:
        limit = rate + 3 * math.sqrt(rate * (1 - rate) / row["units"])
        fraction = row["rejected"] / row["units"]
        row.update(rate=round(100 * fraction, 2), limit=round(100 * limit, 2),
                   alert=fraction > limit)
    units = sum(r["units"] for r in current)
    rejects = sum(r["rejected"] for r in current)
    return dict(line=current[0]["line"], units=units, rejected=rejects,
                rate=round(100 * rejects / units, 2), baseline=round(100 * rate, 2),
                baseline_temp_c=round(sum(r["seal_temp_c"] for r in reference) / BASELINE, 1),
                batches=current)


def analyze():
    with DATA.open() as file:
        rows = [dict(line=r["line"], batch=int(r["batch"]), units=int(r["units"]),
                     rejected=int(r["rejected"]), seal_temp_c=float(r["seal_temp_c"]))
                for r in csv.DictReader(file)]
    return [summarize([r for r in rows if r["line"] == line]) for line in LINES]


if __name__ == "__main__":
    if "--generate" in sys.argv:
        generate()
    print(json.dumps(analyze()))
