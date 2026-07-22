import React, { useState, useEffect } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from "recharts";

/* ---------- Paleta ---------- */
const C = {
  bg: "#EDF0F3",
  card: "#FFFFFF",
  ink: "#16202B",
  muted: "#69757F",
  line: "#E3E7EB",
  coral: "#FF5A3C",   // acción / hoy / completado
  teal: "#0F9E8C",    // peso / progreso
  amber: "#F0A100",   // calorías
};
const display = "'Space Grotesk', ui-sans-serif, system-ui, sans-serif";
const body = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

/* ---------- Plan de 11 meses ---------- */
const WEEKS = 48;          // ~11 meses
const DAYS = 6;            // 6 días/semana

/* Progresivo en duración (45 → 90 min) y en intensidad (3,5 km/h → carrera) */
const PHASES = [
  { m: 1,  name: "Arranque suave",   min: 45, met: 3.0, walk: "3.5–4.0 km/h", jog: "—",          incline: "0–2%", interval: "Sumá 2 tramos de 5 min un poco más rápidos (4.2 km/h)" },
  { m: 2,  name: "Base aeróbica",    min: 50, met: 3.5, walk: "4.0–4.5 km/h", jog: "—",          incline: "1–3%", interval: "4 series de 4 min a 4.5 km/h con 2 min suaves" },
  { m: 3,  name: "Resistencia",      min: 55, met: 4.0, walk: "4.5–5.0 km/h", jog: "—",          incline: "2–4%", interval: "4 series de 5 min a 5.0 km/h con 2 min suaves" },
  { m: 4,  name: "Primeros trotes",  min: 60, met: 4.7, walk: "5.0–5.5 km/h", jog: "6.5–7.0 km/h", incline: "2–4%", interval: "1 min trote (6.5) / 4 min caminata · 8–10 ciclos" },
  { m: 5,  name: "Intervalos cortos",min: 65, met: 5.3, walk: "5.5 km/h",     jog: "7.0 km/h",   incline: "2–4%", interval: "2 min trote / 3 min caminata · 10 ciclos" },
  { m: 6,  name: "Equilibrio",       min: 70, met: 5.9, walk: "5.5 km/h",     jog: "7.5 km/h",   incline: "2–4%", interval: "3 min trote / 2 min caminata · 10 ciclos" },
  { m: 7,  name: "Más trote",        min: 75, met: 6.5, walk: "5.8 km/h",     jog: "7.5–8.0 km/h", incline: "1–3%", interval: "4 min trote / 2 min caminata + 1 bloque continuo de 8 min" },
  { m: 8,  name: "Trote sostenido",  min: 80, met: 7.0, walk: "6.0 km/h",     jog: "8.0 km/h",   incline: "1–3%", interval: "Bloques de 8–10 min de trote / 2 min caminata · 3–4 bloques" },
  { m: 9,  name: "Carrera continua", min: 85, met: 7.6, walk: "6.0 km/h",     jog: "8.5 km/h",   incline: "1–2%", interval: "Carrera continua de 15–20 min + 5 min caminata + repetir" },
  { m: 10, name: "Volumen",          min: 88, met: 8.1, walk: "6.0 km/h",     jog: "9.0 km/h",   incline: "1–2%", interval: "Carrera continua 20–30 min + tramos de ritmo exigente" },
  { m: 11, name: "Consolidación",    min: 90, met: 8.6, walk: "6.0 km/h",     jog: "9.0–9.5 km/h", incline: "1–3%", interval: "Carrera sostenida con cambios de ritmo, 30–40 min" },
];

const phaseForWeek = (w) => PHASES[Math.min(11, Math.ceil(w / (WEEKS / 11))) - 1];

