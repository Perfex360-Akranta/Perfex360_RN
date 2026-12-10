import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  LayoutChangeEvent,
  Platform,
} from 'react-native';
import {CartesianChart, Line, Area} from 'victory-native';
import {matchFont} from 'react-native-skia';
import MultiStyleChart from './MultiStyleChart';

const CHART_HEIGHT = 250;
const BENEFIT = '#506FD8';
const VERIFIED = '#38B978';
const PAD_X = 20; // must match domainPadding left/right below
const TOOLTIP_W = 130;

const font = matchFont({
  fontFamily: Platform.select({ios: 'Helvetica', default: 'sans-serif'}),
  fontSize: 10,
});

interface Props {
  data: any;
}

interface ChartPoint {
  [key: string]: unknown;
  index: number;
  month: string;
  fullMonth: string;
  benefit: number;
  verified: number;
}

interface Bounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const formatAmount = (value: number): string => {
  if (value >= 10000000) {
    return `${(value / 10000000).toFixed(1)} Cr`;
  }
  if (value >= 100000) {
    return `${(value / 100000).toFixed(1)} L`;
  }
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)} K`;
  }
  return `${value}`;
};

const SummaryStrip = ({
  totalBenefit,
  totalVerified,
}: {
  totalBenefit: number;
  totalVerified: number;
}) => (
  <View style={styles.summary}>
    <View style={styles.summaryItem}>
      <Text style={styles.summaryLabel}>Total Benefit</Text>
      <Text style={styles.benefitValue}>₹{formatAmount(totalBenefit)}</Text>
    </View>

    <View style={styles.summaryItem}>
      <Text style={styles.summaryLabel}>Total Verified</Text>
      <Text style={styles.verifyValue}>₹{formatAmount(totalVerified)}</Text>
    </View>
  </View>
);

const KaizenBody = ({
  chartData,
  totalBenefit,
  totalVerified,
}: {
  chartData: ChartPoint[];
  totalBenefit: number;
  totalVerified: number;
}) => {
  const [chartWidth, setChartWidth] = useState(0);
  const [bounds, setBounds] = useState<Bounds | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const chartKey = chartData
    .map(d => `${d.month}:${d.benefit}:${d.verified}`)
    .join('|');

  useEffect(() => {
    setActiveIndex(null);
  }, [chartKey]);

  const n = chartData.length;
  const maxVal = Math.max(
    ...chartData.map(d => Math.max(d.benefit, d.verified)),
    1,
  );
  const yMax = maxVal * 1.15;

  const handleChartLayout = (event: LayoutChangeEvent) => {
    const w = Math.floor(event.nativeEvent.layout.width);
    if (w > 0) {
      setChartWidth(previous => (previous === w ? previous : w));
    }
  };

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

  const active = activeIndex !== null ? chartData[activeIndex] : null;
  const activeX = active && bounds ? xForIndex(active.index) : 0;
  const slotW = bounds ? (bounds.right - bounds.left) / n : 0;
  const tooltipLeft = Math.min(
    Math.max(activeX - TOOLTIP_W / 2, 0),
    Math.max(chartWidth - TOOLTIP_W, 0),
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Kaizen Benefit Trend</Text>
      <Text style={styles.subtitle}>Monthly benefit and verified amount</Text>

      <SummaryStrip
        totalBenefit={totalBenefit}
        totalVerified={totalVerified}
      />

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendColor, {backgroundColor: BENEFIT}]} />
          <Text style={styles.legendText}>Benefit</Text>
        </View>

        <View style={styles.legendItem}>
          <View style={[styles.legendColor, {backgroundColor: VERIFIED}]} />
          <Text style={styles.legendText}>Verified</Text>
        </View>
      </View>

      <View style={styles.chartContainer} onLayout={handleChartLayout}>
        {chartWidth > 0 && (
          <View style={{width: chartWidth, height: CHART_HEIGHT}}>
            <CartesianChart
              key={`${chartWidth}-${chartKey}`}
              data={chartData}
              xKey="index"
              yKeys={['benefit', 'verified']}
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
                    : {
                        left: b.left,
                        right: b.right,
                        top: b.top,
                        bottom: b.bottom,
                      },
                )
              }
              xAxis={{
                font,
                tickValues: chartData.map(d => d.index),
                formatXLabel: (v: number) => chartData[v]?.month ?? '',
                labelColor: '#526B7A',
                lineColor: '#B8C8D4',
                lineWidth: 1,
              }}
              yAxis={[
                {
                  yKeys: ['benefit', 'verified'],
                  font,
                  tickCount: 5,
                  formatYLabel: (v: number) => formatAmount(Math.round(v)),
                  labelColor: '#526B7A',
                  lineColor: '#E5EEF4',
                  lineWidth: 1,
                },
              ]}>
              {({points, chartBounds}) => (
                <>
                  <Area
                    points={points.benefit}
                    y0={chartBounds.bottom}
                    curveType="monotoneX"
                    color={BENEFIT}
                    opacity={0.12}
                  />
                  <Line
                    points={points.benefit}
                    curveType="monotoneX"
                    color={BENEFIT}
                    strokeWidth={3}
                  />
                  <Line
                    points={points.verified}
                    curveType="monotoneX"
                    color={VERIFIED}
                    strokeWidth={3}
                  />
                </>
              )}
            </CartesianChart>

            {active && bounds && (
              <View pointerEvents="none" style={styles.overlay}>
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
                  <Text style={styles.tooltipTitle}>{active.month}</Text>
                  <Text style={styles.tooltipLine}>
                    <Text style={{color: BENEFIT}}>● </Text>
                    Benefit: ₹{formatAmount(active.benefit)}
                  </Text>
                  <Text style={styles.tooltipLine}>
                    <Text style={{color: VERIFIED}}>● </Text>
                    Verified: ₹{formatAmount(active.verified)}
                  </Text>
                </View>
              </View>
            )}

            <View
              style={styles.overlay}
              onStartShouldSetResponder={() => true}
              onMoveShouldSetResponder={() => true}
              onResponderGrant={e => handleTouch(e.nativeEvent.locationX)}
              onResponderMove={e => handleTouch(e.nativeEvent.locationX)}
            />
          </View>
        )}
      </View>
    </View>
  );
};

/* Outer component: no hooks, so the early return is safe */
const KaizenBenefitTrendChart = ({data}: Props) => {
  const monthlyTrend = data?.monthlyTrend;
  if (!data || !Array.isArray(monthlyTrend) || monthlyTrend.length === 0) {
    return null;
  }

  const totalBenefit = Number(data.totalBenefitAmount) || 0;
  const totalVerified = Number(data.totalVerifyAmount) || 0;

  const chartData: ChartPoint[] = monthlyTrend.map(
    (item: any, index: number) => ({
      index,
      month: item.monthLabel ? String(item.monthLabel).substring(0, 3) : '',
      fullMonth: item.monthLabel ? String(item.monthLabel) : '',
      benefit: Number(item.benefitAmount) || 0,
      verified: Number(item.verifyAmount) || 0,
    }),
  );

  return (
    <MultiStyleChart
      title="Kaizen Benefit Trend"
      subtitle="Monthly benefit and verified amount"
      kind="trend"
      rows={chartData.map(d => ({
        label: d.month,
        fullLabel: d.fullMonth,
        values: [d.benefit, d.verified],
      }))}
      series={[
        {name: 'Benefit', color: BENEFIT},
        {name: 'Verified', color: VERIFIED},
      ]}
      formatValue={v => formatAmount(Math.round(v))}
      formatTooltipValue={v => `₹${formatAmount(v)}`}
      header={
        <SummaryStrip
          totalBenefit={totalBenefit}
          totalVerified={totalVerified}
        />
      }
      original={
        <KaizenBody
          chartData={chartData}
          totalBenefit={totalBenefit}
          totalVerified={totalVerified}
        />
      }
    />
  );
};

const styles = StyleSheet.create({
  container: {
    margin: 10,
    padding: 15,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D4E7F2',
    elevation: 3,
  },
  title: {fontSize: 17, fontWeight: '700', color: '#003B69'},
  subtitle: {marginTop: 3, fontSize: 12, color: '#46718E'},
  summary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    marginBottom: 8,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E5EEF4',
  },
  summaryItem: {flex: 1, minWidth: 0},
  summaryLabel: {fontSize: 11, color: '#607D8B'},
  benefitValue: {
    marginTop: 3,
    fontSize: 17,
    fontWeight: '700',
    color: BENEFIT,
  },
  verifyValue: {
    marginTop: 3,
    fontSize: 17,
    fontWeight: '700',
    color: VERIFIED,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 10,
    marginBottom: 5,
    gap: 18,
  },
  legendItem: {flexDirection: 'row', alignItems: 'center'},
  legendColor: {width: 12, height: 12, borderRadius: 2, marginRight: 5},
  legendText: {fontSize: 11, color: '#526B7A'},
  chartContainer: {
    width: '100%',
    height: CHART_HEIGHT,
    overflow: 'hidden',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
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
});

export default KaizenBenefitTrendChart;