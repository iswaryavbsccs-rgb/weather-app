import { useState, useEffect, useContext, createContext, useCallback, useRef } from "react";

// ─── Context ───────────────────────────────────────────────────────────────
const ThemeContext = createContext();
const WeatherContext = createContext();

// ─── Constants ─────────────────────────────────────────────────────────────
const API_KEY="1c606d422958960bbc76225c63431c5e"; // Replace with your OpenWeatherMap key
const BASE_URL = "https://api.openweathermap.org/data/2.5";

// Mock data for demo (used when API_KEY = "DEMO")
const MOCK_WEATHER = {
  name: "San Francisco",
  sys: { country: "US", sunrise: 1719485400, sunset: 1719537000 },
  main: { temp: 18.5, feels_like: 17.2, temp_min: 14, temp_max: 22, humidity: 76, pressure: 1013 },
  weather: [{ id: 800, main: "Clear", description: "clear sky", icon: "01d" }],
  wind: { speed: 4.2, deg: 280 },
  visibility: 10000,
  clouds: { all: 5 },
  coord: { lat: 37.77, lon: -122.42 },
};
const MOCK_FORECAST = {
  city: { name: "San Francisco", country: "US" },
  list: [
    { dt: Date.now()/1000 + 86400, main: { temp: 19, temp_min: 13, temp_max: 21, humidity: 72 }, weather: [{ id: 801, main: "Clouds", description: "few clouds", icon: "02d" }], wind: { speed: 3.8 }, pop: 0.1 },
    { dt: Date.now()/1000 + 172800, main: { temp: 16, temp_min: 11, temp_max: 18, humidity: 85 }, weather: [{ id: 500, main: "Rain", description: "light rain", icon: "10d" }], wind: { speed: 5.1 }, pop: 0.7 },
    { dt: Date.now()/1000 + 259200, main: { temp: 14, temp_min: 10, temp_max: 16, humidity: 90 }, weather: [{ id: 501, main: "Rain", description: "moderate rain", icon: "10d" }], wind: { speed: 6.3 }, pop: 0.85 },
    { dt: Date.now()/1000 + 345600, main: { temp: 20, temp_min: 14, temp_max: 23, humidity: 65 }, weather: [{ id: 800, main: "Clear", description: "clear sky", icon: "01d" }], wind: { speed: 2.9 }, pop: 0.05 },
    { dt: Date.now()/1000 + 432000, main: { temp: 22, temp_min: 15, temp_max: 25, humidity: 60 }, weather: [{ id: 800, main: "Clear", description: "clear sky", icon: "01d" }], wind: { speed: 2.1 }, pop: 0.02 },
  ],
};

