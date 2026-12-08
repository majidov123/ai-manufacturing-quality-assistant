import { loadLines } from '../data.js';
import Dashboard from './dashboard';

export const dynamic = 'force-dynamic';

export default function Page() {
  return <Dashboard lines={loadLines()} />;
}
