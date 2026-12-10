import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Platform,
  TouchableOpacity, // NEW
  ScrollView, // NEW
} from 'react-native';
import {CartesianChart, Bar, Area, Line, Scatter} from 'victory-native'; // NEW: Area, Line, Scatter
import {matchFont} from 'react-native-skia';

interface ChartPoint {
  [key: string]: unknown;
  index: number;
  month: string;
  fullMonth: string;
  lossHours: number;
}

interface Bounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

// NEW
type ChartType = 'Bar' | 'Line' | 'Curved' | 'Step' | 'Area' | 'Dots';
const CHART_TYPES: ChartType[] = ['Bar', 'Line', 'Curved', 'Step', 'Area', 'Dots'];


const {width} = Dimensions.get('window');
const CHART_WIDTH = width - 60;
const CHART_HEIGHT = 230;
const COLOR = '#087DB4';
const PAD_X = 20;
const TOOLTIP_W = 110;

const font = matchFont({
  fontFamily: Platform.select({ios: 'Helvetica', default: 'sans-serif'}),
  fontSize: 11,
});

/* Inner component: always renders the same hooks in the same order */
const TrendChartBody = ({
  chartData,
  totalLossText,
}: {
  chartData: ChartPoint[];
  totalLossText: string;
}) => {
  const [bounds, setBounds] = useState<Bounds | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [chartType, setChartType] = useState<ChartType>('Bar'); // NEW

  const n = chartData.length;
  const maxLoss = Math.max(...chartData.map(i => i.lossHours), 1);
  const yMax = Math.ceil(maxLoss * 1.2);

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
  const tooltipLeft = Math.min(
    Math.max(activeX - TOOLTIP_W / 2, 0),
    CHART_WIDTH - TOOLTIP_W,
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Loss Time Trend</Text>
      <Text style={styles.subtitle}>Monthly loss time (hrs)</Text>

      {/* NEW: chart style toggle */}
      <ScrollView

        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.toggle}>
        {CHART_TYPES.map(t => (
          <TouchableOpacity
            key={t}
            onPress={() => {
              setActiveIndex(null);
              setChartType(t);
            }}
            style={[styles.chip, chartType === t && styles.chipActive]}>
            <Text
              style={[styles.chipText, chartType === t && styles.chipTextActive]}>
              {t}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.summary}>
        <Text style={styles.summaryLabel}>Total Loss</Text>
        <Text style={styles.summaryValue}>{totalLossText} hrs</Text>
      </View>

      <View style={{width: CHART_WIDTH, height: CHART_HEIGHT}}>
        <CartesianChart
          data={chartData}
          xKey="index"
          yKeys={['lossHours']}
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
            formatXLabel: (v: number) => chartData[v]?.month ?? '',
            labelColor: '#526B7A',
            lineColor: '#AABBC5',
            lineWidth: 1,
          }}
          yAxis={[
            {
              yKeys: ['lossHours'],
              font,
              tickCount: 5,
              formatYLabel: (v: number) => `${Math.round(v)}`,
              labelColor: '#526B7A',
              lineColor: '#DCE5EA',
              lineWidth: 1,
            },
          ]}>
          {({points, chartBounds}) => {
            // NEW: pick the style
            switch (chartType) {

              case 'Line':
                return (
                  <Line
                    points={points.lossHours}
                    color={COLOR}
                    strokeWidth={3}
                    curveType="linear"
                  />
                );
              case 'Curved':
                return (
                  <Line
                    points={points.lossHours}
                    color={COLOR}
                    strokeWidth={3}
                    curveType="natural"
                  />
                );
              case 'Step':
                return (
                  <Line
                    points={points.lossHours}
                    color={COLOR}
                    strokeWidth={3}
                    curveType="step"
                  />
                );
              case 'Area':
                return (
                  <>
                    <Area
                      points={points.lossHours}

                      y0={chartBounds.bottom}
                      color={COLOR}
                      opacity={0.3}
                      curveType="natural"
                    />
                    <Line
                      points={points.lossHours}
                      color={COLOR}
                      strokeWidth={3}
                      curveType="natural"
                    />
                  </>
                );
              case 'Dots':
                return (
                  <>
                    <Line
                      points={points.lossHours}
                      color={COLOR}
                      strokeWidth={1.5}
                      curveType="linear"
                    />
                    <Scatter
                      points={points.lossHours}
                      radius={5}
                      style="fill"
                      color={COLOR}
                    />
                  </>
                );
              default:
                return (

                  <Bar
                    points={points.lossHours}
                    chartBounds={chartBounds}
                    color={COLOR}
                    innerPadding={0.4}
                    roundedCorners={{topLeft: 4, topRight: 4}}
                  />
                );
            }
          }}
        </CartesianChart>

        {active && bounds && (
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <View
              style={[
                styles.marker,
                {
                  left: activeX,
                  top: bounds.top,
                  height: bounds.bottom - bounds.top,
                },
              ]}
            />
            <View style={[styles.tooltip, {left: tooltipLeft}]}>
              <Text style={styles.tooltipMonth}>{active.fullMonth}</Text>
              <Text style={styles.tooltipValue}>
                {active.lossHours.toFixed(2)} hrs
              </Text>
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
      </View>
    </View>
  );
};

/* Outer component: NO hooks, so the early return is always safe */
const LossTrendChart = ({data}: {data: any}) => {
  if (!data?.monthlyTrend || data.monthlyTrend.length === 0) {
    return null;
  }

  const chartData: ChartPoint[] = data.monthlyTrend.map(
    (item: any, index: number) => ({
      index,
      month: item.monthLabel ? item.monthLabel.substring(0, 3) : '',
      fullMonth: item.monthLabel ?? '',
      lossHours: Number(item.lossHours) || 0,
    }),
  );

  return (
    <TrendChartBody
      chartData={chartData}
      totalLossText={String(data.totalLossText ?? '')}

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
  subtitle: {marginTop: 3, color: '#46718E', fontSize: 12},
  summary: {
    marginTop: 12,
    marginBottom: 5,
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryLabel: {fontSize: 12, color: '#526B7A'},
  summaryValue: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '700',
    color: COLOR,
  },
  marker: {
    position: 'absolute',
    width: 1,

    backgroundColor: '#087DB4',
    opacity: 0.6,
  },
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
  tooltipMonth: {fontSize: 11, color: '#526B7A'},
  tooltipValue: {fontSize: 14, fontWeight: '700', color: '#003B69'},
  // NEW: toggle styles
  toggle: {marginTop: 12, flexGrow: 0},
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
});

export default LossTrendChart;