import { useMemo, useState } from 'react';
import {
  AreaSeries,
  BarSeries,
  ChartCanvas,
  ChartProvider,
  Legend,
  LineSeries,
  PALETTES,
  ReferenceLine,
  THEMES,
  Tooltip,
  XAxis,
  YAxis,
  createTheme,
  type BuiltinThemeName,
  type PaletteName,
} from 'slate';
import { ApiTable, DocExample, DocPage, type ApiRow } from '../components';
import type { PageId } from '../navigation';

const THEME_API_ROWS: readonly ApiRow[] = [
  { name: 'background / plotBackground', type: 'string', defaultValue: '#fbfbfa / #111317', description: 'Outer chart canvas ground and interior plot fill (differentiate them for inset terminal/blueprint frames).' },
  { name: 'text / textMuted', type: 'string', defaultValue: '#111214 / #595d66', description: 'Primary data ink and muted axis/tick/caption typography color.' },
  { name: 'axisLine / gridLine', type: 'string', defaultValue: '#23262b / rgba(…)', description: 'Axis baseline spine stroke and subtle DPR-snapped hairline grid stroke.' },
  { name: 'crosshair', type: 'string', defaultValue: 'rgba(…, 0.42)', description: 'Default crosshair hairline color.' },
  { name: 'selectionFill / selectionStroke', type: 'string', defaultValue: 'cobalt tint', description: 'Fill and border color for brush selections, marquee zoom boxes, and pinned tooltip borders.' },
  { name: 'tooltipBackground / tooltipBorder / tooltipText / tooltipShadow', type: 'string', defaultValue: 'editorial paper', description: 'Complete tooltip card surface, rule, ink, and shadow tokens.' },
  { name: 'fontFamily / monoFontFamily / fontSize', type: 'string / number', defaultValue: 'IBM Plex Sans/Mono · 11', description: 'Typography stacks (tabular mono numerals are used automatically for numeric ticks & readouts).' },
  { name: 'palette', type: 'readonly string[]', defaultValue: 'PALETTES.slate', description: 'Ordered ink palette for series 0..N; beyond palette length Slate uses golden-angle HSL dispersion.' },
  { name: 'plotBorder', type: 'string | undefined', defaultValue: 'undefined', description: 'Optional built-in frame stroke around the plot rectangle (enabled in financial, blueprint & high-contrast themes).', isNew: true },
  { name: 'axisLabelUppercase', type: 'boolean', defaultValue: 'true', description: 'Controls default casing of X/Y axis titles across all axes.', isNew: true },
  { name: 'tooltipRadius', type: 'number', defaultValue: '0', description: 'Border radius in px applied to default <Tooltip /> containers.', isNew: true },
];

