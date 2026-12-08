# AI Manufacturing Quality Assistant

A packaging quality dashboard inspired by SAP Digital Manufacturing. This independent prototype runs locally with synthetic inspections and requires no SAP connection. A shift lead can review unusual batches, check seal temperatures and generate a short handover with Gemma.

## Run locally

Install Node.js 24 with npm, Python 3.10+ and [Ollama](https://ollama.com/download). Open the Ollama app. From the project directory run:

```sh
ollama pull gemma:2b
npm ci
npm test
npm run dev
```

Open [the dashboard](http://127.0.0.1:3000). Python uses only its standard library. The chart and inspection table work even when Ollama is offline. To use another installed model, run e.g. `OLLAMA_MODEL=gemma3:1b npm run dev` after pulling that model. If the report fails, check `ollama list` and confirm Ollama is running locally on port 11434.

## Walkthrough

1. Start on Line B. Batches 45–47 exceed their limits. Batch 46 has 59 rejects out of 551 units (10.71%), above its 3.22% limit. Its recorded seal temperature is 152.3 °C.
2. Select **Generate handover**. Check the batch numbers, rate and proposed investigation against the table. The lower seal temperatures coincide with higher reject rates. Establishing cause would require further evidence, such as calibration records and a controlled trial.
3. Switch to Line C. All 24 monitored batches are within their upper limits. Clear **Flagged only** to inspect them. Generate a second report and check that it avoids inventing an incident.
4. Line A shows one isolated spike at batch 38.

## How it works

- `analysis.py` generates 162 rows with a fixed seed. Run `python3 analysis.py --generate` to overwrite the sample CSV and print the analysis. Run without the flag to analyze the existing file.
- Each line uses batches 1–30 as a reference. The pooled baseline p is total rejects divided by total inspected. A one-sided p-chart flags a new batch of size n when its reject fraction exceeds `p + 3 * sqrt(p * (1 - p) / n)`. Comparisons use unrounded values. This accounts for variability in batch size. The chart is scaled for the supplied sample (0–12%).
- Next.js runs the Python script on the server. The report route reloads the selected line, then sends totals, reference values and flagged batches to Ollama. The app formats measured facts directly. Gemma selects an evidence-compatible interpretation and follow-up from a constrained list. Invalid selections are discarded. Python determines every flag.
- The simulation injects lower temperatures alongside elevated reject probabilities. A stable reference process and independent unit outcomes are assumptions of the chart. The demonstration does not establish performance on factory data.

## Verification

`npm test` checks the seeded flags, a known control limit and the Ollama request using a mock. The walkthrough exercises the real model. For a production-mode local check, stop the dev server and run `npm run build` followed by `npm start`.