// ─── Helpers ───────────────────────────────────────────────────────────────
function formatTime(unix, offset = 0) {
  return new Date((unix + offset) * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
function formatDay(unix) {
  return new Date(unix * 1000).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
}
function getWeatherGradient(weatherMain, isDark) {
  const map = {
    Clear:        isDark ? "radial-gradient(ellipse at 60% 20%, #1e3a5f 0%, #0f172a 70%)" : "radial-gradient(ellipse at 60% 20%, #bae6fd 0%, #e0f2fe 70%)",
    Clouds:       isDark ? "radial-gradient(ellipse at 60% 20%, #1e293b 0%, #0f172a 70%)" : "radial-gradient(ellipse at 60% 20%, #cbd5e1 0%, #e2e8f0 70%)",
    Rain:         isDark ? "radial-gradient(ellipse at 60% 20%, #1e2d4a 0%, #0c1220 70%)" : "radial-gradient(ellipse at 60% 20%, #93c5fd 0%, #dbeafe 70%)",
    Drizzle:      isDark ? "radial-gradient(ellipse at 60% 20%, #1e2d4a 0%, #0c1220 70%)" : "radial-gradient(ellipse at 60% 20%, #93c5fd 0%, #dbeafe 70%)",
    Thunderstorm: isDark ? "radial-gradient(ellipse at 60% 20%, #2d1b4e 0%, #0f0a1e 70%)" : "radial-gradient(ellipse at 60% 20%, #c4b5fd 0%, #ede9fe 70%)",
    Snow:         isDark ? "radial-gradient(ellipse at 60% 20%, #1e2d3d 0%, #0f172a 70%)" : "radial-gradient(ellipse at 60% 20%, #e0f2fe 0%, #f0f9ff 70%)",
    Mist:         isDark ? "radial-gradient(ellipse at 60% 20%, #1e2632 0%, #0f172a 70%)" : "radial-gradient(ellipse at 60% 20%, #d1d5db 0%, #f3f4f6 70%)",
  };
  return map[weatherMain] || map["Clear"];
}
function getOrbColor(weatherMain) {
  const map = { Clear: "#FCD34D", Clouds: "#94A3B8", Rain: "#60A5FA", Drizzle: "#93C5FD", Thunderstorm: "#A78BFA", Snow: "#E0F2FE", Mist: "#9CA3AF" };
  return map[weatherMain] || "#38BDF8";
}
function getWeatherEmoji(code) {
  if (code >= 200 && code < 300) return "⛈️";
  if (code >= 300 && code < 400) return "🌦️";
  if (code >= 500 && code < 600) return "🌧️";
  if (code >= 600 && code < 700) return "❄️";
  if (code >= 700 && code < 800) return "🌫️";
  if (code === 800) return "☀️";
  if (code === 801) return "🌤️";
  if (code <= 804) return "☁️";
  return "🌡️";
}
function celsiusToFahrenheit(c) { return ((c * 9/5) + 32).toFixed(1); }
function formatTemp(c, unit) { return unit === "C" ? `${Math.round(c)}°C` : `${Math.round(celsiusToFahrenheit(c))}°F`; }

// ─── Weather Icon Component ────────────────────────────────────────────────
function WeatherIcon({ code, size = 48 }) {
  const emoji = getWeatherEmoji(code);
  return (
    <span style={{ fontSize: size, lineHeight: 1, display: "inline-block", filter: "drop-shadow(0 2px 8px rgba(0,0,0,0.15))" }}>
      {emoji}
    </span>
  );
}

// ─── Animated Orb ─────────────────────────────────────────────────────────
function WeatherOrb({ weatherMain }) {
  const color = getOrbColor(weatherMain);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    let t; let up = true;
    const animate = () => { setScale(s => { const ns = up ? s + 0.002 : s - 0.002; if (ns > 1.06) up = false; if (ns < 0.96) up = true; return ns; }); t = setTimeout(animate, 40); };
    animate();
    return () => clearTimeout(t);
  }, []);
  return (
    <div style={{ position: "relative", width: 200, height: 200, margin: "0 auto" }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: color, opacity: 0.15, filter: "blur(40px)", transform: `scale(${scale * 1.4})`, transition: "transform 0.04s linear" }} />
      <div style={{ position: "absolute", inset: 20, borderRadius: "50%", background: `radial-gradient(circle at 35% 35%, ${color}cc, ${color}44)`, boxShadow: `0 0 60px ${color}66, inset 0 0 30px ${color}33`, transform: `scale(${scale})`, transition: "transform 0.04s linear", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <WeatherIcon code={weatherMain === "Clear" ? 800 : weatherMain === "Clouds" ? 803 : weatherMain === "Rain" ? 500 : weatherMain === "Thunderstorm" ? 200 : 800} size={72} />
      </div>
    </div>
  );
}

// ─── Glass Card ───────────────────────────────────────────────────────────
function GlassCard({ children, style = {}, className = "" }) {
  const { isDark } = useContext(ThemeContext);
  return (
    <div style={{
      background: isDark ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.55)",
      backdropFilter: "blur(20px)",
      WebkitBackdropFilter: "blur(20px)",
      border: isDark ? "1px solid rgba(255,255,255,0.1)" : "1px solid rgba(255,255,255,0.8)",
      borderRadius: 20,
      padding: 20,
      boxShadow: isDark ? "0 8px 32px rgba(0,0,0,0.3)" : "0 8px 32px rgba(0,0,0,0.08)",
      ...style
    }}>
      {children}
    </div>
  );
}

