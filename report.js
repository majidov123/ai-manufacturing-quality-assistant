function observations(data, flags) {
  const { line, rate, baseline, batches, baseline_temp_c } = data;
  const comparison = rate === baseline ? 'equal to' : rate > baseline ? 'above' : 'below';
  const summary = `Line ${line} rejected ${rate}% of inspected units, ${comparison} the ${baseline}% baseline.`;
  if (!flags.length) return summary + ` None of the ${batches.length} batches exceeded its upper control limit.`;

  const peak = flags.reduce((a, b) => a.rate > b.rate ? a : b);
  const ids = flags.map(row => row.batch).join(', ');
  const count = flags.length === 1 ? 'One batch' : flags.length + ' batches';
  return `${summary} ${count} exceeded the upper control limit (${ids}).\n\nBatch ${peak.batch} had the highest reject rate at ${peak.rate}% against a ${peak.limit}% limit. Its seal temperature was ${peak.seal_temp_c} °C compared with the reference average of ${baseline_temp_c} °C.`;
}

// Only offer interpretations supported by this line's inspection records.
function optionsFor(flags, reference) {
  if (!flags.length) return {
    monitor: 'No batch triggered an alert. Continue monitoring the next run for a change in reject rates.',
    review: 'The batch rates stayed within their upper limits. Compare the next shift with the same baseline.'
  };
  const options = {
    inspection: 'The elevated reject rate warrants a closer look. Review defect types in flagged batches and compare them with nearby batches.'
  };
  if (flags.every(row => row.seal_temp_c < reference)) {
    options.temperature = 'Lower seal temperatures coincided with elevated rejects. Check the sensor calibration and compare temperature logs before drawing a causal conclusion.';
  }
  if (flags.some((row, i) => i > 0 && row.batch === flags[i - 1].batch + 1)) {
    options.sequence = 'Consecutive alerts may reflect a temporary process change. Review the shift log for changes around the first alert.';
  }
  return options;
}

export async function explain({ batches, ...metrics }) {
  const flags = batches.filter(row => row.alert);
  const summary = observations({ batches, ...metrics }, flags);
  const choices = optionsFor(flags, metrics.baseline_temp_c);
  const evidence = { ...metrics, monitored_batches: batches.length, flagged_batches: flags, choices };
  const response = await fetch('http://127.0.0.1:11434/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(120000),
    body: JSON.stringify({
      model: process.env.OLLAMA_MODEL || 'gemma:2b',
      stream: false,
      format: {
        type: 'object',
        properties: { choice: { type: 'string', enum: Object.keys(choices) } },
        required: ['choice'],
        additionalProperties: false
      },
      options: { temperature: 0 },
      messages: [
        { role: 'system', content: 'Choose the most informative explanation and follow-up for this packaging shift. Prioritize a specific measured association over general advice. Return JSON with the choice key only.' },
        { role: 'user', content: JSON.stringify(evidence) }
      ]
    })
  });
  if (!response.ok) throw new Error('Model unavailable');
  const content = (await response.json()).message?.content;
  let choice;
  try {
    choice = JSON.parse(content)?.choice;
  } catch {
    // Unexpected free text must never appear in the handover.
  }
  if (typeof choice !== 'string' || !Object.hasOwn(choices, choice)) {
    return summary + '\n\nNo valid AI suggestion was returned. Review the inspection records.';
  }
  return summary + '\n\nAI-selected follow-up\n' + choices[choice];
}
