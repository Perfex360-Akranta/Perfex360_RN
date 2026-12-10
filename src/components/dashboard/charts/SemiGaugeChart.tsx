import React from 'react';
import {View, StyleSheet} from 'react-native';
import {Canvas, Path, Skia} from 'react-native-skia';

export interface SemiGaugeMeasurements {
  width: number; // gauge width
  stroke: number; // thickness of the blocks
  pad: number; // spacing around the arc
  segments: number; // number of blocks
  gapDeg: number; // gap between blocks, in degrees
  centerOffset: number; // moves the center content up from the arc center
}

export interface SemiGaugeDesign {
  activeColor: string; // filled blocks
  trackColor: string; // empty blocks
}

export interface SemiGaugeChartParams {
  value: number; // 0 to 100
  measurements: SemiGaugeMeasurements;
  design: SemiGaugeDesign;
  renderCenter: () => React.ReactNode;
}

// Point on the arc for a sweep of `deg` degrees (0 = 9 o'clock, 180 = 3 o'clock)
const pointAt = (cx: number, cy: number, r: number, deg: number) => {
  const rad = ((180 + deg) * Math.PI) / 180;
  return {x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad)};
};

// Arc piece between two sweep angles (each 0-180), clockwise over the top

const arcSegment = (
  cx: number,
  cy: number,
  r: number,
  fromDeg: number,
  toDeg: number,
) => {
  const s = pointAt(cx, cy, r, fromDeg);
  const e = pointAt(cx, cy, r, toDeg);
  const svg = `M ${s.x.toFixed(3)} ${s.y.toFixed(3)} A ${r.toFixed(
    3,
  )} ${r.toFixed(3)} 0 0 1 ${e.x.toFixed(3)} ${e.y.toFixed(3)}`;
  return Skia.Path.MakeFromSVGString(svg);
};

export const SemiGaugeChart = ({
  params,
}: {
  params?: SemiGaugeChartParams | null;
}) => {
  if (!params) {
    return null;
  }

  const {measurements: m, design: d, renderCenter} = params;
  const value = Math.min(Math.max(Number(params.value) || 0, 0), 100);

  const radius = (m.width - m.stroke) / 2 - m.pad;
  const cx = m.width / 2;
  const cy = radius + m.stroke / 2 + m.pad;
  const canvasHeight = cy + m.stroke / 2 + m.pad;


  const segmentDeg = 180 / m.segments;
  const blocks = Array.from({length: m.segments}, (_, i) => {
    const from = i * segmentDeg + m.gapDeg / 2;
    const to = (i + 1) * segmentDeg - m.gapDeg / 2;
    const midPercent = ((i + 0.5) / m.segments) * 100;
    return {
      key: i,
      path: arcSegment(cx, cy, radius, from, to),
      color: midPercent <= value ? d.activeColor : d.trackColor,
    };
  });

  return (
    <View style={[styles.container, {height: canvasHeight}]}>
      <Canvas style={{width: m.width, height: canvasHeight}}>
        {blocks.map(
          block =>
            block.path && (
              <Path
                key={block.key}
                path={block.path}
                style="stroke"
                strokeWidth={m.stroke}
                color={block.color}
              />
            ),
        )}
      </Canvas>

      <View
        pointerEvents="none"
        style={[styles.center, {top: cy - m.centerOffset}]}>

        {renderCenter()}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {alignItems: 'center'},
  center: {position: 'absolute', left: 0, right: 0, alignItems: 'center'},
});