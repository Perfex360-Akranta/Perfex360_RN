import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Platform,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import {
  CartesianChart,
  StackedBar,
  BarGroup,
  Bar,
  Line,
  Area,
  Scatter,
  PolarChart,
  Pie,
} from 'victory-native';
import {matchFont} from 'react-native-skia';

export interface MultiStyleRow {
  label: string; // x-axis label
  fullLabel?: string; // tooltip title (defaults to label)
  values: number[]; // one value per series (max 2)
  color?: string; // slice colour for kind="share"
}

export interface MultiStyleSeries {
  name: string;
  color: string;
}

export interface DonutSlice {
  [key: string]: unknown; // needed by PolarChart typings
  label: string;
  value: number;
  color: string;
}

export type ChartKind = 'compare' | 'trend' | 'share';

interface Props {
  title: string;
  subtitle: string;
  kind: ChartKind;
  rows: MultiStyleRow[];
  series: MultiStyleSeries[];
  formatValue?: (v: number) => string; // y-axis labels
  formatTooltipValue?: (v: number) => string; // tooltip values
  stackable?: boolean; // false = hide "Stacked" (e.g. identified includes closed)
  header?: React.ReactNode; // shown under the subtitle (totals etc.)
  footer?: React.ReactNode; // shown under the chart (lists etc.)
  extraLine?: (row: MultiStyleRow, index: number) => string; // extra tooltip line
  donutSlices?: DonutSlice[]; // override donut slices
  donutCenter?: {value: string; label: string}; // override donut centre text
  original?: React.ReactNode; // your existing chart, shown under the "Default" chip
}

type ChartStyle =
  | 'Default'
  | 'Stacked'
  | 'Grouped'
  | 'Bar'
  | 'Line'
  | 'Curved'
  | 'Step'
  | 'Area'
  | 'Dots'
  | 'Donut'
  | 'Pie';

interface Bounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const PALETTE = [
  '#506FD8',
  '#ACD52A',
  '#F28E2B',
  '#7C4DFF',
  '#1FB6D8',
  '#E15759',
  '#59A14F',
  '#76B7B2',
];

const getStyles = (
  kind: ChartKind,
  seriesCount: number,
  stackable: boolean,
): ChartStyle[] => {
  let list: ChartStyle[];
  if (kind === 'share') {
    list = ['Donut', 'Pie', 'Bar'];
  } else if (kind === 'trend') {
    list =
      seriesCount > 1
        ? ['Grouped', 'Stacked', 'Line', 'Curved', 'Step', 'Area', 'Dots']
        : ['Bar', 'Line', 'Curved', 'Step', 'Area', 'Dots'];
  } else {
    list = ['Stacked', 'Grouped', 'Line', 'Area', 'Donut'];
  }
  return stackable ? list : list.filter(s => s !== 'Stacked');
};

const {width} = Dimensions.get('window');
const CHART_WIDTH = width - 60;
const CHART_HEIGHT = 240;
const PAD_X = 30;
const TOOLTIP_W = 130;

const font = matchFont({
  fontFamily: Platform.select({ios: 'Helvetica', default: 'sans-serif'}),
  fontSize: 10,
});

