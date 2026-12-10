import React, {useMemo, useState} from 'react';
import {View, StyleSheet, LayoutChangeEvent, Platform} from 'react-native';
import {CartesianChart, Line, Area} from 'victory-native';
import {matchFont} from 'react-native-skia';

// Keys come from params at runtime, so TypeScript cannot check them here
const Chart = CartesianChart as any;

export interface LineSeries {
  key: string; // field name in each data item
  color: string;
  area?: boolean; // fill under this line
}

export interface LineChartMeasurements {
  height: number;
  padX: number;
  padTop: number;
  tooltipWidth: number;
  fontSize: number;
  strokeWidth: number;
  axisLineWidth: number;
  tickCount: number;
  yMaxFactor: number; // e.g. 1.15 leaves 15% headroom
  tooltipPaddingV: number;
  tooltipPaddingH: number;
  tooltipRadius: number;
  tooltipBorderWidth: number;
  tooltipElevation: number;
}

export interface LineChartDesign {
  axisLabelColor: string;
  xAxisLineColor: string;
  yAxisLineColor: string;
  highlightColor: string;
  tooltipBackground: string;
  tooltipBorderColor: string;
  areaOpacity: number;
  curveType: 'linear' | 'monotoneX' | 'natural' | 'bumpX';
}

export interface LineChartParams {
  data: Record<string, any>[];
  xLabelKey: string;
  series: LineSeries[];
  measurements: LineChartMeasurements;
  design: LineChartDesign;
  formatAxis: (v: number) => string;
  renderTooltip: (active: Record<string, any>) => React.ReactNode;
}

interface Bounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

type ChartRow = {[key: string]: any; index: number};

export const LineChart = ({params}: {params?: LineChartParams | null}) => {
  const [chartWidth, setChartWidth] = useState(0);
  const [bounds, setBounds] = useState<Bounds | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const fontSize = params?.measurements.fontSize ?? 10;

  const font = useMemo(
    () =>
      matchFont({
        fontFamily: Platform.select({ios: 'Helvetica', default: 'sans-serif'}),
        fontSize,
      }),
    [fontSize],
  );

  if (!params || !params.data?.length) {
    return null;
  }

  const {data, series, xLabelKey, measurements: m, design: d} = params;
  const {formatAxis, renderTooltip} = params;

  const chartData: ChartRow[] = data.map((item, index) => ({...item, index}));
  const n = chartData.length;
  const keys = series.map(s => s.key);
  const maxVal = Math.max(
    ...chartData.flatMap(row => keys.map(k => Number(row[k]) || 0)),
    1,
  );
  const yMax = maxVal * m.yMaxFactor;

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = Math.floor(e.nativeEvent.layout.width);
    if (w > 0) {
      setChartWidth(prev => (prev === w ? prev : w));
    }
  };

  const xForIndex = (i: number) => {
    if (!bounds) {
      return 0;
    }
    const inner = bounds.right - bounds.left - m.padX * 2;
    return n === 1
      ? bounds.left + m.padX + inner / 2
      : bounds.left + m.padX + (inner * i) / (n - 1);
  };

  const handleTouch = (touchX: number) => {
    if (!bounds) {
      return;
    }
    let nearest = 0;
    let best = Infinity;
    for (let i = 0; i < n; i++) {
      const dist = Math.abs(xForIndex(i) - touchX);
      if (dist < best) {
        best = dist;
        nearest = i;
      }
    }
    setActiveIndex(nearest);
  };

  const active = activeIndex !== null ? chartData[activeIndex] : null;
  const activeX = active && bounds ? xForIndex(active.index) : 0;
  const slotW = bounds ? (bounds.right - bounds.left) / n : 0;
  const tooltipLeft = Math.min(
    Math.max(activeX - m.tooltipWidth / 2, 0),
    Math.max(chartWidth - m.tooltipWidth, 0),
  );

  return (
    <View
      style={[styles.chartContainer, {height: m.height}]}
      onLayout={handleLayout}>
      {chartWidth > 0 && (
        <View style={{width: chartWidth, height: m.height}}>
          <Chart
            data={chartData}
            xKey="index"
            yKeys={keys}
            domain={{y: [0, yMax]}}
            domainPadding={{left: m.padX, right: m.padX, top: m.padTop}}
            onChartBoundsChange={(b: Bounds) =>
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
              tickValues: chartData.map(row => row.index),
              formatXLabel: (v: number) =>
                String(chartData[v]?.[xLabelKey] ?? ''),
              labelColor: d.axisLabelColor,
              lineColor: d.xAxisLineColor,
              lineWidth: m.axisLineWidth,
            }}
            yAxis={[
              {
                yKeys: keys,
                font,
                tickCount: m.tickCount,
                formatYLabel: (v: number) => formatAxis(Math.round(v)),
                labelColor: d.axisLabelColor,
                lineColor: d.yAxisLineColor,
                lineWidth: m.axisLineWidth,
              },
            ]}>
            {({points, chartBounds}: any) => (
              <>
                {series
                  .filter(s => s.area)
                  .map(s => (
                    <Area
                      key={`area-${s.key}`}
                      points={points[s.key]}
                      y0={chartBounds.bottom}
                      curveType={d.curveType}
                      color={s.color}
                      opacity={d.areaOpacity}
                    />
                  ))}
                {series.map(s => (
                  <Line
                    key={`line-${s.key}`}
                    points={points[s.key]}
                    curveType={d.curveType}
                    color={s.color}
                    strokeWidth={m.strokeWidth}
                  />
                ))}
              </>
            )}
          </Chart>

          {active && bounds && (
            <View pointerEvents="none" style={styles.overlay}>
              <View
                style={{
                  position: 'absolute',
                  backgroundColor: d.highlightColor,
                  left: activeX - slotW / 2,
                  width: slotW,
                  top: bounds.top,
                  height: bounds.bottom - bounds.top,
                }}
              />
              <View
                style={{
                  position: 'absolute',
                  top: 0,
                  left: tooltipLeft,
                  width: m.tooltipWidth,
                  paddingVertical: m.tooltipPaddingV,
                  paddingHorizontal: m.tooltipPaddingH,
                  backgroundColor: d.tooltipBackground,
                  borderRadius: m.tooltipRadius,
                  borderWidth: m.tooltipBorderWidth,
                  borderColor: d.tooltipBorderColor,
                  elevation: m.tooltipElevation,
                }}>
                {renderTooltip(active)}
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
  );
};

const styles = StyleSheet.create({
  chartContainer: {width: '100%', overflow: 'hidden'},
  overlay: {position: 'absolute', top: 0, left: 0, right: 0, bottom: 0},
});