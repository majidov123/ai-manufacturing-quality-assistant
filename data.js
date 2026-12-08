import { execFileSync } from 'node:child_process';

export function loadLines() {
  return JSON.parse(execFileSync('python3', ['analysis.py'], { encoding: 'utf8' }));
}
