import React, {useState} from 'react';
import {View, Text, StyleSheet, Dimensions, Platform} from 'react-native';
import {CartesianChart, StackedBar} from 'victory-native'; // CHANGED: BarGroup -> StackedBar
import {matchFont} from 'react-native-skia';
import MultiStyleChart from './MultiStyleChart'; // NEW

interface ChartPoint {
  [key: string]: unknown;
  index: number;
  label: string;
  identified: number;
  closed: number;
  open: number; // CHANGED: new field (identified - closed)
}

interface Bounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const {width} = Dimensions.get('window');
const CHART_WIDTH = width - 60;
const CHART_HEIGHT = 240;
const IDENTIFIED = '#506FD8';
const CLOSED = '#ACD52A';
const PAD_X = 30; // must match domainPadding left/right below
const TOOLTIP_W = 120;

const font = matchFont({
  fontFamily: Platform.select({ios: 'Helvetica', default: 'sans-serif'}),
  fontSize: 10,

});


const ClosureBody = ({chartData}: {chartData: ChartPoint[]}) => {
  const [bounds, setBounds] = useState<Bounds | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const n = chartData.length;
  const maxVal = Math.max(
    ...chartData.map(d => Math.max(d.identified, d.closed)),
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
  const closure =
    active && active.identified > 0
      ? `${Math.round((active.closed / active.identified) * 100)}%`
      : '-';

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Abnormality Closure</Text>
      <Text style={styles.subtitle}>Closed vs identified abnormalities</Text>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendBox, {backgroundColor: IDENTIFIED}]} />
          <Text style={styles.legendText}>Open</Text>{/* CHANGED (legend): was "Identified" */}
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendBox, {backgroundColor: CLOSED}]} />
          <Text style={styles.legendText}>Closed</Text>
        </View>
      </View>


      <View style={{width: CHART_WIDTH, height: CHART_HEIGHT}}>
        <CartesianChart

          data={chartData}
          xKey="index"
          yKeys={['closed', 'open']} // CHANGED: was ['identified', 'closed']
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
              yKeys: ['closed', 'open'], // CHANGED: was ['identified', 'closed']
              font,

              tickCount: 5,
              formatYLabel: (v: number) => `${Math.round(v)}`,
              labelColor: '#4D5B66',
              lineColor: '#E8EEF3',

              lineWidth: 1,
            },
          ]}>
          {({points, chartBounds}) => (
            // CHANGED: BarGroup block replaced with StackedBar
            <StackedBar
              chartBounds={chartBounds}
              points={[points.closed, points.open]}
              colors={[CLOSED, IDENTIFIED]}
              barOptions={({isTop}) => ({
                roundedCorners: isTop ? {topLeft: 4, topRight: 4} : undefined,
              })}
            />
          )}
        </CartesianChart>

        {active && bounds && (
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
              <Text style={styles.tooltipTitle}>{active.label}</Text>
              <Text style={styles.tooltipLine}>
                Identified: {active.identified}

              </Text>
              <Text style={styles.tooltipLine}>Closed: {active.closed}</Text>
              <Text style={styles.tooltipLine}>Closure: {closure}</Text>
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

/* Outer component: no hooks, so the early return is safe */
const AbnormalityClosureChart = ({data}: {data: any}) => {
  const rows = data?.rows;
  if (!rows?.length) {
    return null;
  }


  const chartData: ChartPoint[] = rows.map((item: any, index: number) => ({
    index,
    label: String(item.groupLabel ?? ''),
    identified: Number(item.identifiedCount) || 0,
    closed: Number(item.closedCount) || 0,
    // CHANGED: new line, the part of identified that is still open
    open: Math.max(
      (Number(item.identifiedCount) || 0) - (Number(item.closedCount) || 0),
      0,
    ),
  }));

  // NEW: totals for the donut style
  const totalClosed = chartData.reduce((s, d) => s + d.closed, 0);
  const totalOpen = chartData.reduce((s, d) => s + d.open, 0);
  const totalIdentified = totalClosed + totalOpen;

  // NEW: was `return <ClosureBody chartData={chartData} />;`
  return (
    <MultiStyleChart
      title="Abnormality Closure"
      subtitle="Closed vs identified abnormalities"
      kind="compare"
      stackable={false} // your Default chart is already the stacked view
      rows={chartData.map(d => ({
        label: d.label,
        values: [d.identified, d.closed],
      }))}
      series={[
        {name: 'Identified', color: IDENTIFIED},
        {name: 'Closed', color: CLOSED},
      ]}
      extraLine={r =>
        r.values[0] > 0
          ? `Closure: ${Math.round((r.values[1] / r.values[0]) * 100)}%`
          : 'Closure: -'
      }
      donutSlices={[
        {label: 'Closed', value: totalClosed, color: CLOSED},
        {label: 'Open', value: totalOpen, color: IDENTIFIED},
      ]}
      donutCenter={{
        value: `${
          totalIdentified > 0
            ? Math.round((totalClosed / totalIdentified) * 100)
            : 0
        }%`,
        label: 'Closed',
      }}
      original={<ClosureBody chartData={chartData} />}
    />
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
});

export default AbnormalityClosureChart;