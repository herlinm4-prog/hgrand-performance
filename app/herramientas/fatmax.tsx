'use client';

import { useState } from 'react';

type Level = 'principiante' | 'intermedio' | 'avanzado';
const levels: Level[] = ['principiante', 'intermedio', 'avanzado'];
const intensities: Record<Level, readonly [number, number]> = {
  principiante: [0.35, 0.50], intermedio: [0.40, 0.60], avanzado: [0.45, 0.65],
};
const green = '#44d38a';
const fieldStyle = { width: '100%', padding: 12, border: '1px solid #555', borderRadius: 8, background: '#161616', color: '#fff', boxSizing: 'border-box' as const };
const formatPulse = (value: number) => String(Number(value.toFixed(1)));

export function calculateFatMax(age: number, resting: number, level: Level, measured: string) {
  const isMeasured = measured.trim() !== '';
  const maximum = isMeasured ? Number(measured) : 208 - 0.7 * age;
  if (!Number.isFinite(age) || age < 18 || age > 80 || !Number.isFinite(resting) || resting < 40 || resting > 100 || !Number.isFinite(maximum) || maximum <= resting || maximum > 230) return null;
  const reserve = maximum - resting;
  const [lowIntensity, highIntensity] = intensities[level];
  // Keep full precision through Karvonen; round only the displayed targets.
  return {
    maximum, reserve, isMeasured, lowIntensity, highIntensity,
    low: Math.round(resting + reserve * lowIntensity),
    high: Math.round(resting + reserve * highIntensity),
    target: Math.round(resting + reserve * ((lowIntensity + highIntensity) / 2)),
  };
}

function arc(from: number, to: number, radius: number) {
  const point = (fraction: number) => `${160 + radius * Math.cos(Math.PI * (1 + fraction))} ${145 + radius * Math.sin(Math.PI * (1 + fraction))}`;
  return `M ${point(from)} A ${radius} ${radius} 0 0 1 ${point(to)}`;
}

