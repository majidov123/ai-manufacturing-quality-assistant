'use client';

import { useState } from 'react';

function Handover({ line }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function generate() {
    setBusy(true);
    setMessage('');
    try {
      const result = await fetch('/api/report?line=' + line, { method: 'POST' });
      const report = await result.json();
      setMessage(report.text || report.error);
    } catch {
      setMessage('Connection lost. Try again.');
    } finally {
      setBusy(false);
    }
  }
  return <aside>
    <small>LOCAL AI · OLLAMA</small>
    <h2>Shift handover</h2>
    <p aria-live="polite">{busy ? 'Reviewing the inspection data…' : message ||
      'Summarize Line ' + line + ' findings, compare seal temperatures and suggest a follow-up check.'}</p>
    <button disabled={busy} onClick={generate}>{busy ? 'Generating…' : 'Generate handover →'}</button>
    <footer>Verify AI suggestions against inspection records.</footer>
  </aside>;
}

export default function Dashboard({ lines }) {
  const [line, setLine] = useState('B');
  const [onlyAlerts, setOnlyAlerts] = useState(true);
  const data = lines.find(item => item.line === line);
  const alerts = data.batches.filter(row => row.alert);
  const metrics = [
    ['Units inspected', data.units.toLocaleString('en-US')],
    ['Rejected units', data.rejected],
    ['Reject rate', data.rate + '%'],
    ['Flagged batches', alerts.length + ' / 24']
  ];
  return <>
    <header><strong>▥　Quality Assistant</strong><span>Synthetic data</span></header>
    <main>
      <div className="top">
        <div><small>PACKAGING · BATCHES 31–54</small><h1>Quality overview</h1></div>
        <nav>{lines.map(item => <button key={item.line} aria-pressed={line === item.line}
          onClick={() => setLine(item.line)}>Line {item.line}</button>)}</nav>
      </div>
      <div className="metrics">{metrics.map(([label, value]) =>
        <section key={label}>{label}<b>{value}</b></section>)}</div>
      <div className="grid">
        <section>
          <h2>Reject rate by batch</h2>
          <div className="legend">Baseline {data.baseline}%　 <em>● Above limit</em>　 ┄ Upper limit</div>
          <div className="plot">{data.batches.map(row =>
            <div className="slot" key={row.batch} title={'Batch ' + row.batch + ' · ' + row.rate + '% / limit ' + row.limit + '%'}>
              <div className={row.alert ? 'bar alert' : 'bar'} style={{height: row.rate / 12 * 100 + '%'}} />
              <i style={{bottom: row.limit / 12 * 100 + '%'}} />
              <label>{row.batch % 3 === 1 ? row.batch : ''}</label>
            </div>)}</div>
          <footer>Each limit uses the first 30 batches on this line and the inspected batch size.</footer>
        </section>
        <Handover key={line} line={line} />
      </div>
      <section>
        <div className="top"><h2>Inspection records</h2>
          <label><input type="checkbox" checked={onlyAlerts} onChange={event => setOnlyAlerts(event.target.checked)} /> Flagged only</label>
        </div>
        <p>Reference seal temperature {data.baseline_temp_c} °C</p>
        <div className="scroll"><table>
          <thead><tr>{['Batch','Inspected','Rejected','Reject rate','Upper limit','Seal temp.','Status'].map(title =>
            <th key={title}>{title}</th>)}</tr></thead>
          <tbody>{(onlyAlerts ? alerts : data.batches).map(row =>
            <tr key={row.batch}><td>{line}-{row.batch}</td><td>{row.units}</td><td>{row.rejected}</td>
              <td>{row.rate}%</td><td>{row.limit}%</td><td>{row.seal_temp_c} °C</td>
              <td>{row.alert ? <em>Flagged</em> : 'Within limit'}</td></tr>)}</tbody>
        </table></div>
        {onlyAlerts && !alerts.length && <p>No batches exceeded the upper limit on this line.</p>}
      </section>
    </main>
  </>;
}