const MultiStyleChart = ({
  title,
  subtitle,
  kind,
  rows,
  series,
  formatValue = v => `${Math.round(v)}`,
  formatTooltipValue,
  stackable = true,
  header,
  footer,
  extraLine,
  donutSlices,
  donutCenter,
  original,
}: Props) => {
  const styleList = getStyles(kind, series.length, stackable);
  const [chartStyle, setChartStyle] = useState<ChartStyle>(
    original ? 'Default' : styleList[0],
  );
  const [bounds, setBounds] = useState<Bounds | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const dataKey = (rows ?? [])
    .map(r => `${r.label}:${r.values.join(',')}`)
    .join('|');

  useEffect(() => {
    setActiveIndex(null);
  }, [dataKey]);

  const tipFormat = formatTooltipValue ?? formatValue;
  const chips: ChartStyle[] = original ? ['Default', ...styleList] : styleList;

  const switcher = (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.switcher}>
      {chips.map(s => (
        <TouchableOpacity
          key={s}
          onPress={() => {
            setActiveIndex(null);
            setChartStyle(s);
          }}
          style={[styles.chip, chartStyle === s && styles.chipActive]}>
          <Text
            style={[styles.chipText, chartStyle === s && styles.chipTextActive]}>
            {s}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  if (!rows?.length) {
    return null;
  }

  if (chartStyle === 'Default' && original) {
    return (
      <View>
        {switcher}
        {original}
      </View>
    );
  }

  const two = series.length > 1;
  const n = rows.length;
  const chartData = rows.map((r, index) => ({
    index,
    label: r.label,
    v0: r.values[0] ?? 0,
    v1: r.values[1] ?? 0,
  }));
  const yKeys = (two ? ['v0', 'v1'] : ['v0']) as ('v0' | 'v1')[];

  const maxVal = Math.max(
    ...chartData.map(d =>
      chartStyle === 'Stacked' ? d.v0 + d.v1 : Math.max(d.v0, d.v1),
    ),
    1,
  );
  const yMax = Math.ceil(maxVal * 1.15);

  /* Donut / Pie slices */
  const slices: DonutSlice[] =
    donutSlices ??
    (kind === 'share'
      ? rows.map((r, i) => ({
          label: r.label,
          value: r.values[0] ?? 0,
          color: r.color ?? PALETTE[i % PALETTE.length],
        }))
      : series.map((s, i) => ({
          label: s.name,
          value: chartData.reduce((sum, d) => sum + (i === 0 ? d.v0 : d.v1), 0),
          color: s.color,
        })));
  const sliceTotal = slices.reduce((s, x) => s + x.value, 0);
  const centre = donutCenter ?? {value: tipFormat(sliceTotal), label: 'Total'};
  const isPolar = chartStyle === 'Donut' || chartStyle === 'Pie';
  const polarKey = slices.map(s => `${s.label}:${s.value}`).join('|');

  /* Tooltip */
  const xForIndex = (i: number) => {
    if (!bounds) return 0;
    const inner = bounds.right - bounds.left - PAD_X * 2;
    return n === 1
      ? bounds.left + PAD_X + inner / 2
      : bounds.left + PAD_X + (inner * i) / (n - 1);
  };

  const handleTouch = (touchX: number) => {
    if (!bounds) return;
    let nearest = 0;
    let best = Infinity;
    for (let i = 0; i < n; i++) {
      const d = Math.abs(xForIndex(i) - touchX);
      if (d < best) {
        best = d;
        nearest = i;
      }
    }
    setActiveIndex(nearest);
  };

  const activeRow = activeIndex !== null ? rows[activeIndex] : null;
  const activeX = activeRow && bounds ? xForIndex(activeIndex as number) : 0;
  const slotW = bounds ? (bounds.right - bounds.left) / n : 0;
  const tooltipLeft = Math.min(
    Math.max(activeX - TOOLTIP_W / 2, 0),
    CHART_WIDTH - TOOLTIP_W,
  );

  const showLegend = kind !== 'share' && two;

  return (
    <View>
      {switcher}
      <View style={styles.container}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>

        {header}

        {showLegend && (
          <View style={styles.legend}>
            {series.map(s => (
              <View key={s.name} style={styles.legendItem}>
                <View style={[styles.legendBox, {backgroundColor: s.color}]} />
                <Text style={styles.legendText}>{s.name}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={{width: CHART_WIDTH, height: CHART_HEIGHT}}>
          {isPolar ? (
            <>
              <PolarChart
                key={`${chartStyle}-${polarKey}`}
                data={slices}
                labelKey="label"
                valueKey="value"
                colorKey="color"
                canvasStyle={{width: CHART_WIDTH, height: CHART_HEIGHT}}>
                <Pie.Chart innerRadius={chartStyle === 'Donut' ? '55%' : 0} />
              </PolarChart>
              {chartStyle === 'Donut' && (
                <View style={styles.donutCenter} pointerEvents="none">
                  <Text style={styles.donutValue}>{centre.value}</Text>
                  <Text style={styles.donutLabel}>{centre.label}</Text>
                </View>
              )}
            </>
          ) : (
            <>
              <CartesianChart
                key={`${chartStyle}-${dataKey}`}
                data={chartData}
                xKey="index"
                yKeys={yKeys}
                domain={{y: [0, yMax]}}
                domainPadding={{left: PAD_X, right: PAD_X, top: 20}}
                onChartBoundsChange={b =>
                  setBounds(prev =>
                    prev &&
                    prev.left === b.left &&
                    prev.right === b.right &&
                    prev.top === b.top &&
                    prev.bottom === b.bottom
                      ? prev
                      : {left: b.left, right: b.right, top: b.top, bottom: b.bottom},
                  )
                }
                xAxis={{
                  font,
                  tickValues: chartData.map(d => d.index),
                  formatXLabel: (v: number) => chartData[v]?.label ?? '',
                  labelColor: '#4D5B66',
                  lineColor: '#B8C8D4',
                  lineWidth: 1,
                }}
                yAxis={[
                  {
                    yKeys,
                    font,
                    tickCount: 5,
                    formatYLabel: (v: number) => formatValue(v),
                    labelColor: '#4D5B66',
                    lineColor: '#E8EEF3',
                    lineWidth: 1,
                  },
                ]}>
                {({points, chartBounds}) => {
                  const pa = points.v0;
                  const pb = (points as any).v1;
                  const ca = series[0].color;
                  const cb = series[1]?.color ?? ca;
                  switch (chartStyle) {
                    case 'Bar':
                      return (
                        <Bar
                          points={pa}
                          chartBounds={chartBounds}
                          color={ca}
                          innerPadding={0.4}
                          roundedCorners={{topLeft: 4, topRight: 4}}
                        />
                      );
                    case 'Grouped':
                      return (
                        <BarGroup
                          chartBounds={chartBounds}
                          betweenGroupPadding={0.3}
                          withinGroupPadding={0.1}>
                          <BarGroup.Bar points={pa} color={ca} />
                          <BarGroup.Bar points={pb} color={cb} />
                        </BarGroup>
                      );
                    case 'Line':
                    case 'Curved':
                    case 'Step': {
                      const curve =
                        chartStyle === 'Curved'
                          ? 'natural'
                          : chartStyle === 'Step'
                          ? 'step'
                          : 'linear';
                      return (
                        <>
                          <Line points={pa} color={ca} strokeWidth={3} curveType={curve} />
                          {two && (
                            <Line points={pb} color={cb} strokeWidth={3} curveType={curve} />
                          )}
                        </>
                      );
                    }
                    case 'Area':
                      return (
                        <>
                          <Area
                            points={pa}
                            y0={chartBounds.bottom}
                            color={ca}
                            opacity={0.4}
                            curveType="natural"
                          />
                          {two ? (
                            <Area
                              points={pb}
                              y0={chartBounds.bottom}
                              color={cb}
                              opacity={0.35}
                              curveType="natural"
                            />
                          ) : (
                            <Line points={pa} color={ca} strokeWidth={3} curveType="natural" />
                          )}
                        </>
                      );
                    case 'Dots':
                      return (
                        <>
                          <Line points={pa} color={ca} strokeWidth={1.5} curveType="linear" />
                          <Scatter points={pa} radius={5} color={ca} />
                          {two && (
                            <>
                              <Line points={pb} color={cb} strokeWidth={1.5} curveType="linear" />
                              <Scatter points={pb} radius={5} color={cb} />
                            </>
                          )}
                        </>
                      );
                    default:
                      return (
                        <StackedBar
                          chartBounds={chartBounds}
                          points={two ? [pa, pb] : [pa]}
                          colors={two ? [ca, cb] : [ca]}
                          barOptions={({isTop}) => ({
                            roundedCorners: isTop
                              ? {topLeft: 4, topRight: 4}
                              : undefined,
                          })}
                        />
                      );
                  }
                }}
              </CartesianChart>

              {activeRow && bounds && (
                <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                  <View
                    style={[
                      styles.highlight,
                      {
                        left: activeX - slotW / 2,
                        width: slotW,
                        top: bounds.top,
                        height: bounds.bottom - bounds.top,
                      },
                    ]}
                  />
                  <View style={[styles.tooltip, {left: tooltipLeft}]}>
                    <Text style={styles.tooltipTitle}>
                      {activeRow.fullLabel ?? activeRow.label}
                    </Text>
                    {series.map((s, i) => (
                      <Text key={s.name} style={styles.tooltipLine}>
                        {s.name}: {tipFormat(activeRow.values[i] ?? 0)}
                      </Text>
                    ))}
                    {extraLine && (
                      <Text style={styles.tooltipLine}>
                        {extraLine(activeRow, activeIndex as number)}
                      </Text>
                    )}
                  </View>
                </View>
              )}

              <View
                style={StyleSheet.absoluteFill}
                onStartShouldSetResponder={() => true}
                onMoveShouldSetResponder={() => true}
                onResponderGrant={e => handleTouch(e.nativeEvent.locationX)}
                onResponderMove={e => handleTouch(e.nativeEvent.locationX)}
              />
            </>
          )}
        </View>

        {footer}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    margin: 10,
    padding: 15,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    elevation: 3,
  },
  title: {fontSize: 17, fontWeight: '700', color: '#003B69'},
  subtitle: {marginTop: 3, marginBottom: 12, color: '#46718E'},
  switcher: {marginHorizontal: 10, marginTop: 10, flexGrow: 0},
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    marginRight: 8,
    borderRadius: 16,
    backgroundColor: '#EEF3F7',
  },
  chipActive: {backgroundColor: '#003B69'},
  chipText: {fontSize: 12, color: '#263746'},
  chipTextActive: {color: '#FFFFFF', fontWeight: '600'},
  legend: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 10,
    gap: 18,
  },
  legendItem: {flexDirection: 'row', alignItems: 'center'},
  legendBox: {width: 12, height: 12, borderRadius: 2, marginRight: 5},
  legendText: {color: '#263746', fontSize: 12},
  highlight: {position: 'absolute', backgroundColor: 'rgba(8,125,180,0.08)'},
  tooltip: {
    position: 'absolute',
    top: 0,
    width: TOOLTIP_W,
    paddingVertical: 6,
    paddingHorizontal: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#D4E7F2',
    elevation: 4,
  },
  tooltipTitle: {fontSize: 12, fontWeight: '700', color: '#003B69'},
  tooltipLine: {fontSize: 11, color: '#263746', marginTop: 1},
  donutCenter: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutValue: {fontSize: 22, fontWeight: '700', color: '#003B69'},
  donutLabel: {fontSize: 12, color: '#46718E'},
});

export default MultiStyleChart;