export default function FatMax() {
  const [age, setAge] = useState(40);
  const [weight, setWeight] = useState(180);
  const [resting, setResting] = useState(65);
  const [measured, setMeasured] = useState('');
  const [level, setLevel] = useState<Level>('intermedio');
  const [duration, setDuration] = useState(40);
  const [copyMessage, setCopyMessage] = useState('');
  const [copyFallback, setCopyFallback] = useState('');
  const result = calculateFatMax(age, resting, level, measured);
  const kilograms = (weight * 0.45359237).toFixed(1);
  const levelLabel = level[0].toUpperCase() + level.slice(1);

  function edited() { setCopyMessage(''); setCopyFallback(''); }
  function slider(name: string, value: number, set: (value: number) => void, min: number, max: number, unit: string) {
    return <label style={{ display: 'block', margin: '24px 0' }}>
      <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}><span>{name}</span><b style={{ whiteSpace: 'nowrap' }}>{value} {unit}</b></span>
      <input aria-label={name} aria-valuetext={`${value} ${unit}`} type="range" min={min} max={max} step={1} value={value} onChange={event => { set(Number(event.target.value)); edited(); }} style={{ width: '100%', accentColor: green, height: 32, margin: '8px 0 0', cursor: 'pointer' }} />
      <span style={{ display: 'flex', justifyContent: 'space-between', color: '#aaa', fontSize: 11 }}><span>{min} {unit}</span><span>{max} {unit}</span></span>
    </label>;
  }

  const intensity = result ? `${Math.round(result.lowIntensity * 100)}–${Math.round(result.highIntensity * 100)}%` : '';
  const stats = result ? [
    [`FC máxima · ${result.isMeasured ? 'medida' : 'Tanaka'}`, `${formatPulse(result.maximum)} lpm`],
    ['Reserva cardíaca', `${formatPulse(result.reserve)} lpm`],
    ['Intensidad de reserva', intensity], ['RQ de referencia*', '0.75–0.85'],
    ['Peso corporal', `${kilograms} kg`], ['Duración del cardio', `${duration} min`],
  ] : [];
  const summary = result ? [
    'HGRAND | FatMax · Estimación orientativa',
    `Edad: ${age} años`, `Peso corporal: ${weight} lb / ${kilograms} kg`,
    `FC en reposo: ${resting} lpm`, `Condición aeróbica: ${levelLabel}`,
    `FC máxima ${result.isMeasured ? 'medida' : 'estimada (Tanaka)'}: ${formatPulse(result.maximum)} lpm`,
    `Reserva cardíaca: ${formatPulse(result.reserve)} lpm`, `Intensidad sobre la reserva: ${intensity}`,
    `Zona cardiovascular estimada: ${result.low}–${result.high} lpm`,
    `Objetivo inicial (punto medio): ${result.target} lpm`,
    'RQ de referencia: 0.75–0.85 (no medido ni calculado)', `Duración del cardio: ${duration} min`,
    'Método: Tanaka (208 − 0.7 × edad), salvo FC máxima medida válida; Karvonen (reposo + reserva × intensidad).',
    'Los rangos por condición son criterios prácticos orientativos, no una fórmula validada de FatMax.',
    'El peso y la duración documentan el protocolo y no modifican el cálculo cardiovascular.',
    'Esta herramienta no mide el RQ ni determina el FatMax real; se necesita calorimetría indirecta.',
    'https://hgrandperformance.com/herramientas',
  ].join('\n') : '';

  async function copyResult() {
    if (!summary) return;
    try {
      await navigator.clipboard.writeText(summary);
      setCopyMessage('Resultado copiado.'); setCopyFallback('');
    } catch {
      setCopyMessage('Selecciona el resumen para copiarlo manualmente.'); setCopyFallback(summary);
    }
  }

  return <section aria-labelledby="fatmax-title" style={{ maxWidth: 568, margin: '0 auto', minWidth: 0, padding: 'clamp(18px, 4vw, 28px)', border: '1px solid #444', borderRadius: 16, background: '#131313', color: '#fff', fontFamily: 'Arial, sans-serif', boxSizing: 'border-box' }}>
    <header style={{ borderBottom: '1px solid #444', paddingBottom: 18 }}>
      <div style={{ fontSize: 25, fontWeight: 700, letterSpacing: 2 }}>H GRAND</div>
      <div style={{ fontSize: 11, letterSpacing: 1.5, color: '#ccc', marginTop: 5 }}>FITNESS &amp; PERFORMANCE</div>
      <h2 id="fatmax-title" style={{ fontSize: 26, margin: '22px 0 8px' }}>HGRAND | FatMax</h2>
      <p style={{ color: '#bbb', fontSize: 14, lineHeight: 1.6, margin: 0 }}>Estima una zona cardiovascular favorable a la oxidación de grasas.</p>
    </header>
    {slider('Edad', age, setAge, 18, 80, 'años')}
    {slider('Peso corporal', weight, setWeight, 90, 350, 'lb')}
    {slider('Frecuencia cardíaca en reposo', resting, setResting, 40, 100, 'lpm')}
    <label htmlFor="fatmax-measured" style={{ display: 'block', margin: '24px 0' }}>Frecuencia cardíaca máxima medida (opcional)
      <input id="fatmax-measured" type="number" inputMode="decimal" min={resting + 0.1} max={230} step="any" value={measured} aria-invalid={!result} aria-describedby="fatmax-measured-hint" onChange={event => { setMeasured(event.target.value); edited(); }} placeholder="Vacía: se estima con Tanaka" style={{ ...fieldStyle, marginTop: 8 }} />
      <small id="fatmax-measured-hint" style={{ display: 'block', color: '#aaa', lineHeight: 1.5, marginTop: 8 }}>Si tienes una máxima medida válida, se utilizará en lugar de la estimación por edad.</small>
    </label>
    <fieldset style={{ border: 0, padding: 0, margin: '24px 0', minWidth: 0 }}>
      <legend style={{ marginBottom: 8 }}>Condición aeróbica</legend>
      {levels.map(value => <label key={value} style={{ display: 'flex', gap: 10, alignItems: 'center', minHeight: 44, cursor: 'pointer' }}><input type="radio" name="fatmax-level" value={value} checked={level === value} onChange={() => { setLevel(value); edited(); }} style={{ accentColor: green, width: 18, height: 18 }} />{value[0].toUpperCase() + value.slice(1)}</label>)}
    </fieldset>
    {slider('Duración del cardio', duration, setDuration, 15, 90, 'min')}
    <div aria-live="polite" aria-atomic="true" style={{ borderTop: '1px solid #444', paddingTop: 24 }}>
      {result ? <>
        <div style={{ textAlign: 'center', color: '#bbb', fontSize: 11, letterSpacing: 1 }}>ZONA CARDIOVASCULAR ESTIMADA</div>
        <div style={{ textAlign: 'center', fontSize: 'clamp(30px, 7vw, 42px)', fontWeight: 700, color: green, margin: '10px 0 4px', fontVariantNumeric: 'tabular-nums' }}>{result.low}–{result.high} lpm</div>
        <svg viewBox="0 0 320 210" width="100%" role="img" aria-label={`Objetivo inicial: ${result.target} lpm. Escala del pulso en reposo (${resting}) a la FC máxima (${formatPulse(result.maximum)}).`} style={{ display: 'block', maxWidth: 400, margin: 'auto' }}>
          {([[0, .30, '#51a7f9'], [.30, .65, '#36b879'], [.65, .80, '#e0c343'], [.80, .90, '#eb943c'], [.90, 1, '#e45151']] as const).map(([from, to, color]) => <path key={color} d={arc(from, to - .008, 120)} stroke={color} strokeWidth={17} fill="none" />)}
          <path d={arc(result.lowIntensity, result.highIntensity, 97)} fill="none" stroke={green} strokeWidth={5} strokeLinecap="round" />
          <g transform={`rotate(${180 * (result.lowIntensity + result.highIntensity) / 2} 160 145)`}><line x1={160} y1={145} x2={74} y2={145} stroke="#fff" strokeWidth={3} strokeLinecap="round" /></g>
          <circle cx={160} cy={145} r={6} fill="#fff" />
          <text x={34} y={164} textAnchor="middle" fontSize={11} fill="#bbb">{resting} lpm</text>
          <text x={286} y={164} textAnchor="middle" fontSize={11} fill="#bbb">{formatPulse(result.maximum)} lpm</text>
          <text x={160} y={183} textAnchor="middle" fill={green} fontWeight="bold" fontSize={30}>{result.target} lpm</text>
          <text x={160} y={203} textAnchor="middle" fill="#ddd" fontSize={11}>Objetivo inicial · punto medio</text>
        </svg>
        <p style={{ color: '#aaa', textAlign: 'center', fontSize: 11, marginTop: 0 }}>Escala visual de reserva cardíaca: 0–100%.</p>
        <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '22px 14px', margin: '26px 0' }}>{stats.map(([label, value]) => <div key={label} style={{ minWidth: 0 }}><dt style={{ color: '#aaa', fontSize: 12, lineHeight: 1.5 }}>{label}</dt><dd style={{ margin: '6px 0 0', fontSize: 20, fontWeight: 700 }}>{value}</dd></div>)}</dl>
      </> : <p role="alert" style={{ color: '#f3cc4f', lineHeight: 1.6 }}>Introduce una FC máxima válida, superior a la FC en reposo y no mayor de 230 lpm, o deja el campo vacío para utilizar Tanaka.</p>}
    </div>
    <button type="button" disabled={!result} onClick={copyResult} style={{ ...fieldStyle, minHeight: 48, borderColor: result ? green : '#555', cursor: result ? 'pointer' : 'default', opacity: result ? 1 : .5 }}>Copiar resultado del atleta</button>
    <p role="status" style={{ fontSize: 12, color: '#ccc', lineHeight: 1.5 }}>{copyMessage}</p>
    {copyFallback && <textarea readOnly aria-label="Resultado completo para copiar" value={copyFallback} onFocus={event => event.target.select()} style={{ ...fieldStyle, minHeight: 240, resize: 'vertical' }} />}
    <p style={{ fontSize: 12, color: '#aaa', lineHeight: 1.7, margin: '18px 0 0' }}>*RQ de referencia: 0.75–0.85. No se mide ni se calcula. Los rangos de intensidad por condición son criterios prácticos orientativos, no una fórmula validada de FatMax. El peso y la duración documentan el protocolo y no modifican el cálculo cardiovascular. Esta herramienta no determina el FatMax real; se necesita calorimetría indirecta.</p>
  </section>;
}
