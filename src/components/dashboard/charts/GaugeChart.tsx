import React, {useState} from 'react';
import {View, StyleSheet, LayoutChangeEvent} from 'react-native';
import {PolarChart, Pie} from 'victory-native';
import {Canvas, Circle} from 'react-native-skia';

// Keys come from params at runtime, so TypeScript cannot check them here
const Polar = PolarChart as any;

export interface GaugeZone {
  label: string;
  from: number; // start of the zone, in the same units as value
  to: number; // end of the zone
  color: string;
}

export interface GaugeMeasurements {
  containerHeight: number; // area that holds the ring and center text
  gaugeHeight: number; // ring height (ring is a circle of this size)
  initialWidth: number; // width used until the real width is measured
  innerRadius: string; // e.g. '82%'
  startAngle: number; // degrees, -90 = 12 o'clock
  markerRadiusFactor: number; // marker distance from center, as share of the outer radius
  markerOuterRadius: number;
  markerInnerRadius: number;
  touchInnerFactor: number; // touches inside this share of the radius are ignored
  centerBottom: number; // shifts the center text up
}

export interface GaugeDesign {
  markerColor: string;
  markerInnerColor: string;
}

export interface GaugeChartParams {
  value: number; // current value, drives the marker
  zones: GaugeZone[]; // ordered, from lowest to highest
  measurements: GaugeMeasurements;
  design: GaugeDesign;
  // content in the middle; receives the touched zone or null
  renderCenter: (zone: GaugeZone | null) => React.ReactNode;
}

export const GaugeChart = ({params}: {params?: GaugeChartParams | null}) => {
  const [chartWidth, setChartWidth] = useState(
    params?.measurements.initialWidth ?? 230,
  );
  const [activeZone, setActiveZone] = useState<number | null>(null);

  if (!params || !params.zones?.length) {
    return null;
  }

  const {zones, measurements: m, design: d, renderCenter} = params;

  const total = zones[zones.length - 1].to;
  const value = Math.min(Math.max(Number(params.value) || 0, 0), total);

  const slices = zones.map(z => ({
    label: z.label,
    value: z.to - z.from,
    color: z.color,
  }));

  const cx = chartWidth / 2;
  const cy = m.gaugeHeight / 2;

  const markerRadius = (m.gaugeHeight / 2) * m.markerRadiusFactor;
  const markerRad = (((360 * value) / total + m.startAngle) * Math.PI) / 180;
  const markerX = cx + markerRadius * Math.cos(markerRad);
  const markerY = cy + markerRadius * Math.sin(markerRad);

  const handleLayout = (event: LayoutChangeEvent) => {
    const w = Math.floor(event.nativeEvent.layout.width);
    if (w > 0) {
      setChartWidth(prev => (prev === w ? prev : w));
    }
  };

  // Convert a touch point into the zone under it
  const handleTouch = (x: number, y: number) => {
    const dx = x - cx;
    const dy = y - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const outerR = m.gaugeHeight / 2;

    // Ignore touches outside the ring or inside the empty center
    if (dist > outerR || dist < outerR * m.touchInnerFactor) {
      setActiveZone(null);
      return;
    }

    let angle = (Math.atan2(dy, dx) * 180) / Math.PI - m.startAngle;
    angle = ((angle % 360) + 360) % 360;
    const pos = (angle / 360) * total;

    const index = zones.findIndex(z => pos < z.to);
    setActiveZone(index === -1 ? zones.length - 1 : index);
  };

  const zone = activeZone !== null ? zones[activeZone] : null;

  return (
    <View
      style={[styles.container, {height: m.containerHeight}]}
      onLayout={handleLayout}>
      <View style={{width: chartWidth, height: m.gaugeHeight}}>
        <Polar
          data={slices}
          labelKey="label"
          valueKey="value"
          colorKey="color"
          canvasStyle={{width: chartWidth, height: m.gaugeHeight}}>
          <Pie.Chart innerRadius={m.innerRadius} startAngle={m.startAngle}>
            {() => <Pie.Slice />}
          </Pie.Chart>
        </Polar>

        <Canvas
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: chartWidth,
            height: m.gaugeHeight,
          }}>
          <Circle
            cx={markerX}
            cy={markerY}
            r={m.markerOuterRadius}
            color={d.markerColor}
          />
          <Circle
            cx={markerX}
            cy={markerY}
            r={m.markerInnerRadius}
            color={d.markerInnerColor}
          />
        </Canvas>

        {/* Touch layer */}
        <View
          style={styles.fill}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderGrant={e =>
            handleTouch(e.nativeEvent.locationX, e.nativeEvent.locationY)
          }
          onResponderMove={e =>
            handleTouch(e.nativeEvent.locationX, e.nativeEvent.locationY)
          }
        />
      </View>

      {/* Center content, decided by the screen */}
      <View
        pointerEvents="none"
        style={[styles.center, {bottom: m.centerBottom}]}>
        {renderCenter(zone)}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {justifyContent: 'center', alignItems: 'center'},
  fill: {position: 'absolute', top: 0, left: 0, right: 0, bottom: 0},
  center: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
});