// ─── Search Bar ───────────────────────────────────────────────────────────
function SearchBar({ onSearch, onGeolocate, loading }) {
  const { isDark } = useContext(ThemeContext);
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const inputRef = useRef();

  const handleSubmit = (e) => { e.preventDefault(); if (query.trim()) onSearch(query.trim()); };

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", gap: 8, width: "100%", maxWidth: 480 }}>
      <div style={{ flex: 1, position: "relative" }}>
        <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", fontSize: 16, opacity: 0.5 }}>🔍</span>
        <input
          ref={inputRef}
          value={query}
          onChange={e => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Search city..."
          style={{
            width: "100%", padding: "12px 14px 12px 40px", borderRadius: 14, border: focused
              ? `1.5px solid #38BDF8`
              : `1.5px solid ${isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)"}`,
            background: isDark ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.7)",
            backdropFilter: "blur(10px)",
            color: isDark ? "#F8FAFC" : "#0F172A",
            fontSize: 15,
            outline: "none",
            transition: "border 0.2s",
            boxSizing: "border-box",
          }}
        />
      </div>
      <button type="submit" disabled={loading} style={{
        padding: "12px 20px", borderRadius: 14, border: "none",
        background: "linear-gradient(135deg, #38BDF8, #0EA5E9)", color: "#fff",
        fontWeight: 600, cursor: "pointer", fontSize: 14, whiteSpace: "nowrap",
        opacity: loading ? 0.7 : 1, transition: "opacity 0.2s",
      }}>
        {loading ? "…" : "Search"}
      </button>
      <button type="button" onClick={onGeolocate} title="Use my location" style={{
        padding: "12px 14px", borderRadius: 14, border: `1.5px solid ${isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)"}`,
        background: isDark ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.7)",
        cursor: "pointer", fontSize: 16,
      }}>
        📍
      </button>
    </form>
  );
}

// ─── Current Weather Hero ──────────────────────────────────────────────────
function CurrentWeather({ data, unit }) {
  const { isDark } = useContext(ThemeContext);
  const txt = isDark ? "#F8FAFC" : "#0F172A";
  const sub = isDark ? "rgba(248,250,252,0.6)" : "rgba(15,23,42,0.55)";

  return (
    <div style={{ textAlign: "center", padding: "8px 0 16px" }}>
      <WeatherOrb weatherMain={data.weather[0].main} />
      <div style={{ marginTop: 16, fontSize: 72, fontWeight: 800, color: txt, lineHeight: 1, fontFamily: "'Outfit', sans-serif", letterSpacing: -2 }}>
        {formatTemp(data.main.temp, unit)}
      </div>
      <div style={{ fontSize: 20, color: txt, fontWeight: 600, marginTop: 6, textTransform: "capitalize" }}>
        {data.weather[0].description}
      </div>
      <div style={{ fontSize: 15, color: sub, marginTop: 4 }}>
        {data.name}, {data.sys.country}
      </div>
      <div style={{ fontSize: 13, color: sub, marginTop: 2 }}>
        H:{formatTemp(data.main.temp_max, unit)}  L:{formatTemp(data.main.temp_min, unit)}  •  Feels like {formatTemp(data.main.feels_like, unit)}
      </div>
    </div>
  );
}

