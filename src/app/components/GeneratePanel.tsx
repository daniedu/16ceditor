"use client";

import { useState, useRef, useCallback } from "react";
import { ColorScheme } from "@/src/lib/types";
import { hexToHsl, hslToHex, tuneSchemeContrast } from "@/src/lib/color";
import { presets, BASE_KEYS } from "@/src/lib/presets";
import { extractPalette } from "@/src/lib/imagePalette";
import { Sparkles, Loader2, Image as ImageIcon } from "lucide-react";

function generateRandomScheme(name: string, seedHue?: number): ColorScheme {
  const hue = seedHue ?? Math.random() * 360;
  const scheme: Record<string, string> = {};
  for (let i = 0; i < 4; i++) {
    const t = i / 3;
    scheme[`base0${i}`] = hslToHex(hue, 15, 5 + t * 20);
  }
  for (let i = 4; i < 8; i++) {
    const t = (i - 4) / 3;
    scheme[`base0${i}`] = hslToHex(hue, 10, 40 + t * 40);
  }
  const hues = [0, 30, 60, 120, 180, 210, 270, 300];
  for (let i = 0; i < 8; i++) {
    const ah = (hue + hues[i] + Math.random() * 15) % 360;
    scheme[`base0${(i + 8).toString(16).toUpperCase()}`] = hslToHex(ah, 55 + Math.random() * 30, 45 + Math.random() * 20);
  }
  return {
    name,
    base00: scheme.base00 || "#131313",
    base01: scheme.base01 || "#1b1c1c",
    base02: scheme.base02 || "#1f2020",
    base03: scheme.base03 || "#353535",
    base04: scheme.base04 || "#93927b",
    base05: scheme.base05 || "#e4e2e1",
    base06: scheme.base06 || "#c3b48d",
    base07: scheme.base07 || "#e7ea54",
    base08: hslToHex(hue, 70, 55),
    base09: hslToHex((hue + 30) % 360, 65, 55),
    base0A: hslToHex((hue + 60) % 360, 75, 55),
    base0B: hslToHex((hue + 120) % 360, 60, 50),
    base0C: hslToHex((hue + 180) % 360, 55, 50),
    base0D: hslToHex((hue + 210) % 360, 60, 55),
    base0E: hslToHex((hue + 270) % 360, 55, 50),
    base0F: hslToHex((hue + 300) % 360, 45, 45),
  };
}

function generateFromBase(base: ColorScheme, seed: number): ColorScheme {
  const hueShift = seed * 30;
  const result = { ...base, name: `${base.name} Variant ${seed}` } as ColorScheme;
  for (const k of BASE_KEYS) {
    const hsl = hexToHsl(base[k]);
    (result as any)[k] = hslToHex((hsl.h + hueShift) % 360, Math.min(100, hsl.s + 10), Math.min(90, hsl.l + 5));
  }
  return result;
}

interface GeneratePanelProps {
  onSave: (s: ColorScheme) => void;
  scheme: ColorScheme;
}

type Mode = "image" | "random" | "variant";

