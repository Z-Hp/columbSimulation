import React, { useState, useEffect, useRef, useMemo } from "react";
import { RefreshCw, Eye, MoveHorizontal, Compass, Lock } from "lucide-react";
import { useEntitlement } from "./lib/entitlement";
import { ProBadge, ProBanner, UpgradeButton } from "./lib/ProGate";

// Helper to calculate charge distribution coordinates radially inside the sphere
function getChargePositions(chargeValue: number) {
  const absValue = Math.min(Math.abs(chargeValue), 10);
  const points: { x: number; y: number }[] = [];
  if (absValue === 0) return points;
  if (absValue === 1) {
    points.push({ x: 0, y: 0 });
  } else {
    const r_dist = 21; // distance from center of sphere (sphere radius is 30)
    for (let i = 0; i < absValue; i++) {
      const angle = (i * 2 * Math.PI) / absValue;
      points.push({
        x: Math.round(r_dist * Math.cos(angle)),
        y: Math.round(r_dist * Math.sin(angle)),
      });
    }
  }
  return points;
}

export default function App() {
  const { isPro } = useEntitlement();

  // State variables matching original simulation settings
  const [q1, setQ1] = useState<number>(4);
  const [q2, setQ2] = useState<number>(4);
  const [xDraggable, setXDraggable] = useState<number>(350); // Starts at 4.0 cm (150px + 200px)

  // Display option checkboxes
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [showValues, setShowValues] = useState<boolean>(true);
  const [showCharges, setShowCharges] = useState<boolean>(true);
  const [showRuler, setShowRuler] = useState<boolean>(true);

  /* ⚠️ تیک کاربر و آنچه واقعاً نشان داده می‌شود از هم جدا شده‌اند.
     مجوز با تأخیر می‌رسد، پس نمی‌توان مقدار اولیه‌ی state را روی
     آن بنا کرد؛ وگرنه بخش قفل برای یک لحظه باز دیده می‌شود. */
  const valuesOn = showValues && isPro;
  const rulerOn = showRuler && isPro;

  // Dragging state and ref
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const k_constant = 9.0e9; // N·m²/C²
  const xFixed = 150; // Sphere 1 is fixed at x = 150
  const sphereRadius = 30; // 30px

  // Drag boundaries
  const minX = 250; // 2.0 cm
  const maxX = 650; // 10.0 cm

  // Handle Dragging via window listeners for super-smooth interactions
  useEffect(() => {
    if (!isDragging) return;

    const handleMove = (e: MouseEvent | TouchEvent) => {
      if (!svgRef.current) return;

      const rect = svgRef.current.getBoundingClientRect();
      let clientX = 0;
      if (e instanceof MouseEvent) {
        clientX = e.clientX;
      } else if (window.TouchEvent && e instanceof TouchEvent && e.touches.length > 0) {
        clientX = e.touches[0].clientX;
      } else {
        return;
      }

      const scaleX = 800 / rect.width;
      const svgX = (clientX - rect.left) * scaleX;

      // Quantize svgX to 5px steps (corresponds to 0.1 cm)
      const quantizedX = Math.round(svgX / 5) * 5;

      // Bound coordinates within limits
      const boundedX = Math.max(minX, Math.min(quantizedX, maxX));
      setXDraggable(boundedX);
    };

    const handleEnd = () => {
      setIsDragging(false);
    };

    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleEnd);
    window.addEventListener("touchmove", handleMove, { passive: false });
    window.addEventListener("touchend", handleEnd);

    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleEnd);
      window.removeEventListener("touchmove", handleMove);
      window.removeEventListener("touchend", handleEnd);
    };
  }, [isDragging]);

  const startDrag = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDragging(true);
    if (e.cancelable) {
      e.preventDefault();
    }
  };

  // Reset to default values
  const resetSim = () => {
    setQ1(4);
    setQ2(4);
    setXDraggable(350);
    setShowVectors(true);
    setShowValues(true);
    setShowCharges(true);
    setShowRuler(true);
  };

  // separation r in cm (50px = 1.0 cm)
  const r_cm = useMemo(() => {
    return Math.round((xDraggable - xFixed) / 5) / 10;
  }, [xDraggable]);

  const r_meters = useMemo(() => {
    return r_cm / 100;
  }, [r_cm]);

  // Coulomb Force Calculation: F = (k * |q1 * q2|) / r^2
  const force = useMemo(() => {
    if (r_meters <= 0) return 0;
    const q1_coulombs = q1 * 1e-6;
    const q2_coulombs = q2 * 1e-6;
    return (k_constant * Math.abs(q1_coulombs * q2_coulombs)) / (r_meters * r_meters);
  }, [q1, q2, r_meters]);

  // Charge distribution points
  const chargePositions1 = useMemo(() => getChargePositions(q1), [q1]);
  const chargePositions2 = useMemo(() => getChargePositions(q2), [q2]);

  // Helper to style readout boxes based on charge state
  const getReadoutClass = (val: number) => {
    if (val > 0) {
      return "text-md font-black font-mono inline-flex items-center gap-1 bg-red-50 px-2.5 py-0.5 rounded-md border border-red-200 text-red-700";
    } else if (val < 0) {
      return "text-md font-black font-mono inline-flex items-center gap-1 bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200 text-blue-700";
    } else {
      return "text-md font-black font-mono inline-flex items-center gap-1 bg-slate-100 px-2.5 py-0.5 rounded-md border border-slate-300 text-slate-600";
    }
  };

  // Get sphere Fill ID based on sign
  const getSphereFill = (val: number) => {
    if (val > 0) return "url(#sphere-red)";
    if (val < 0) return "url(#sphere-blue)";
    return "url(#sphere-gray)";
  };

  // Vector geometries calculations
  const { vec1, vec2, text1, text2 } = useMemo(() => {
    // Vector scale: let 1 N = 1.3px (capped visually)
    let vecLength = force * 1.3;
    vecLength = Math.max(25, Math.min(vecLength, 200));

    const repulsion = q1 * q2 >= 0;

    let v1_x1 = 0, v1_x2 = 0, text1_x = 0;
    let v2_x1 = 0, v2_x2 = 0, text2_x = 0;

    if (repulsion) {
      // Like charges: Forces point outwards
      v1_x1 = xFixed - sphereRadius;
      v1_x2 = xFixed - sphereRadius - vecLength;
      text1_x = xFixed - sphereRadius - vecLength / 2;

      v2_x1 = xDraggable + sphereRadius;
      v2_x2 = xDraggable + sphereRadius + vecLength;
      text2_x = xDraggable + sphereRadius + vecLength / 2;
    } else {
      // Opposite charges: Forces point inwards
      v1_x1 = xFixed + sphereRadius;
      v1_x2 = xFixed + sphereRadius + vecLength;
      text1_x = xFixed + sphereRadius + vecLength / 2;

      v2_x1 = xDraggable - sphereRadius;
      v2_x2 = xDraggable - sphereRadius - vecLength;
      text2_x = xDraggable - sphereRadius - vecLength / 2;
    }

    return {
      vec1: { x1: v1_x1, x2: v1_x2 },
      vec2: { x1: v2_x1, x2: v2_x2 },
      text1: { x: text1_x },
      text2: { x: text2_x },
    };
  }, [force, q1, q2, xDraggable]);

  return (
    <div className="min-h-screen flex flex-col justify-between overflow-x-hidden p-2 sm:p-4 text-slate-800">
      {!isPro && (
        <div className="max-w-6xl w-full mx-auto">
          <ProBanner features="جابه‌جایی گوی‌ها، تغییر بار و مشاهده‌ی بردار نیرو باز است. محاسبه‌ی عددی نیرو، مقادیر روی گوی‌ها و خط‌کش اندازه‌گیری با اشتراک باز می‌شود." />
        </div>
      )}

      {/* Container wrapper resembling a PhET simulation window */}
      <div className="max-w-6xl w-full mx-auto phet-bg border-4 border-slate-700 rounded-3xl shadow-2xl flex flex-col justify-between min-h-[85vh] relative overflow-hidden">
        
        {/* TOP CONTROL BAR (PhET Style beige rounded panels) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 z-10">
          
          {/* Left Info Panel: Formula and Value display */}
          <div className="md:col-span-7 phet-panel rounded-2xl p-4 shadow-md flex flex-col justify-between">
            <div className="flex justify-between items-center border-b border-amber-800/20 pb-2 mb-2">
              <h2 className="text-md font-black flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-amber-600"></span>
                نمایش زنده قانون کولن
              </h2>
              <span className="text-xs font-mono font-bold bg-amber-200/50 px-2 py-0.5 rounded" dir="ltr">
                F = k · |q₁ · q₂| / r²
              </span>
            </div>
            
            {!isPro ? (
              /* هسته‌ی کمّیِ درس — بدون اشتراک عدد نشان داده نمی‌شود.
                 خودِ شبیه‌ساز و بردارها باز می‌مانند تا رفتار کیفی
                 (رانش و ربایش) قابل مشاهده باشد. */
              <div className="flex flex-col items-center gap-2 py-3 text-center">
                <div className="flex items-center gap-2 text-sm font-black text-amber-900">
                  <Lock className="h-4 w-4" />
                  محاسبه‌ی زنده‌ی نیرو و خواندن مقدار عددی
                </div>
                <p className="text-xs font-bold text-slate-600">
                  با اشتراک، فرمول جای‌گذاری‌شده و اندازه‌ی نیرو لحظه‌به‌لحظه نشان داده می‌شود
                </p>
                <UpgradeButton label="باز کردن محاسبات" />
              </div>
            ) : (
            <div className="flex flex-col sm:flex-row justify-around items-center gap-4 py-1">
              {/* Dynamic math formula in isolated LTR box with explicit scientific notation */}
              <div className="flex flex-col items-center" dir="ltr">
                <div className="text-lg font-mono font-bold flex items-center gap-1.5">
                  <span>F = </span>
                  <div className="flex flex-col items-center text-xs">
                    <span className="border-b border-slate-700 px-1.5 pb-0.5 font-mono">
                      9×10⁹ × |{Math.abs(q1)}×10⁻⁶ × {Math.abs(q2)}×10⁻⁶|
                    </span>
                    <span className="font-mono mt-0.5">
                      ({r_cm.toFixed(1)} × 10⁻²)²
                    </span>
                  </div>
                </div>
              </div>

              {/* Live calculated value (Unit strictly on the right) */}
              <div className="text-center bg-white/60 border border-amber-800/30 px-4 py-2 rounded-xl">
                <span className="text-xs text-slate-600 block mb-0.5">اندازه نیروی الکتریکی متقابل:</span>
                <div className="text-2xl font-black text-rose-600 font-mono inline-flex items-center justify-center gap-1" dir="ltr">
                  <span>{force.toFixed(2)}</span>
                  <span className="font-sans text-lg font-bold">N</span>
                </div>
              </div>
            </div>
            )}
          </div>

          {/* Right Options Panel: Checkboxes (Matches PhET right column) */}
          <div className="md:col-span-5 phet-panel rounded-2xl p-4 shadow-md flex flex-col justify-center space-y-2.5">
            <label className="flex items-center gap-3 cursor-pointer text-sm font-bold">
              <input
                type="checkbox"
                checked={showVectors}
                onChange={(e) => setShowVectors(e.target.checked)}
                className="phet-checkbox"
                id="show-vectors-check"
              />
              <span>نمایش بردارهای نیرو (F⃗)</span>
            </label>
            <label className={`flex items-center gap-3 text-sm font-bold ${isPro ? "cursor-pointer" : "cursor-not-allowed opacity-60"}`}>
              <input
                type="checkbox"
                checked={valuesOn}
                disabled={!isPro}
                onChange={(e) => setShowValues(e.target.checked)}
                className="phet-checkbox"
                id="show-values-check"
              />
              <span>نمایش مقادیر عددی روی گوی‌ها</span>
              {!isPro && <ProBadge />}
            </label>
            <label className="flex items-center gap-3 cursor-pointer text-sm font-bold">
              <input
                type="checkbox"
                checked={showCharges}
                onChange={(e) => setShowCharges(e.target.checked)}
                className="phet-checkbox"
                id="show-charges-check"
              />
              <span>نمایش توزیع بار روی پوسته‌ گوی‌ها</span>
            </label>
            <label className={`flex items-center gap-3 text-sm font-bold ${isPro ? "cursor-pointer" : "cursor-not-allowed opacity-60"}`}>
              <input
                type="checkbox"
                checked={rulerOn}
                disabled={!isPro}
                onChange={(e) => setShowRuler(e.target.checked)}
                className="phet-checkbox"
                id="show-ruler-check"
              />
              <span>خط‌کش اندازه‌گیری مدرج</span>
              {!isPro && <ProBadge />}
            </label>
          </div>
        </div>

        {/* CENTER VISUALIZATION ARENA (Interactive SVG) */}
        <div className="flex-grow relative min-h-[350px] flex items-center justify-center px-4">
          
          {/* SVG Canvas */}
          <svg
            ref={svgRef}
            id="simulation-svg"
            className="w-full h-full min-h-[320px] max-h-[420px]"
            viewBox="0 0 800 400"
          >
            <defs>
              {/* Beautiful 3D spherical gradients for balls */}
              <radialGradient id="sphere-red" cx="35%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#ff9999" />
                <stop offset="40%" stopColor="#ef4444" />
                <stop offset="100%" stopColor="#991b1b" />
              </radialGradient>
              
              <radialGradient id="sphere-blue" cx="35%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#93c5fd" />
                <stop offset="40%" stopColor="#2563eb" />
                <stop offset="100%" stopColor="#1e3a8a" />
              </radialGradient>

              <radialGradient id="sphere-gray" cx="35%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#f1f5f9" />
                <stop offset="50%" stopColor="#64748b" />
                <stop offset="100%" stopColor="#334155" />
              </radialGradient>

              {/* Proportional elegant arrowheads */}
              <marker id="arrow-vec" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M0,1 L5,3 L0,5 Z" fill="#e11d48" />
              </marker>
            </defs>

            {/* Linear Rail Base (The Track) */}
            <g id="rail-track">
              {/* Metal support feet */}
              <rect x="110" y="270" width="30" height="15" rx="3" fill="#475569" stroke="#1e293b" strokeWidth="2"/>
              <rect x="660" y="270" width="30" height="15" rx="3" fill="#475569" stroke="#1e293b" strokeWidth="2"/>
              
              {/* Main rail track */}
              <rect x="100" y="250" width="600" height="20" rx="6" fill="#64748b" stroke="#334155" strokeWidth="3"/>
              {/* Inner slot of track */}
              <rect x="120" y="256" width="560" height="8" rx="3" fill="#1e293b"/>
            </g>

            {/* Static Ruler (Toggleable) */}
            {rulerOn && (
              <g id="ruler-group" className="transition-opacity duration-200">
                {/* Wooden/Yellowish PhET Ruler style */}
                <rect x="150" y="310" width="500" height="35" fill="#fef08a" stroke="#ca8a04" strokeWidth="2" rx="4" />
                
                {/* Ticks generation */}
                <g stroke="#854d0e" strokeWidth="2">
                  {/* Tick 0 (at 150px) */}
                  <line x1="150" y1="310" x2="150" y2="325" />
                  <text x="150" y="340" textAnchor="middle" fontSize="10" fontWeight="black" fill="#854d0e" style={{ direction: "ltr", unicodeBidi: "embed" }}>0 cm</text>

                  {/* Ticks 1 to 4 */}
                  <line x1="200" y1="310" x2="200" y2="320" />
                  <line x1="250" y1="310" x2="250" y2="320" />
                  <line x1="300" y1="310" x2="300" y2="320" />
                  <line x1="350" y1="310" x2="350" y2="320" />

                  {/* Tick 5 (at 400px) */}
                  <line x1="400" y1="310" x2="400" y2="325" />
                  <text x="400" y="340" textAnchor="middle" fontSize="10" fontWeight="black" fill="#854d0e" style={{ direction: "ltr", unicodeBidi: "embed" }}>5 cm</text>

                  {/* Ticks 6 to 9 */}
                  <line x1="450" y1="310" x2="450" y2="320" />
                  <line x1="500" y1="310" x2="500" y2="320" />
                  <line x1="550" y1="310" x2="550" y2="320" />
                  <line x1="600" y1="310" x2="600" y2="320" />

                  {/* Tick 10 (at 650px) */}
                  <line x1="650" y1="310" x2="650" y2="325" />
                  <text x="650" y="340" textAnchor="middle" fontSize="10" fontWeight="black" fill="#854d0e" style={{ direction: "ltr", unicodeBidi: "embed" }}>10 cm</text>
                  
                  {/* Mini ticks in between */}
                  <g strokeWidth="1" opacity="0.6">
                    <line x1="175" y1="310" x2="175" y2="316" />
                    <line x1="225" y1="310" x2="225" y2="316" />
                    <line x1="275" y1="310" x2="275" y2="316" />
                    <line x1="325" y1="310" x2="325" y2="316" />
                    <line x1="375" y1="310" x2="375" y2="316" />
                    <line x1="425" y1="310" x2="425" y2="316" />
                    <line x1="475" y1="310" x2="475" y2="316" />
                    <line x1="525" y1="310" x2="525" y2="316" />
                    <line x1="575" y1="310" x2="575" y2="316" />
                    <line x1="625" y1="310" x2="625" y2="316" />
                  </g>
                </g>
              </g>
            )}

            {/* Connection indicator line showing distance r */}
            <g id="distance-line-group">
              <line x1={xFixed} y1="160" x2={xDraggable} y2="160" stroke="#4f46e5" strokeWidth="2" strokeDasharray="5,5" />
              {/* Centered distance tag */}
              <rect x={((xFixed + xDraggable) / 2) - 30} y="172" width="60" height="22" rx="4" fill="#4f46e5" />
              <text x={(xFixed + xDraggable) / 2} y="187" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#ffffff" style={{ direction: "ltr", unicodeBidi: "embed" }}>
                {r_cm.toFixed(1)} cm
              </text>
            </g>

            {/* Force Vectors */}
            {showVectors && force > 0.01 && (
              <>
                {/* Force Vector on Sphere 1 (Fixed) */}
                <g id="vector1-group">
                  <line
                    x1={vec1.x1}
                    y1="160"
                    x2={vec1.x2}
                    y2="160"
                    stroke="#e11d48"
                    strokeWidth="4.5"
                    markerEnd="url(#arrow-vec)"
                  />
                  {valuesOn && <text
                    x={text1.x}
                    y="142"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="black"
                    fill="#be123c"
                    style={{ direction: "ltr", unicodeBidi: "embed" }}
                  >
                    {force.toFixed(1)} N
                  </text>}
                </g>

                {/* Force Vector on Sphere 2 (Draggable) */}
                <g id="vector2-group">
                  <line
                    x1={vec2.x1}
                    y1="160"
                    x2={vec2.x2}
                    y2="160"
                    stroke="#e11d48"
                    strokeWidth="4.5"
                    markerEnd="url(#arrow-vec)"
                  />
                  {valuesOn && <text
                    x={text2.x}
                    y="142"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="black"
                    fill="#be123c"
                    style={{ direction: "ltr", unicodeBidi: "embed" }}
                  >
                    {force.toFixed(1)} N
                  </text>}
                </g>
              </>
            )}

            {/* Sphere 1: Fixed (Always at x=150) */}
            <g id="sphere1-group">
              {/* Pedestal anchor on track */}
              <rect x="142" y="195" width="16" height="58" fill="#475569" stroke="#1e293b" strokeWidth="1.5" />
              {/* Fixed pin icon */}
              <circle cx="150" cy="245" r="4" fill="#0f172a" />
              {/* Main physical sphere */}
              <circle id="sphere1" cx="150" cy="160" r={sphereRadius} fill={getSphereFill(q1)} stroke="#ffffff" strokeWidth="1.5" />
              
              {/* Radial charge signs inside sphere 1 */}
              {showCharges && chargePositions1.map((p, idx) => (
                <text
                  key={`q1-sign-${idx}`}
                  x={xFixed + p.x}
                  y={160 + p.y + 4.5}
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="black"
                  fill="#ffffff"
                >
                  {q1 > 0 ? "+" : "−"}
                </text>
              ))}

              {/* Fixed label above */}
              <text x="150" y="115" textAnchor="middle" fontSize="12" fontWeight="black" fill="#1e293b">گوی ۱ (ثابت)</text>
              {valuesOn && (
                <text x="150" y="98" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#be123c" style={{ direction: "ltr", unicodeBidi: "embed" }}>
                  {q1 > 0 ? "+" : ""}{q1} µC
                </text>
              )}
            </g>

            {/* Sphere 2: Draggable on track */}
            <g
              id="sphere2-group"
              className="cursor-grab active:cursor-grabbing"
              onMouseDown={startDrag}
              onTouchStart={startDrag}
            >
              {/* Slider shoe moving along the rail */}
              <rect x={xDraggable - 18} y="235" width="36" height="18" rx="4" fill="#334155" stroke="#1e293b" strokeWidth="2" />
              {/* Sliding rod */}
              <rect x={xDraggable - 8} y="190" width="16" height="50" fill="#475569" stroke="#1e293b" strokeWidth="1.5" />
              {/* Main physical sphere */}
              <circle cx={xDraggable} cy="160" r={sphereRadius} fill={getSphereFill(q2)} stroke="#ffffff" strokeWidth="1.5" />
              
              {/* Radial charge signs inside sphere 2 */}
              {showCharges && chargePositions2.map((p, idx) => (
                <text
                  key={`q2-sign-${idx}`}
                  x={xDraggable + p.x}
                  y={160 + p.y + 4.5}
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="black"
                  fill="#ffffff"
                >
                  {q2 > 0 ? "+" : "−"}
                </text>
              ))}

              {/* Floating label above */}
              <text x={xDraggable} y="115" textAnchor="middle" fontSize="12" fontWeight="black" fill="#1e293b">گوی ۲ (متحرک)</text>
              {valuesOn && (
                <text x={xDraggable} y="98" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#2563eb" style={{ direction: "ltr", unicodeBidi: "embed" }}>
                  {q2 > 0 ? "+" : ""}{q2} µC
                </text>
              )}
            </g>
          </svg>

          {/* Reset Button (PhET style orange circular reset) */}
          <button
            onClick={resetSim}
            className="absolute bottom-4 right-4 w-12 h-12 bg-orange-500 hover:bg-orange-600 border-2 border-orange-700 rounded-full shadow-lg flex items-center justify-center transition-transform hover:scale-110 active:scale-95 cursor-pointer"
            title="بازنشانی آزمایش"
            id="reset-btn"
          >
            <RefreshCw className="h-6 w-6 text-white" />
          </button>
        </div>

        {/* BOTTOM SLIDERS & CONTROLLERS PANEL (Wooden/Beige PhET console) */}
        <div className="phet-panel border-t-4 border-l-0 border-r-0 border-b-0 rounded-b-2xl p-5 shadow-inner">
          <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
              
            {/* Slider for Charge 1 (q1) */}
            <div className="bg-white/50 p-4 rounded-xl border border-amber-900/10 shadow-sm">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-black flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-full bg-red-500 border border-slate-700"></span>
                  اندازه بار الکتریکی گوی اول (q₁):
                </span>
                <div dir="ltr" className={getReadoutClass(q1)} id="q1-readout">
                  <span>{q1 > 0 ? "+" : ""}{q1}</span>
                  <span className="font-sans">µC</span>
                </div>
              </div>
              <input
                type="range"
                min="-10"
                max="10"
                step="1"
                value={q1}
                onChange={(e) => setQ1(parseInt(e.target.value))}
                className="w-full accent-red-600 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                id="q1-slider"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-bold mt-1.5">
                <span className="inline-flex gap-1" dir="ltr"><span>-10 µC</span> <span>(منفی)</span></span>
                <span>0</span>
                <span className="inline-flex gap-1" dir="ltr"><span>+10 µC</span> <span>(مثبت)</span></span>
              </div>
            </div>

            {/* Slider for Charge 2 (q2) */}
            <div className="bg-white/50 p-4 rounded-xl border border-amber-900/10 shadow-sm">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-black flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-full bg-blue-500 border border-slate-700"></span>
                  اندازه بار الکتریکی گوی دوم (q₂):
                </span>
                <div dir="ltr" className={getReadoutClass(q2)} id="q2-readout">
                  <span>{q2 > 0 ? "+" : ""}{q2}</span>
                  <span className="font-sans">µC</span>
                </div>
              </div>
              <input
                type="range"
                min="-10"
                max="10"
                step="1"
                value={q2}
                onChange={(e) => setQ2(parseInt(e.target.value))}
                className="w-full accent-blue-600 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                id="q2-slider"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-bold mt-1.5">
                <span className="inline-flex gap-1" dir="ltr"><span>-10 µC</span> <span>(منفی)</span></span>
                <span>0</span>
                <span className="inline-flex gap-1" dir="ltr"><span>+10 µC</span> <span>(مثبت)</span></span>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Footnote */}
      <div className="text-center text-xs text-slate-400 mt-2">
        این شبیه‌ساز بر اساس بخش فیزیک مغناطیس و الکتریسیته کتاب فیزیک یازدهم با مقیاس کاملاً فیزیکی طراحی شده است.
      </div>
    </div>
  );
}
