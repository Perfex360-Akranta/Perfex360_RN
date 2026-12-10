import React, {useState, useEffect} from 'react';
import {View, Text, StyleSheet, Dimensions, Platform} from 'react-native';
import {CartesianChart, StackedBar} from 'victory-native';
import {matchFont} from 'react-native-skia';
import MultiStyleChart from './MultiStyleChart';

interface ChartPoint {
  [key: string]: unknown;
  index: number;
  label: string;
  completed: number;
  pending: number;
  percentage: string;
}

interface Bounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const {width} = Dimensions.get('window');
const CHART_WIDTH = width - 60;
const CHART_HEIGHT = 250;
const COMPLETED = '#5BCB88';
const PENDING = '#F4B942';
const PAD_X = 30; // must match domainPadding left/right below
const TOOLTIP_W = 130;
const MAX_LABEL = 9; // longer axis labels are shortened

const font = matchFont({
  fontFamily: Platform.select({ios: 'Helvetica', default: 'sans-serif'}),
  fontSize: 10,
});

const shorten = (s: string) =>
  s.length > MAX_LABEL ? `${s.slice(0, MAX_LABEL - 1)}…` : s;

const PlanBody = ({
  chartData,
  rows,
}: {
  chartData: ChartPoint[];
  rows: any[];
}) => {
  const [bounds, setBounds] = useState<Bounds | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const chartKey = chartData
    .map(d => `${d.label}:${d.completed}:${d.pending}`)
    .join('|');

  useEffect(() => {
    setActiveIndex(null);
  }, [chartKey]);

  const n = chartData.length;
  const maxVal = Math.max(
    ...chartData.map(d => d.completed + d.pending),
    1,
  );
  const yMax = Math.ceil(maxVal * 1.15);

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
    CHART_WIDTH - TOOLTIP_W,
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Action Plan Closure</Text>
      <Text style={styles.subtitle}>Completed vs pending action plans</Text>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendColor, {backgroundColor: COMPLETED}]} />
          <Text style={styles.legendText}>Completed</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendColor, {backgroundColor: PENDING}]} />
          <Text style={styles.legendText}>Pending</Text>
        </View>
      </View>

      <View style={{width: CHART_WIDTH, height: CHART_HEIGHT}}>
        <CartesianChart
          key={chartKey}
          data={chartData}
          xKey="index"
          yKeys={['completed', 'pending']}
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
            formatXLabel: (v: number) => shorten(chartData[v]?.label ?? ''),
            labelColor: '#526B7A',
            lineColor: '#AABBC5',
            lineWidth: 1,
          }}
          yAxis={[
            {
              yKeys: ['completed', 'pending'],
              font,
              tickCount: 5,
              formatYLabel: (v: number) => `${Math.round(v)}`,
              labelColor: '#526B7A',
              lineColor: '#DCE5EA',
              lineWidth: 1,
            },
          ]}>
          {({points, chartBounds}) => (
            <StackedBar
              chartBounds={chartBounds}
              points={[points.completed, points.pending]}
              colors={[COMPLETED, PENDING]}
              barOptions={({isTop}) => ({
                roundedCorners: isTop ? {topLeft: 4, topRight: 4} : undefined,
              })}
            />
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
              <Text style={styles.tooltipTitle}>{active.label}</Text>
              <Text style={styles.tooltipLine}>
                Completed: {active.completed}
              </Text>
              <Text style={styles.tooltipLine}>Pending: {active.pending}</Text>
              <Text style={styles.tooltipLine}>
                Completion: {active.percentage}%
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

      <View style={styles.percentContainer}>
        {rows.map((item: any, index: number) => (
          <View
            key={item.groupKey ?? `${item.groupLabel}-${index}`}
            style={[
              styles.percentRow,
              activeIndex === index && styles.percentRowActive,
            ]}>
            <Text style={styles.location}>{item.groupLabel}</Text>
            <Text style={styles.percentage}>
              {item.completionPercentage}%
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
};

/* Outer component: no hooks, so the early return is safe */
const ActionPlanClosureChart = ({data}: {data: any}) => {
  if (!data?.rows || data.rows.length === 0) {
    return null;
  }

  const chartData: ChartPoint[] = data.rows.map((item: any, index: number) => ({
    index,
    label: String(item.groupLabel ?? ''),
    completed: Number(item.completedCount) || 0,
    pending: Number(item.pendingCount) || 0,
    percentage: String(item.completionPercentage ?? '0'),
  }));

  const totalCompleted = chartData.reduce((s, d) => s + d.completed, 0);
  const totalPending = chartData.reduce((s, d) => s + d.pending, 0);
  const totalPlans = totalCompleted + totalPending;

  return (
    <MultiStyleChart
      title="Action Plan Closure"
      subtitle="Completed vs pending action plans"
      kind="compare"
      rows={chartData.map(d => ({
        label: shorten(d.label),
        fullLabel: d.label,
        values: [d.completed, d.pending],
      }))}
      series={[
        {name: 'Completed', color: COMPLETED},
        {name: 'Pending', color: PENDING},
      ]}
      extraLine={(_r, i) => `Completion: ${chartData[i]?.percentage ?? '0'}%`}
      donutSlices={[
        {label: 'Completed', value: totalCompleted, color: COMPLETED},
        {label: 'Pending', value: totalPending, color: PENDING},
      ]}
      donutCenter={{
        value: `${
          totalPlans > 0 ? Math.round((totalCompleted / totalPlans) * 100) : 0
        }%`,
        label: 'Completed',
      }}
      footer={
        <View style={styles.percentContainer}>
          {data.rows.map((item: any, index: number) => (
            <View
              key={item.groupKey ?? `${item.groupLabel}-${index}`}
              style={styles.percentRow}>
              <Text style={styles.location}>{item.groupLabel}</Text>
              <Text style={styles.percentage}>
                {item.completionPercentage}%
              </Text>
            </View>
          ))}
        </View>
      }
      original={<PlanBody chartData={chartData} rows={data.rows} />}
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
  legend: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
    marginBottom: 5,
  },
  legendItem: {flexDirection: 'row', alignItems: 'center', marginLeft: 18},
  legendColor: {width: 12, height: 12, borderRadius: 2, marginRight: 5},
  legendText: {fontSize: 11, color: '#526B7A'},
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
  percentContainer: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5EEF4',
    paddingTop: 8,
  },
  percentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    paddingHorizontal: 4,
    borderRadius: 4,
  },
  percentRowActive: {backgroundColor: '#EAF4FA'},
  location: {fontSize: 12, color: '#405968'},
  percentage: {fontSize: 12, fontWeight: '700', color: '#087DB4'},
});

export default ActionPlanClosureChart;