// ─── Stats Grid ────────────────────────────────────────────────────────────
function StatsGrid({ data }) {
  const { isDark } = useContext(ThemeContext);
  const txt = isDark ? "#F8FAFC" : "#0F172A";
  const sub = isDark ? "rgba(248,250,252,0.55)" : "rgba(15,23,42,0.5)";
  const stats = [
    { label: "Humidity", value: `${data.main.humidity}%`, icon: "💧" },
    { label: "Wind", value: `${data.wind.speed} m/s`, icon: "💨" },
    { label: "Pressure", value: `${data.main.pressure} hPa`, icon: "🌡️" },
    { label: "Visibility", value: `${(data.visibility / 1000).toFixed(1)} km`, icon: "👁️" },
    { label: "Sunrise", value: formatTime(data.sys.sunrise), icon: "🌅" },
    { label: "Sunset", value: formatTime(data.sys.sunset), icon: "🌇" },
  ];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
      {stats.map(s => (
        <GlassCard key={s.label} style={{ padding: "14px 12px", textAlign: "center" }}>
          <div style={{ fontSize: 22 }}>{s.icon}</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: txt, marginTop: 4 }}>{s.value}</div>
          <div style={{ fontSize: 11, color: sub, marginTop: 2, textTransform: "uppercase", letterSpacing: 0.5 }}>{s.label}</div>
        </GlassCard>
      ))}
    </div>
  );
}

// ─── Forecast Card ─────────────────────────────────────────────────────────
function ForecastCard({ item, unit }) {
  const { isDark } = useContext(ThemeContext);
  const txt = isDark ? "#F8FAFC" : "#0F172A";
  const sub = isDark ? "rgba(248,250,252,0.55)" : "rgba(15,23,42,0.5)";
  const rain = item.pop > 0.3;
  return (
    <GlassCard style={{ textAlign: "center", padding: "16px 10px" }}>
      <div style={{ fontSize: 12, color: sub, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5 }}>
        {formatDay(item.dt)}
      </div>
      <div style={{ margin: "10px 0" }}>
        <WeatherIcon code={item.weather[0].id} size={32} />
      </div>
      <div style={{ fontSize: 13, fontWeight: 700, color: txt }}>{formatTemp(item.main.temp, unit)}</div>
      <div style={{ fontSize: 11, color: sub, marginTop: 2 }}>
        {formatTemp(item.main.temp_min, unit)} / {formatTemp(item.main.temp_max, unit)}
      </div>
      {rain && (
        <div style={{ fontSize: 11, color: "#60A5FA", marginTop: 6, fontWeight: 600 }}>
          💧 {Math.round(item.pop * 100)}%
        </div>
      )}
    </GlassCard>
  );
}

// ─── Loading Skeleton ──────────────────────────────────────────────────────
function Skeleton({ h = 20, w = "100%", r = 10, mb = 0 }) {
  const { isDark } = useContext(ThemeContext);
  return (
    <div style={{
      height: h, width: w, borderRadius: r, marginBottom: mb,
      background: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.07)",
      animation: "pulse 1.5s ease-in-out infinite",
    }} />
  );
}

// ─── Error Banner ──────────────────────────────────────────────────────────
function ErrorBanner({ message, onDismiss }) {
  return (
    <div style={{
      background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)",
      borderRadius: 14, padding: "12px 16px", display: "flex", alignItems: "center",
      gap: 10, marginBottom: 16, backdropFilter: "blur(10px)",
    }}>
      <span>⚠️</span>
      <span style={{ flex: 1, fontSize: 14, color: "#FCA5A5" }}>{message}</span>
      <button onClick={onDismiss} style={{ background: "none", border: "none", color: "#FCA5A5", cursor: "pointer", fontSize: 16 }}>✕</button>
    </div>
  );
}

// ─── Theme Toggle ──────────────────────────────────────────────────────────
function ThemeToggle() {
  const { isDark, toggle } = useContext(ThemeContext);
  return (
    <button onClick={toggle} title="Toggle theme" style={{
      background: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
      border: "none", borderRadius: 12, padding: "8px 12px",
      cursor: "pointer", fontSize: 18, transition: "background 0.2s",
    }}>
      {isDark ? "☀️" : "🌙"}
    </button>
  );
}

// ─── Unit Toggle ───────────────────────────────────────────────────────────
function UnitToggle({ unit, onToggle }) {
  const { isDark } = useContext(ThemeContext);
  return (
    <button onClick={onToggle} style={{
      background: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
      border: "none", borderRadius: 12, padding: "8px 14px",
      cursor: "pointer", fontSize: 13, fontWeight: 700,
      color: isDark ? "#F8FAFC" : "#0F172A", transition: "background 0.2s",
    }}>
      °{unit === "C" ? "C → F" : "F → C"}
    </button>
  );
}