function buildWeek(p) {
  const trote = p.jog !== "—";
  return [
    { type: "Constante", label: "Aeróbico constante",
      detail: `Caminata sostenida a ${p.walk}, inclinación 1–2%. Ritmo parejo y cómodo todo el bloque.` },
    { type: "Cuestas", label: "Inclinación",
      detail: `4–6 series de 4–5 min en inclinación ${p.incline} a ${p.walk}, con 2 min en llano para recuperar.` },
    { type: "Intervalos", label: "Intervalos",
      detail: p.interval },
    { type: "Ritmo", label: "Ritmo constante",
      detail: trote
        ? `Trote continuo cómodo a ${p.jog} en los tramos centrales; caminá a ${p.walk} para entrar y salir.`
        : `Caminata firme a ${p.walk} sostenida, buscando que el ritmo no baje hacia el final.` },
    { type: "Mixto", label: "Inclinación + intervalos",
      detail: `Combiná cuestas (${p.incline}) con ${p.interval.toLowerCase()}. Alterná un bloque de cada uno.` },
    { type: "Larga suave", label: "Larga y suave",
      detail: `${trote ? "Caminata/trote" : "Caminata"} continuo y cómodo a ${p.walk}. Día de volumen a baja intensidad: deberías poder hablar sin agitarte.` },
  ];
}

/* 90 min = 5 calentamiento + 80 trabajo + 5 enfriamiento */
const todayISO = () => new Date().toISOString().slice(0, 10);
const fmt = (d) => `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;

/* ---------- Persistencia ---------- */
const KEY = "treadmill_v1";
const hasStore = typeof window !== "undefined" && window.storage && typeof window.storage.get === "function";

/* Inicio del plan (AAAA-MM-DD) */
const START_DATE = "2026-07-20";   // lunes
const DEFAULT = { startDate: START_DATE, startWeight: null, goalWeight: null, sessions: {}, weights: {}, daily: {} };

/* ---------- App ---------- */
export default function App() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("plan");
  const [week, setWeek] = useState(1);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      let loaded = DEFAULT;
      if (hasStore) {
        try {
          const r = await window.storage.get(KEY);
          if (r && r.value) loaded = { ...DEFAULT, ...JSON.parse(r.value) };
          else await window.storage.set(KEY, JSON.stringify(DEFAULT));
        } catch (e) { /* clave nueva o sin storage */ }
      }
      loaded.startDate = START_DATE;
      if (!loaded.daily) loaded.daily = {};
      setData(loaded);
      setWeek(currentWeek(loaded.startDate));
      setReady(true);
    })();
  }, []);

  const persist = (next) => {
    setData(next);
    if (hasStore) {
      try { window.storage.set(KEY, JSON.stringify(next)); } catch (e) {}
    }
  };

  if (!ready || !data) {
    return <div style={{ fontFamily: body, background: C.bg, minHeight: "100vh", display: "grid", placeItems: "center", color: C.muted }}>Cargando tu plan…</div>;
  }

  const weight = latestWeight(data);
  const totalSessions = WEEKS * DAYS;
  const done = Object.values(data.sessions).filter((s) => s && s.done).length;
  const pct = Math.round((done / totalSessions) * 100);
  const phase = phaseForWeek(week);
  const curWeek = currentWeek(data.startDate);

  return (
    <div style={{ fontFamily: body, background: C.bg, minHeight: "100vh", color: C.ink }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&display=swap');
        * { -webkit-tap-highlight-color: transparent; box-sizing: border-box; }
        input:focus { outline: none; }
        @media (prefers-reduced-motion: reduce){ *{ transition: none !important; } }`}</style>

      <div style={{ maxWidth: 480, margin: "0 auto", paddingBottom: 92 }}>

        {/* Encabezado + cinta de progreso */}
        <header style={{ padding: "22px 18px 14px" }}>
          <div style={{ fontSize: 12, letterSpacing: 2, textTransform: "uppercase", color: C.coral, fontWeight: 700 }}>Plan en cinta · 11 meses</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 2 }}>
            <h1 style={{ fontFamily: display, fontSize: 30, fontWeight: 700, margin: 0 }}>{pct}%</h1>
            <span style={{ color: C.muted, fontSize: 14 }}>{done} de {totalSessions} entrenamientos</span>
          </div>
          <Belt week={curWeek} sessions={data.sessions} />
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <Stat label="Mes actual" value={`${phaseForWeek(curWeek).m} / 11`} />
            <Stat label="Semana" value={`${curWeek} / ${WEEKS}`} />
            <Stat label="Peso" value={data.startWeight ? `${nf(weight)} lb` : "—"} />
          </div>
        </header>

        <main style={{ padding: "0 14px" }}>
          {tab === "plan" && (
            <PlanTab data={data} week={week} setWeek={setWeek} curWeek={curWeek} persist={persist} weight={weight} />
          )}
          {tab === "peso" && (
            <WeightTab data={data} persist={persist} curWeek={curWeek} />
          )}
          {tab === "cal" && (
            <CaloriesTab data={data} week={week} weight={weight} />
          )}
        </main>
      </div>

      <BottomNav tab={tab} setTab={setTab} />
    </div>
  );
}