export function ThemingStylingPage({
  theme,
  onNavigate,
}: {
  theme: 'light' | 'dark';
  onNavigate: (id: PageId) => void;
}) {
  const [preset, setPreset] = useState<BuiltinThemeName>('financial');
  const [builderBase, setBuilderBase] = useState<BuiltinThemeName>(theme);
  const [paletteName, setPaletteName] = useState<PaletteName>('broadsheet');
  const [customPlotBorder, setCustomPlotBorder] = useState(true);
  const [tooltipRadius, setTooltipRadius] = useState(0);
  const [uppercaseLabels, setUppercaseLabels] = useState(true);

  const customTheme = useMemo(
    () =>
      createTheme(builderBase, {
        name: `${builderBase}-custom`,
        palette: PALETTES[paletteName],
        plotBorder: customPlotBorder ? THEMES[builderBase].axisLine : undefined,
        tooltipRadius,
        axisLabelUppercase: uppercaseLabels,
      }),
    [builderBase, paletteName, customPlotBorder, tooltipRadius, uppercaseLabels]
  );

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'];
  const demo = useMemo(
    () => ({
      bars: months.map((m, i) => ({ x: m, y: [44, 52, 61, 58, 72, 84, 79, 95][i] })),
      trend: months.map((m, i) => ({ x: m, y: [36, 42, 48, 55, 63, 71, 76, 88][i] })),
      floor: months.map((m, i) => ({ x: m, y: [18, 21, 24, 23, 28, 32, 30, 36][i] })),
    }),
    []
  );

  return (
    <DocPage pageId="customization/theming" onNavigate={onNavigate}>
      <DocExample
        id="theme-presets"
        kicker="6 Built-In Publication Themes · NEW"
        title="Interactive Built-In Theme Explorer"
        description="Switch instantaneously between light (Swiss Paper), dark (Matte Charcoal), financial (Terminal), blueprint (Architectural Cyanotype), warm (Broadsheet Newsprint), and high-contrast (WCAG AAA + Okabe-Ito)."
        code={`<ChartProvider
  theme="${preset}"
  tooltipMode="x"
  crosshair={{ x: true, y: true, labels: true }}
>
  <ChartCanvas height={290}>
    <XAxis label="Fiscal Month" />
    <YAxis label="Index ($M)" tickFormat={(v) => \`$\${v}M\`} />
    <ReferenceLine axis="y" value={75} label="Benchmark $75M" />
    <AreaSeries id="floor" name="Recurring Base" data={floor} curve="monotone" fillOpacity={0.22} />
    <BarSeries id="gross" name="Gross Volume" data={bars} opacity={0.86} dataLabels />
    <LineSeries id="trend" name="Trailing Target" data={trend} curve="monotone" lineWidth={2.3} showPoints />
    <Tooltip />
  </ChartCanvas>
  <Legend showHoverValues />
</ChartProvider>`}
        controls={
          <div className="seg-group">
            {(['light', 'dark', 'financial', 'blueprint', 'warm', 'high-contrast'] as BuiltinThemeName[]).map((name) => (
              <button key={name} type="button" className={`seg-btn ${preset === name ? 'active' : ''}`} onClick={() => setPreset(name)}>
                {name}
              </button>
            ))}
          </div>
        }
      >
        <ChartProvider
          theme={preset}
          tooltipMode="x"
          crosshair={{ x: true, y: true, labels: true }}
          title={`Slate Theme — ${preset}`}
        >
          <div
            style={{
              background: THEMES[preset].background,
              color: THEMES[preset].text,
              padding: 12,
              border: `1px solid ${THEMES[preset].gridLine}`,
            }}
          >
            <ChartCanvas height={290}>
              <XAxis label="Fiscal Month" />
              <YAxis label="Index ($M)" tickFormat={(v) => `$${v}M`} />
              <ReferenceLine axis="y" value={75} label="Benchmark $75M" />
              <AreaSeries id="floor" name="Recurring Base" data={demo.floor} curve="monotone" fillOpacity={0.22} />
              <BarSeries id="gross" name="Gross Volume" data={demo.bars} opacity={0.86} dataLabels />
              <LineSeries id="trend" name="Trailing Target" data={demo.trend} curve="monotone" lineWidth={2.3} showPoints />
              <Tooltip />
            </ChartCanvas>
            <div style={{ paddingTop: 10 }}>
              <Legend showHoverValues />
            </div>
          </div>
        </ChartProvider>
      </DocExample>

      <DocExample
        id="theme-builder"
        kicker="Composable Theme Tokens · NEW"
        title="Live Custom Theme Builder with createTheme()"
        description="Start from any built-in preset and override palette, plotBorder, tooltipRadius, axisLabelUppercase, or any typography/color token cleanly."
        code={`import { createTheme, PALETTES } from 'slate';

const brandTheme = createTheme('${builderBase}', {
  name: '${builderBase}-custom',
  palette: PALETTES['${paletteName}'],
  plotBorder: ${customPlotBorder ? `'${THEMES[builderBase].axisLine}'` : 'undefined'},
  tooltipRadius: ${tooltipRadius},
  axisLabelUppercase: ${uppercaseLabels},
});

<Chart theme={brandTheme} height={240}>...</Chart>`}
        controls={
          <>
            <select className="select-input" value={builderBase} onChange={(e) => setBuilderBase(e.target.value as BuiltinThemeName)}>
              {(['light', 'dark', 'warm', 'financial', 'blueprint', 'high-contrast'] as BuiltinThemeName[]).map((b) => (
                <option key={b} value={b}>Base: {b}</option>
              ))}
            </select>
            <select className="select-input" value={paletteName} onChange={(e) => setPaletteName(e.target.value as PaletteName)}>
              {(Object.keys(PALETTES) as PaletteName[]).map((p) => (
                <option key={p} value={p}>Palette: {p}</option>
              ))}
            </select>
            <div className="seg-group">
              <button type="button" className={`seg-btn ${customPlotBorder ? 'active' : ''}`} onClick={() => setCustomPlotBorder((v) => !v)}>
                plotBorder
              </button>
              <button type="button" className={`seg-btn ${uppercaseLabels ? 'active' : ''}`} onClick={() => setUppercaseLabels((v) => !v)}>
                Uppercase Axis
              </button>
              <button type="button" className={`seg-btn ${tooltipRadius > 0 ? 'active' : ''}`} onClick={() => setTooltipRadius((r) => (r === 0 ? 6 : 0))}>
                Tooltip Radius: {tooltipRadius}px
              </button>
            </div>
          </>
        }
      >
        <ChartProvider theme={customTheme} tooltipMode="x">
          <div style={{ background: customTheme.background, padding: 12, border: `1px solid ${customTheme.gridLine}` }}>
            <ChartCanvas height={240}>
              <XAxis label="Fiscal Quarter" />
              <YAxis label="Performance" />
              <BarSeries id="b-c" name="Actuals" data={demo.bars} />
              <LineSeries id="l-c" name="Forecast" data={demo.trend} curve="monotone" showPoints />
              <Tooltip />
            </ChartCanvas>
            <div style={{ paddingTop: 8 }}>
              <Legend />
            </div>
          </div>
        </ChartProvider>
      </DocExample>

      <section id="theme-palettes" className="doc-section">
        <h2 className="doc-h2">Curated Ink &amp; Accessibility Palettes</h2>
        <p className="doc-p">
          Every palette exported via <code>PALETTES</code> is print-calibrated for contrast and legibility — including <code>okabe-ito</code> for deuteranopia/protanopia accessibility.
        </p>
        <div className="palette-strip">
          {(Object.entries(PALETTES) as Array<[PaletteName, readonly string[]]>).map(([name, colors]) => (
            <div key={name} className="palette-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <code style={{ fontSize: 11.5, fontWeight: 600 }}>{name}</code>
                <span className="mono" style={{ fontSize: 10, color: 'var(--ink-muted)' }}>{colors.length} inks</span>
              </div>
              <div className="palette-swatches">
                {colors.slice(0, 8).map((c) => (
                  <span key={c} className="palette-swatch" style={{ background: c }} title={c} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="theme-api" className="doc-section">
        <ApiTable title="ChartTheme Tokens" rows={THEME_API_ROWS} />
      </section>
    </DocPage>
  );
}