// ─── Recent Searches ───────────────────────────────────────────────────────
function RecentSearches({ searches, onSelect, onClear }) {
  const { isDark } = useContext(ThemeContext);
  if (!searches.length) return null;
  const txt = isDark ? "#F8FAFC" : "#0F172A";
  const sub = isDark ? "rgba(248,250,252,0.55)" : "rgba(15,23,42,0.5)";
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <span style={{ fontSize: 12, color: sub, textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 600 }}>Recent</span>
        <button onClick={onClear} style={{ background: "none", border: "none", color: sub, cursor: "pointer", fontSize: 11 }}>Clear</button>
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {searches.map(city => (
          <button key={city} onClick={() => onSelect(city)} style={{
            padding: "5px 12px", borderRadius: 20, fontSize: 12, fontWeight: 500,
            background: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
            border: "none", color: txt, cursor: "pointer",
          }}>
            {city}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Main App ──────────────────────────────────────────────────────────────
export default function WeatherApp() {
  // Theme
  const [isDark, setIsDark] = useState(() => {
    try { return localStorage.getItem("wx_theme") === "light" ? false : true; } catch { return true; }
  });
  const toggleTheme = useCallback(() => {
    setIsDark(d => { const next = !d; try { localStorage.setItem("wx_theme", next ? "dark" : "light"); } catch {} return next; });
  }, []);

  // Unit
  const [unit, setUnit] = useState(() => { try { return localStorage.getItem("wx_unit") || "C"; } catch { return "C"; } });
  const toggleUnit = useCallback(() => {
    setUnit(u => { const n = u === "C" ? "F" : "C"; try { localStorage.setItem("wx_unit", n); } catch {} return n; });
  }, []);

  // Data
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [recentSearches, setRecentSearches] = useState(() => {
    try { return JSON.parse(localStorage.getItem("wx_recent") || "[]"); } catch { return []; }
  });

  const pushRecent = useCallback((city) => {
    setRecentSearches(prev => {
      const next = [city, ...prev.filter(c => c.toLowerCase() !== city.toLowerCase())].slice(0, 5);
      try { localStorage.setItem("wx_recent", JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const fetchWeather = useCallback(async (cityOrCoords) => {
    setLoading(true); setError(null);
    try {
      if (API_KEY === "DEMO") {
        await new Promise(r => setTimeout(r, 900));
        setWeather(MOCK_WEATHER);
        setForecast(MOCK_FORECAST);
        if (typeof cityOrCoords === "string") pushRecent(cityOrCoords);
        setLoading(false); return;
      }
      let wUrl, fUrl;
      if (typeof cityOrCoords === "string") {
        wUrl = `${BASE_URL}/weather?q=${encodeURIComponent(cityOrCoords)}&appid=${API_KEY}&units=metric`;
        fUrl = `${BASE_URL}/forecast?q=${encodeURIComponent(cityOrCoords)}&appid=${API_KEY}&units=metric`;
      } else {
        const { lat, lon } = cityOrCoords;
        wUrl = `${BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;
        fUrl = `${BASE_URL}/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;
      }
      const [wRes, fRes] = await Promise.all([fetch(wUrl), fetch(fUrl)]);
      if (!wRes.ok) { const e = await wRes.json(); throw new Error(e.message || "City not found"); }
      const [wData, fData] = await Promise.all([wRes.json(), fRes.json()]);
      setWeather(wData);
      // Get one entry per day (noon)
      const daily = [];
      const seen = new Set();
      for (const item of fData.list) {
        const day = new Date(item.dt * 1000).toDateString();
        if (!seen.has(day)) { seen.add(day); daily.push(item); }
        if (daily.length === 5) break;
      }
      setForecast({ ...fData, list: daily });
      if (typeof cityOrCoords === "string") pushRecent(wData.name);
    } catch (e) {
      setError(e.message || "Something went wrong");
    } finally { setLoading(false); }
  }, [pushRecent]);

  const handleGeolocate = useCallback(() => {
    if (!navigator.geolocation) { setError("Geolocation is not supported by your browser"); return; }
    navigator.geolocation.getCurrentPosition(
      pos => fetchWeather({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      () => setError("Unable to get your location. Please allow location access.")
    );
  }, [fetchWeather]);

  // Load default on mount
  useEffect(() => {
    const last = recentSearches[0];
    if (last) fetchWeather(last);
    else fetchWeather("San Francisco");
  }, []);

  const bg = weather ? getWeatherGradient(weather.weather[0].main, isDark) : isDark
    ? "radial-gradient(ellipse at 60% 20%, #1e3a5f 0%, #0f172a 70%)"
    : "radial-gradient(ellipse at 60% 20%, #bae6fd 0%, #e0f2fe 70%)";

  const txt = isDark ? "#F8FAFC" : "#0F172A";
  const sub = isDark ? "rgba(248,250,252,0.55)" : "rgba(15,23,42,0.5)";

  return (
    <ThemeContext.Provider value={{ isDark, toggle: toggleTheme }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Outfit:wght@400;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Inter', sans-serif; }
        input::placeholder { opacity: 0.5; }
        input { font-family: 'Inter', sans-serif; }
        button { font-family: 'Inter', sans-serif; }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .fade-in { animation: fadeIn 0.4s ease forwards; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(148,163,184,0.3); border-radius: 3px; }
      `}</style>

      <div style={{
        minHeight: "100vh", background: bg,
        transition: "background 0.6s ease",
        color: txt, fontFamily: "'Inter', sans-serif",
      }}>
        {/* Ambient blobs */}
        <div style={{ position: "fixed", inset: 0, overflow: "hidden", pointerEvents: "none", zIndex: 0 }}>
          <div style={{ position: "absolute", top: "-10%", right: "-5%", width: 400, height: 400, borderRadius: "50%", background: weather ? `${getOrbColor(weather.weather[0].main)}18` : "#38BDF818", filter: "blur(80px)" }} />
          <div style={{ position: "absolute", bottom: "10%", left: "-8%", width: 300, height: 300, borderRadius: "50%", background: isDark ? "#0EA5E912" : "#38BDF822", filter: "blur(60px)" }} />
        </div>

        {/* Main container */}
        <div style={{ position: "relative", zIndex: 1, maxWidth: 520, margin: "0 auto", padding: "24px 16px 40px" }}>

          {/* Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <div>
              <h1 style={{ fontSize: 20, fontWeight: 700, color: txt }}>🌤 Weather</h1>
              <div style={{ fontSize: 12, color: sub }}>{new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}</div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <UnitToggle unit={unit} onToggle={toggleUnit} />
              <ThemeToggle />
            </div>
          </div>

          {/* Search */}
          <div style={{ marginBottom: 16 }}>
            <SearchBar onSearch={fetchWeather} onGeolocate={handleGeolocate} loading={loading} />
          </div>

          {/* Recent searches */}
          <RecentSearches
            searches={recentSearches}
            onSelect={fetchWeather}
            onClear={() => { setRecentSearches([]); try { localStorage.removeItem("wx_recent"); } catch {} }}
          />

          {/* Error */}
          {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

          {/* Demo notice */}
          {API_KEY === "DEMO" && (
            <div style={{ background: "rgba(251,146,60,0.12)", border: "1px solid rgba(251,146,60,0.3)", borderRadius: 14, padding: "10px 14px", marginBottom: 14, fontSize: 12, color: "#FDBA74" }}>
              📌 Demo mode — showing mock data for San Francisco. Replace <code>API_KEY</code> with your <a href="https://openweathermap.org/api" target="_blank" rel="noreferrer" style={{ color: "#FB923C" }}>OpenWeatherMap</a> key to fetch live data.
            </div>
          )}

          {/* Loading state */}
          {loading && (
            <div style={{ animation: "fadeIn 0.3s ease" }}>
              <GlassCard style={{ marginBottom: 14, padding: 28 }}>
                <Skeleton h={160} r={16} mb={16} />
                <Skeleton h={24} w="60%" r={8} mb={8} />
                <Skeleton h={16} w="40%" r={6} />
              </GlassCard>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 14 }}>
                {[...Array(6)].map((_, i) => <GlassCard key={i} style={{ padding: 16 }}><Skeleton h={50} r={8} /></GlassCard>)}
              </div>
            </div>
          )}

          {/* Weather content */}
          {!loading && weather && (
            <div className="fade-in">
              {/* Current weather */}
              <GlassCard style={{ marginBottom: 14 }}>
                <CurrentWeather data={weather} unit={unit} />
              </GlassCard>

              {/* Stats */}
              <div style={{ marginBottom: 14 }}>
                <StatsGrid data={weather} unit={unit} />
              </div>

              {/* 5-day forecast */}
              {forecast && (
                <div>
                  <div style={{ fontSize: 12, color: sub, textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 600, marginBottom: 10 }}>
                    5-Day Forecast
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 8 }}>
                    {forecast.list.map((item, i) => (
                      <ForecastCard key={i} item={item} unit={unit} />
                    ))}
                  </div>
                </div>
              )}

              {/* Wind detail */}
              <GlassCard style={{ marginTop: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontSize: 12, color: sub, textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 600, marginBottom: 4 }}>Wind Direction</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color: txt }}>{weather.wind.speed} m/s</div>
                    <div style={{ fontSize: 13, color: sub }}>{weather.wind.deg}° bearing</div>
                  </div>
                  <div style={{ position: "relative", width: 80, height: 80 }}>
                    <svg viewBox="0 0 80 80" style={{ width: 80, height: 80 }}>
                      <circle cx="40" cy="40" r="36" fill="none" stroke={isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"} strokeWidth="2" />
                      {["N","E","S","W"].map((d, i) => (
                        <text key={d} x={40 + [0,28,0,-28][i]} y={40 + [-26,4,30,4][i]}
                          textAnchor="middle" fill={sub} fontSize="10" fontWeight="600" fontFamily="Inter">{d}</text>
                      ))}
                      <line
                        x1="40" y1="40"
                        x2={40 + 24 * Math.sin(weather.wind.deg * Math.PI / 180)}
                        y2={40 - 24 * Math.cos(weather.wind.deg * Math.PI / 180)}
                        stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round"
                      />
                      <circle cx="40" cy="40" r="3" fill="#38BDF8" />
                    </svg>
                  </div>
                </div>
              </GlassCard>

              {/* Humidity bar */}
              <GlassCard style={{ marginTop: 14 }}>
                <div style={{ fontSize: 12, color: sub, textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 600, marginBottom: 10 }}>Humidity</div>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ flex: 1, height: 8, borderRadius: 4, background: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)" }}>
                    <div style={{ height: "100%", borderRadius: 4, width: `${weather.main.humidity}%`, background: "linear-gradient(90deg, #38BDF8, #0284C7)", transition: "width 0.8s ease" }} />
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: txt, minWidth: 48, textAlign: "right" }}>{weather.main.humidity}%</div>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4, fontSize: 11, color: sub }}>
                  <span>Dry</span><span>Comfortable</span><span>Humid</span>
                </div>
              </GlassCard>

              {/* Footer */}
              <div style={{ textAlign: "center", marginTop: 20, fontSize: 11, color: sub }}>
                Last updated: {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} • Powered by OpenWeatherMap
              </div>
            </div>
          )}

          {/* Empty state */}
          {!loading && !weather && !error && (
            <GlassCard style={{ textAlign: "center", padding: 48 }}>
              <div style={{ fontSize: 56 }}>🌍</div>
              <div style={{ fontSize: 18, fontWeight: 600, color: txt, marginTop: 12 }}>Search for a city</div>
              <div style={{ fontSize: 14, color: sub, marginTop: 6 }}>Enter a city name or use your location</div>
            </GlassCard>
          )}
        </div>
      </div>
    </ThemeContext.Provider>
  );
}