/* ---------- Helpers de datos ---------- */
function currentWeek(startDate) {
  const start = new Date(startDate + "T00:00:00");
  const diff = Math.floor((Date.now() - start.getTime()) / (7 * 864e5));
  return Math.min(WEEKS, Math.max(1, diff + 1));
}
function dayDate(startDate, w, d) {
  const s = new Date(startDate + "T00:00:00");
  s.setDate(s.getDate() + (w - 1) * 7 + d);
  return s;
}
const DOW = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

/* Promedio de los pesos diarios cargados en la semana w (null si no hay ninguno) */
function weekAvg(data, w) {
  const vals = [];
  for (let d = 0; d < 7; d++) {
    const v = (data.daily || {})[`w${w}d${d}`];
    if (v != null) vals.push(v);
  }
  if (!vals.length) return null;
  return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
}
function weekCount(data, w) {
  let n = 0;
  for (let d = 0; d < 7; d++) if ((data.daily || {})[`w${w}d${d}`] != null) n++;
  return n;
}
/* Serie de promedios semanales, ordenada */
function avgSeries(data) {
  const wk = {};
  Object.keys(data.daily || {}).forEach((k) => { wk[Number(k.split("d")[0].slice(1))] = 1; });
  return Object.keys(wk).map(Number).sort((a, b) => a - b)
    .map((w) => ({ w, peso: weekAvg(data, w) }))
    .filter((p) => p.peso != null);
}
function latestWeight(data) {
  const s = avgSeries(data);
  if (s.length) return s[s.length - 1].peso;
  return data.startWeight || 187;
}
function weekRange(startDate, w) {
  const s = new Date(startDate + "T00:00:00");
  s.setDate(s.getDate() + (w - 1) * 7);
  const e = new Date(s); e.setDate(e.getDate() + 5);
  return `${fmt(s)} – ${fmt(e)}`;
}
const LB_TO_KG = 0.453592;
/* Acepta coma o punto como decimal: "194,9" y "194.9" -> 194.9 */
function parseNum(v) {
  v = String(v).replace(",", ".").replace(/[^0-9.]/g, "");
  const i = v.indexOf(".");
  if (i > -1) v = v.slice(0, i + 1) + v.slice(i + 1).replace(/\./g, "");
  return v;
}
/* Muestra con coma decimal */
const nf = (n) => (n == null ? "—" : String(n).replace(".", ","));
const estKcal = (met, lb, min) => Math.round(met * (lb * LB_TO_KG) * (min / 60));

