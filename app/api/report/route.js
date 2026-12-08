import { loadLines } from '../../../data.js';
import { explain } from '../../../report.js';

export async function POST(request) {
  const line = new URL(request.url).searchParams.get('line');
  const data = loadLines().find(item => item.line === line);
  if (!data) return Response.json({ error: 'Select line A, B or C.' }, { status: 400 });
  try {
    return Response.json({ text: await explain(data) });
  } catch {
    return Response.json({ error: 'Could not generate the report. Open Ollama, check the model with ollama list and try again.' }, { status: 503 });
  }
}