export default function GeneratePanel({ onSave, scheme }: GeneratePanelProps) {
  const [mode, setMode] = useState<Mode>("image");
  const [baseColor, setBaseColor] = useState("#d4d742");
  const [basePreset, setBasePreset] = useState(presets[3]);
  const [generated, setGenerated] = useState<ColorScheme | null>(null);
  const [name, setName] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [light, setLight] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const previewScheme = generated || scheme;

  const handleGenerate = () => {
    const raw = mode === "random"
      ? generateRandomScheme("", hexToHsl(baseColor).h)
      : generateFromBase(basePreset, Math.floor(Math.random() * 12));
    // Same pass as the Rust app and the wallpaper path: readable ANSI colours,
    // selection text and a distinct accent, with hue/saturation preserved.
    const result = tuneSchemeContrast(raw);
    setGenerated(result);
    setName(result.name || "");
  };

  const handleSave = () => {
    if (!generated) return;
    onSave({ ...generated, name: name || "Untitled" });
    setGenerated(null);
    setName("");
  };

  const extract = useCallback(async (file: File, wantLight: boolean) => {
    setExtracting(true);
    try {
      // One generator, shared with the Rust app: recol + the tuned contrast pass.
      const result = await extractPalette(file, "recol", wantLight);
      setGenerated(result);
      setName(result.name);
      setLight(hexToHsl(result.base00).l > 50);
    } catch {
      setGenerated(null);
    } finally {
      setExtracting(false);
    }
  }, []);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setUploadedFile(f);
    void extract(f, light);
  }, [extract, light]);

  const handleApplyPolarity = (newLight: boolean) => {
    setLight(newLight);
    if (uploadedFile) void extract(uploadedFile, newLight);
  };

  const modes: { id: Mode; label: string }[] = [
    { id: "image", label: "From wallpaper" },
    { id: "random", label: "From hue" },
    { id: "variant", label: "From theme" },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <section className="panel space-y-4">
        <div>
          <h2 className="section-title">Create a theme</h2>
          <p className="muted text-[13px] mt-1">
            One generator — <strong style={{ color: scheme.base05 }}>recol</strong> — with contrast
            tuning applied automatically: readable ANSI colours, clear selection and a distinct accent.
          </p>
        </div>

        <div className="seg" role="tablist" aria-label="Creation mode">
          {modes.map((m) => (
            <button
              key={m.id}
              role="tab"
              aria-selected={mode === m.id}
              className="seg-btn focusable"
              style={{
                background: mode === m.id ? scheme.base0D : "transparent",
                color: mode === m.id ? scheme.base00 : scheme.base04,
              }}
              onClick={() => setMode(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>

        {mode === "image" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="field-label">GENERATOR</span>
              <span className="badge">recol · palettegen · tuned</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                className="btn focusable"
                style={{
                  background: !light ? scheme.base0D : scheme.base02,
                  color: !light ? scheme.base00 : scheme.base05,
                }}
                aria-pressed={!light}
                onClick={() => handleApplyPolarity(false)}
              >
                Dark
              </button>
              <button
                className="btn focusable"
                style={{
                  background: light ? scheme.base0D : scheme.base02,
                  color: light ? scheme.base00 : scheme.base04,
                }}
                aria-pressed={light}
                onClick={() => handleApplyPolarity(true)}
              >
                Light
              </button>
            </div>

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={handleFileChange}
              aria-label="Choose a wallpaper"
            />
            {generated?.sourceImage ? (
              <button
                className="relative block w-full h-40 overflow-hidden rounded-xl focusable"
                style={{ border: `1px solid ${scheme.base02}` }}
                onClick={() => fileRef.current?.click()}
                title="Change wallpaper"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={generated.sourceImage} alt="Source wallpaper" className="w-full h-full object-cover" />
                <span className="absolute inset-x-0 bottom-0 px-3 py-2 text-[12px]"
                  style={{ background: `${scheme.base00}cc`, color: scheme.base05 }}>
                  {uploadedFile?.name || "Wallpaper"} · change
                </span>
              </button>
            ) : (
              <button
                className="dropzone focusable"
                style={{ borderColor: scheme.base02, color: scheme.base04 }}
                onClick={() => fileRef.current?.click()}
              >
                <ImageIcon className="w-6 h-6 mb-2" style={{ color: scheme.base0D }} />
                <span className="text-[14px] font-medium">Choose a wallpaper</span>
                <span className="text-[12px] muted mt-1">PNG, JPEG or WebP · generated in your browser</span>
              </button>
            )}
            {extracting && (
              <div className="flex items-center gap-2 text-[13px]" style={{ color: scheme.base04 }} role="status">
                <Loader2 className="w-4 h-4 animate-spin" /> Extracting and tuning colours…
              </div>
            )}
          </div>
        )}

        {mode === "random" && (
          <div>
            <label className="field-label" htmlFor="seed-hue">BASE HUE SEED</label>
            <input
              id="seed-hue"
              type="color"
              value={baseColor}
              onChange={(e) => setBaseColor(e.target.value)}
              className="color-input focusable"
              style={{ borderColor: scheme.base02 }}
            />
          </div>
        )}

        {mode === "variant" && (
          <div>
            <span className="field-label">BASE THEME</span>
            <div className="grid grid-cols-2 gap-2 mt-2 max-h-52 overflow-y-auto">
              {presets.map((p) => (
                <button
                  key={p.slug}
                  className="preset-chip focusable"
                  style={{
                    background: basePreset.slug === p.slug ? `${p.base0D}22` : "transparent",
                    borderColor: basePreset.slug === p.slug ? p.base0D : scheme.base02,
                    color: basePreset.slug === p.slug ? p.base05 : scheme.base04,
                  }}
                  aria-pressed={basePreset.slug === p.slug}
                  onClick={() => setBasePreset(p)}
                >
                  <span className="flex shrink-0">
                    {["base00", "base0A", "base03"].map((k, i) => (
                      <span key={k} className="w-2 h-4"
                        style={{ background: (p as any)[k], borderLeft: i ? `1px solid ${scheme.base02}` : "none" }} />
                    ))}
                  </span>
                  <span className="truncate">{p.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center gap-3">
          <button className="btn-primary focusable" onClick={mode === "image" ? () => fileRef.current?.click() : handleGenerate}>
            <Sparkles className="w-4 h-4" />
            {mode === "image" ? "Pick wallpaper" : "Generate"}
          </button>
          {generated && (
            <button className="btn focusable" style={{ borderColor: scheme.base02, color: scheme.base05 }} onClick={handleSave}>
              Save theme
            </button>
          )}
        </div>
      </section>

      <section className="panel space-y-4">
        <div>
          <h2 className="section-title">Result</h2>
          <p className="muted text-[13px] mt-1">This is the palette that will be exported.</p>
        </div>
        {generated ? (
          <>
            <div className="grid grid-cols-8 gap-1.5">
              {BASE_KEYS.map((k) => (
                <div key={k} className="rounded-lg overflow-hidden" style={{ border: `1px solid ${scheme.base02}` }}>
                  <div className="h-10" style={{ background: previewScheme[k] }} />
                  <div className="px-1 py-1 text-[9px] text-center" style={{ color: scheme.base04, background: scheme.base01 }}>{k.slice(4)}</div>
                </div>
              ))}
            </div>
            <label className="field-label" htmlFor="theme-name">THEME NAME</label>
            <input
              id="theme-name"
              className="text-input focusable"
              style={{ borderColor: scheme.base02, color: scheme.base05, background: scheme.base00 }}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Untitled"
            />
          </>
        ) : (
          <div className="empty-state" style={{ borderColor: scheme.base02, color: scheme.base04 }}>
            {mode === "image" ? "Choose a wallpaper to generate a tuned theme." : "Generate a palette to preview it here."}
          </div>
        )}
      </section>
    </div>
  );
}