/* ---------- Cinta (firma visual) ---------- */
function Belt({ week, sessions }) {
  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ display: "flex", gap: 3, height: 16, borderRadius: 6, overflow: "hidden", border: `1px solid ${C.line}` }}>
        {PHASES.map((p) => {
          const past = p.m < phaseForWeek(week).m;
          const now = p.m === phaseForWeek(week).m;
          return (
            <div key={p.m} style={{
              flex: 1,
              background: now ? C.coral : past ? "#FFC9BD" : "#DBE0E5",
              backgroundImage: past || now ? "repeating-linear-gradient(45deg, rgba(0,0,0,.07) 0 5px, transparent 5px 10px)" : "none",
            }} />
          );
        })}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
        {PHASES.map((p) => (
          <span key={p.m} style={{ fontSize: 9, color: p.m === phaseForWeek(week).m ? C.coral : C.muted, fontWeight: p.m === phaseForWeek(week).m ? 700 : 500, width: `${100 / 11}%`, textAlign: "center" }}>{p.m}</span>
        ))}
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div style={{ flex: 1, background: C.card, borderRadius: 12, padding: "9px 10px", border: `1px solid ${C.line}` }}>
      <div style={{ fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: 0.6 }}>{label}</div>
      <div style={{ fontFamily: display, fontSize: 17, fontWeight: 700, marginTop: 2 }}>{value}</div>
    </div>
  );
}

