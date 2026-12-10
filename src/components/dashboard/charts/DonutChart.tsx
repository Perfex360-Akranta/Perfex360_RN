import React, {useState} from 'react';
import {View, StyleSheet} from 'react-native';
import {PolarChart, Pie} from 'victory-native';

// Keys come from params at runtime, so TypeScript cannot check them here
const Polar = PolarChart as any;

export interface DonutMeasurements {
  width: number;
  height: number;
  innerRadius: string; // e.g. '72%'
  startAngle: number; // degrees, 0 = 3 o'clock, -90 = 12 o'clock
  centerPaddingH: number; // keeps center text inside the hole
}

export interface DonutChartParams {
  data: Record<string, any>[]; // one item per slice
  labelKey: string;
  valueKey: string;
  colorKey: string;
  measurements: DonutMeasurements;
  // what shows inside the hole; receives the touched slice or null
  renderCenter: (active: Record<string, any> | null) => React.ReactNode;
  // optional: control the active slice from outside (e.g. a legend)
  activeIndex?: number | null;
  onActiveChange?: (index: number | null) => void;
}

export const DonutChart = ({params}: {params?: DonutChartParams | null}) => {
  const [innerActive, setInnerActive] = useState<number | null>(null);

  if (!params || !params.data?.length) {

    return null;
  }

  const {
    data,
    labelKey,
    valueKey,
    colorKey,
    measurements: m,
    renderCenter,
    onActiveChange,
  } = params;

  const activeIndex =
    params.activeIndex !== undefined ? params.activeIndex : innerActive;

  const setActive = (i: number | null) => {
    setInnerActive(i);
    onActiveChange?.(i);
  };

  const total = data.reduce((sum, s) => sum + (Number(s[valueKey]) || 0), 0);

  // Convert a touch point into the slice under it
  const handleTouch = (x: number, y: number) => {
    if (total <= 0) {
      return;
    }
    const cx = m.width / 2;
    const cy = m.height / 2;
    const dx = x - cx;
    const dy = y - cy;

    const dist = Math.sqrt(dx * dx + dy * dy);
    const outerR = Math.min(m.width, m.height) / 2;

    if (dist > outerR) {
      setActive(null);
      return;
    }

    let angle = (Math.atan2(dy, dx) * 180) / Math.PI - m.startAngle;
    angle = ((angle % 360) + 360) % 360;

    let acc = 0;
    for (let i = 0; i < data.length; i++) {
      acc += ((Number(data[i][valueKey]) || 0) / total) * 360;
      if (angle <= acc) {
        setActive(i);
        return;
      }
    }
    setActive(data.length - 1);
  };

  const active = activeIndex !== null ? data[activeIndex] ?? null : null;

  return (
    <View style={{width: m.width, height: m.height}}>
      <Polar
        data={data}
        labelKey={labelKey}
        valueKey={valueKey}
        colorKey={colorKey}
        canvasStyle={{width: m.width, height: m.height}}>

        <Pie.Chart innerRadius={m.innerRadius} startAngle={m.startAngle}>
          {() => <Pie.Slice />}
        </Pie.Chart>
      </Polar>

      {/* Content in the donut hole, decided by the screen */}
      <View
        pointerEvents="none"
        style={[styles.center, {paddingHorizontal: m.centerPaddingH}]}>
        {renderCenter(active)}
      </View>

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
  );
};

const styles = StyleSheet.create({
  fill: {position: 'absolute', top: 0, left: 0, right: 0, bottom: 0},
  center: {
    position: 'absolute',

    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});