/* ---------- Pestaña Plan ---------- */
function PlanTab({ data, week, setWeek, curWeek, persist, weight }) {
  const phase = phaseForWeek(week);
  const days = buildWeek(phase);
  const est = estKcal(phase.met, weight, phase.min);

  const toggle = (di) => {
    const k = `w${week}d${di}`;
    const prev = data.sessions[k] || {};
    persist({ ...data, sessions: { ...data.sessions, [k]: { ...prev, done: !prev.done } } });
  };
  const setKcal = (di, val) => {
    const k = `w${week}d${di}`;
    const prev = data.sessions[k] || {};
    const n = val === "" ? null : Number(val);
    persist({ ...data, sessions: { ...data.sessions, [k]: { ...prev, kcal: n } } });
  };

  return (
    <div>
      {/* Navegador de semanas */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: C.card, borderRadius: 14, padding: "10px 12px", border: `1px solid ${C.line}`, marginBottom: 10 }}>
        <button onClick={() => setWeek(Math.max(1, week - 1))} style={navBtn}>‹</button>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontFamily: display, fontWeight: 700, fontSize: 16 }}>Semana {week} · Mes {phase.m}</div>
          <div style={{ fontSize: 12, color: C.muted }}>{phase.name} · {weekRange(data.startDate, week)}{week === curWeek ? " · hoy" : ""}</div>
        </div>
        <button onClick={() => setWeek(Math.min(WEEKS, week + 1))} style={navBtn}>›</button>
      </div>

      {/* Resumen de fase */}
      <div style={{ background: C.ink, color: "#fff", borderRadius: 14, padding: "12px 14px", marginBottom: 12 }}>
        <div style={{ fontSize: 13, lineHeight: 1.5 }}>
          {phase.min} min por sesión (5′ entrada · {phase.min - 10}′ trabajo · 5′ salida) · 6 días + 1 de descanso libre.
        </div>
        <div style={{ display: "flex", gap: 14, marginTop: 8, flexWrap: "wrap", fontSize: 12 }}>
          <span style={{ color: "#9fb0bd" }}>Duración <b style={{ color: "#fff" }}>{phase.min} min</b></span>
          <span style={{ color: "#9fb0bd" }}>Caminata <b style={{ color: "#fff" }}>{phase.walk}</b></span>
          <span style={{ color: "#9fb0bd" }}>Trote <b style={{ color: "#fff" }}>{phase.jog}</b></span>
          <span style={{ color: "#9fb0bd" }}>Inclinación <b style={{ color: "#fff" }}>{phase.incline}</b></span>
          <span style={{ color: "#9fb0bd" }}>Estimado <b style={{ color: C.amber }}>{est} kcal</b></span>
        </div>
      </div>

      {/* Días */}
      {days.map((d, i) => {
        const s = data.sessions[`w${week}d${i}`] || {};
        return (
          <div key={i} style={{
            background: C.card, borderRadius: 14, padding: "12px 14px", marginBottom: 9,
            border: `1px solid ${s.done ? C.coral : C.line}`,
            borderLeft: `4px solid ${s.done ? C.coral : C.line}`,
          }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
              <button onClick={() => toggle(i)} aria-label="Marcar como hecho" style={{
                width: 30, height: 30, borderRadius: 9, flexShrink: 0, marginTop: 2, cursor: "pointer",
                border: `2px solid ${s.done ? C.coral : "#C7CFD6"}`,
                background: s.done ? C.coral : "transparent",
                color: "#fff", fontSize: 16, lineHeight: "26px", fontWeight: 700,
              }}>{s.done ? "✓" : ""}</button>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontFamily: display, fontWeight: 700, fontSize: 15 }}>Día {i + 1}</span>
                  <span style={{ fontSize: 10, fontWeight: 700, color: C.coral, background: "#FFEDE8", padding: "2px 7px", borderRadius: 20, textTransform: "uppercase", letterSpacing: 0.5 }}>{d.type}</span>
                </div>
                <div style={{ fontSize: 13.5, color: C.ink, marginTop: 3, fontWeight: 600 }}>{d.label}</div>
                <div style={{ fontSize: 12.5, color: C.muted, marginTop: 2, lineHeight: 1.45 }}>{d.detail}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 9 }}>
                  <span style={{ fontSize: 11, color: C.muted }}>Est. {est} kcal</span>
                  <span style={{ color: C.line }}>·</span>
                  <span style={{ fontSize: 11, color: C.muted }}>Real</span>
                  <input
                    inputMode="numeric" placeholder="—" value={s.kcal ?? ""}
                    onChange={(e) => setKcal(i, e.target.value.replace(/[^0-9]/g, ""))}
                    style={{ width: 64, fontFamily: display, fontWeight: 700, fontSize: 14, color: C.amber, border: `1px solid ${C.line}`, borderRadius: 8, padding: "4px 8px", textAlign: "center" }}
                  />
                  <span style={{ fontSize: 11, color: C.muted }}>kcal</span>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
const navBtn = { width: 38, height: 38, borderRadius: 10, border: `1px solid ${C.line}`, background: "#F4F6F8", fontSize: 22, color: C.ink, cursor: "pointer", fontWeight: 700 };

/* ---------- Pestaña Peso ---------- */
function WeightTab({ data, persist, curWeek }) {
  const [w, setW] = useState(curWeek);
  const [start, setStart] = useState(data.startWeight ?? "");
  const [goal, setGoal] = useState(data.goalWeight ?? "");

  const setDay = (d, v) => {
    const k = `w${w}d${d}`;
    const daily = { ...(data.daily || {}) };
    const clean = parseNum(v);
    if (clean === "") delete daily[k]; else daily[k] = Number(clean);
    persist({ ...data, daily });
  };
  const saveStart = () => persist({ ...data, startWeight: start ? Number(parseNum(start)) : null, goalWeight: goal ? Number(parseNum(goal)) : null });

  const avg = weekAvg(data, w), n = weekCount(data, w), prevAvg = weekAvg(data, w - 1);
  const diff = avg != null && prevAvg != null ? avg - prevAvg : null;

  const chart = [];
  if (data.startWeight) chart.push({ w: 0, peso: data.startWeight });
  avgSeries(data).forEach((p) => chart.push(p));

  const cur = latestWeight(data);
  const delta = data.startWeight ? (cur - data.startWeight) : null;
  const hoy = new Date().toDateString();

  return (
    <div>
      {/* Setup inicial */}
      <div style={{ background: C.card, borderRadius: 14, padding: 14, border: `1px solid ${C.line}`, marginBottom: 12 }}>
        <div style={{ fontFamily: display, fontWeight: 700, marginBottom: 10 }}>Tu punto de partida</div>
        <div style={{ display: "flex", gap: 10 }}>
          <Field label="Peso inicial" suffix="lb" value={start} onChange={setStart} />
          <Field label="Meta (opcional)" suffix="lb" value={goal} onChange={setGoal} />
        </div>
        <button onClick={saveStart} style={btnSolid(C.ink)}>Guardar referencia</button>
      </div>

      {/* Tabla de peso diario */}
      <div style={{ background: C.card, borderRadius: 14, padding: 14, border: `1px solid ${C.line}`, marginBottom: 12 }}>
        <div style={{ fontFamily: display, fontWeight: 700, marginBottom: 10 }}>Peso diario</div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <button onClick={() => setW(Math.max(1, w - 1))} style={navBtn}>‹</button>
          <span style={{ flex: 1, textAlign: "center", fontWeight: 600, fontSize: 14 }}>
            Semana {w} <span style={{ color: C.muted, fontWeight: 400 }}>· {weekRange(data.startDate, w)}</span>
          </span>
          <button onClick={() => setW(Math.min(WEEKS, w + 1))} style={navBtn}>›</button>
        </div>

        {Array.from({ length: 7 }).map((_, d) => {
          const dt = dayDate(data.startDate, w, d);
          const v = (data.daily || {})[`w${w}d${d}`];
          const isToday = dt.toDateString() === hoy;
          return (
            <div key={d} style={{
              display: "flex", alignItems: "center", gap: 10, padding: "7px 0",
              borderBottom: d < 6 ? `1px solid ${C.line}` : "none",
            }}>
              <span style={{ fontFamily: display, fontWeight: 700, fontSize: 13, width: 40, textTransform: "capitalize", color: isToday ? C.coral : C.ink }}>{DOW[dt.getDay()]}</span>
              <span style={{ fontSize: 12, color: C.muted, width: 48 }}>{fmt(dt)}</span>
              <div style={{ flex: 1, textAlign: "right" }}>
                <input
                  inputMode="decimal" placeholder="—" defaultValue={v != null ? nf(v) : ""}
                  onBlur={(e) => setDay(d, e.target.value)}
                  style={{
                    width: 78, fontFamily: display, fontWeight: 700, fontSize: 16, color: C.teal,
                    border: `1px solid ${isToday ? C.coral : C.line}`, borderRadius: 9, padding: "7px 8px",
                    textAlign: "center", background: "#FAFBFC",
                  }} />
                <span style={{ fontSize: 11, color: C.muted, marginLeft: 6 }}>lb</span>
              </div>
            </div>
          );
        })}

        {/* Promedio semanal */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: 12, paddingTop: 12, borderTop: `2px solid ${C.line}` }}>
          <div>
            <div style={{ fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: 0.6 }}>Promedio semanal</div>
            <div style={{ fontFamily: display, fontSize: 26, fontWeight: 700, color: C.teal, lineHeight: 1.15, marginTop: 2 }}>
              {avg != null ? <>{nf(avg)} <span style={{ fontSize: 14, color: C.muted }}>lb</span></> : <span style={{ fontSize: 14, color: C.muted }}>sin datos</span>}
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: 0.6 }}>{n} de 7 días</div>
            {diff != null && (
              <div style={{ fontFamily: display, fontSize: 15, fontWeight: 700, color: diff <= 0 ? C.teal : C.coral, marginTop: 2 }}>
                {diff > 0 ? "+" : ""}{nf(diff.toFixed(1))} lb
                <span style={{ fontSize: 11, color: C.muted, fontWeight: 400 }}> vs. sem. anterior</span>
              </div>
            )}
          </div>
        </div>
        <div style={{ fontSize: 12, color: C.muted, marginTop: 10, lineHeight: 1.5 }}>
          Pesate siempre en el mismo momento (ideal: al levantarte, antes de desayunar). No hace falta cargar los 7 días: el promedio se calcula con los que anotes.
        </div>
      </div>

      {/* Resumen */}
      {delta != null && (
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          <Stat label="Actual" value={`${nf(cur)} lb`} />
          <Stat label="Variación" value={`${delta > 0 ? "+" : ""}${nf(delta.toFixed(1))} lb`} />
          {data.goalWeight ? <Stat label="A la meta" value={`${nf((cur - data.goalWeight).toFixed(1))} lb`} /> : null}
        </div>
      )}

      {/* Gráfico */}
      <div style={{ background: C.card, borderRadius: 14, padding: "14px 8px 10px 0", border: `1px solid ${C.line}` }}>
        <div style={{ fontFamily: display, fontWeight: 700, padding: "0 0 8px 14px", color: C.ink }}>
          Curva de descenso <span style={{ fontWeight: 500, color: C.muted, fontSize: 12 }}>(promedio semanal)</span>
        </div>
        {chart.length < 2 ? (
          <div style={{ color: C.muted, fontSize: 13, padding: "20px 14px" }}>Cargá tu peso inicial y los pesos de al menos una semana para ver la curva.</div>
        ) : (
          <ResponsiveContainer width="100%" height={230}>
            <LineChart data={chart} margin={{ top: 6, right: 18, left: -6, bottom: 4 }}>
              <CartesianGrid stroke={C.line} vertical={false} />
              <XAxis dataKey="w" tick={{ fontSize: 11, fill: C.muted }} tickFormatter={(v) => v === 0 ? "Inicio" : `S${v}`} />
              <YAxis domain={["auto", "auto"]} tick={{ fontSize: 11, fill: C.muted }} width={38} />
              <Tooltip formatter={(v) => [`${nf(v)} lb`, "Promedio"]} labelFormatter={(l) => l === 0 ? "Inicio" : `Semana ${l}`} />
              {data.goalWeight ? <ReferenceLine y={data.goalWeight} stroke={C.coral} strokeDasharray="4 4" label={{ value: "meta", fontSize: 10, fill: C.coral, position: "insideTopRight" }} /> : null}
              <Line type="monotone" dataKey="peso" stroke={C.teal} strokeWidth={3} dot={{ r: 3, fill: C.teal }} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

/* ---------- Pestaña Calorías ---------- */
function CaloriesTab({ data, week, weight }) {
  const phase = phaseForWeek(week);
  const est = estKcal(phase.met, weight, phase.min);

  // reales por semana
  const byWeek = {};
  Object.entries(data.sessions).forEach(([k, s]) => {
    if (s && s.kcal != null) {
      const wk = Number(k.split("d")[0].slice(1));
      byWeek[wk] = (byWeek[wk] || 0) + s.kcal;
    }
  });
  const chart = Object.keys(byWeek).map(Number).sort((a, b) => a - b).map((wk) => {
    const p = phaseForWeek(wk);
    return { w: wk, real: byWeek[wk], estimado: estKcal(p.met, weight, p.min) * DAYS };
  });

  // semana actual
  let realWeek = 0, count = 0;
  for (let i = 0; i < DAYS; i++) {
    const s = data.sessions[`w${week}d${i}`];
    if (s && s.kcal != null) { realWeek += s.kcal; count++; }
  }
  const estWeek = est * DAYS;

  return (
    <div>
      <div style={{ background: C.card, borderRadius: 14, padding: 16, border: `1px solid ${C.line}`, marginBottom: 12 }}>
        <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: 1 }}>Estimado por sesión · Mes {phase.m} · {phase.min} min</div>
        <div style={{ fontFamily: display, fontSize: 38, fontWeight: 700, color: C.amber, lineHeight: 1.1, marginTop: 4 }}>{est} <span style={{ fontSize: 18, color: C.muted }}>kcal</span></div>
        <div style={{ fontSize: 12, color: C.muted, marginTop: 8, lineHeight: 1.5 }}>
          Estimado = MET ({phase.met}) × peso ({nf(weight)} lb = {(weight * LB_TO_KG).toFixed(1)} kg) × {phase.min} min. La duración crece de 45 a 90 min a lo largo del plan, así que el gasto sube por intensidad y por tiempo. Mantené tu peso actualizado en <b style={{ color: C.teal }}>Peso</b> y cargá el dato real de tu cinta o MyFitnessPal en cada día.
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <Stat label="Estimado semana" value={`${estWeek}`} />
        <Stat label="Real cargado" value={`${realWeek}`} />
        <Stat label="Sesiones" value={`${count}/6`} />
      </div>

      <div style={{ background: C.card, borderRadius: 14, padding: "14px 8px 10px 0", border: `1px solid ${C.line}` }}>
        <div style={{ fontFamily: display, fontWeight: 700, padding: "0 0 8px 14px" }}>Real vs. estimado por semana</div>
        {chart.length < 1 ? (
          <div style={{ color: C.muted, fontSize: 13, padding: "20px 14px" }}>Cargá las calorías reales en la pestaña Plan para ver la comparación.</div>
        ) : (
          <ResponsiveContainer width="100%" height={230}>
            <LineChart data={chart} margin={{ top: 6, right: 18, left: -6, bottom: 4 }}>
              <CartesianGrid stroke={C.line} vertical={false} />
              <XAxis dataKey="w" tick={{ fontSize: 11, fill: C.muted }} tickFormatter={(v) => `S${v}`} />
              <YAxis tick={{ fontSize: 11, fill: C.muted }} width={42} />
              <Tooltip labelFormatter={(l) => `Semana ${l}`} />
              <Line type="monotone" dataKey="estimado" stroke={C.muted} strokeWidth={2} strokeDasharray="5 4" dot={false} name="Estimado" />
              <Line type="monotone" dataKey="real" stroke={C.amber} strokeWidth={3} dot={{ r: 3, fill: C.amber }} name="Real" />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

/* ---------- Campos / botones ---------- */
function Field({ label, suffix, value, onChange }) {
  return (
    <label style={{ flex: 1, display: "block" }}>
      <span style={{ fontSize: 11, color: C.muted }}>{label}</span>
      <div style={{ display: "flex", alignItems: "center", border: `1px solid ${C.line}`, borderRadius: 10, marginTop: 4, padding: "0 10px", background: "#FAFBFC" }}>
        <input inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)}
          style={{ flex: 1, border: "none", background: "transparent", fontFamily: display, fontWeight: 700, fontSize: 17, padding: "10px 0", color: C.ink }} placeholder="—" />
        <span style={{ fontSize: 12, color: C.muted }}>{suffix}</span>
      </div>
    </label>
  );
}
const btnSolid = (bg) => ({ width: "100%", marginTop: 12, padding: "12px", borderRadius: 10, border: "none", background: bg, color: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: body });

/* ---------- Navegación inferior ---------- */
function BottomNav({ tab, setTab }) {
  const items = [
    { id: "plan", label: "Plan", icon: "▦" },
    { id: "peso", label: "Peso", icon: "⌇" },
    { id: "cal", label: "Calorías", icon: "◔" },
  ];
  return (
    <nav style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: "rgba(255,255,255,.94)", backdropFilter: "blur(8px)", borderTop: `1px solid ${C.line}` }}>
      <div style={{ maxWidth: 480, margin: "0 auto", display: "flex" }}>
        {items.map((it) => {
          const active = tab === it.id;
          return (
            <button key={it.id} onClick={() => setTab(it.id)} style={{
              flex: 1, padding: "10px 0 14px", border: "none", background: "transparent", cursor: "pointer",
              color: active ? C.coral : C.muted,
            }}>
              <div style={{ fontSize: 19, lineHeight: 1 }}>{it.icon}</div>
              <div style={{ fontSize: 11, fontWeight: active ? 700 : 500, marginTop: 4 }}>{it.label}</div>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
