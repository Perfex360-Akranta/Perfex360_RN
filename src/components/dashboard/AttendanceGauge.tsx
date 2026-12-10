import React, {useState, useEffect} from 'react';
import {View, Text, StyleSheet, LayoutChangeEvent} from 'react-native';
import {PolarChart, Pie} from 'victory-native';
import {Canvas, Circle} from 'react-native-skia';
import MultiStyleChart from './MultiStyleChart';

interface AttendanceGaugeData {
  flid: string;
  fromDate: string;
  toDate: string;
  employeeCount: number;
  meetingCount: number;
  presentCount: number;
  onDutyCount: number;
  attendancePercentage: number;
}

interface Props {
  data: AttendanceGaugeData | null;
}

interface Slice {
  [key: string]: unknown;
  label: string;
  value: number;
  color: string;
}

// Zone boundaries in percent: below 60 red, 60-90 amber, 90+ green
const AVERAGE_AT = 60;
const GOOD_AT = 90;

const GOOD = '#4CAF50';
const AVERAGE = '#F4B942';
const LOW = '#E57373';
const MARKER = '#123B5D';

const GAUGE_HEIGHT = 210;

const ZONES = [
  {label: 'Low', from: 0, to: AVERAGE_AT, color: LOW},
  {label: 'Average', from: AVERAGE_AT, to: GOOD_AT, color: AVERAGE},
  {label: 'Good', from: GOOD_AT, to: 100, color: GOOD},
];

const GaugeBody = ({data}: {data: AttendanceGaugeData}) => {
  const [chartWidth, setChartWidth] = useState(230);
  const [activeZone, setActiveZone] = useState<number | null>(null);

  const percentage = Math.min(
    Math.max(Number(data.attendancePercentage) || 0, 0),
    100,
  );
  const ringColor =
    percentage >= GOOD_AT ? GOOD : percentage >= AVERAGE_AT ? AVERAGE : LOW;

  const dataKey = `${data.flid}-${data.fromDate}-${data.toDate}-${data.employeeCount}-${data.presentCount}-${data.onDutyCount}-${percentage}`;

  useEffect(() => {
    setActiveZone(null);
  }, [dataKey]);

  const slices: Slice[] = [
    {label: 'Low', value: AVERAGE_AT, color: LOW},
    {label: 'Average', value: GOOD_AT - AVERAGE_AT, color: AVERAGE},
    {label: 'Good', value: 100 - GOOD_AT, color: GOOD},
  ];

  // Marker position: starts at 12 o'clock and runs clockwise
  const cx = chartWidth / 2;
  const cy = GAUGE_HEIGHT / 2;

  const markerRadius = (GAUGE_HEIGHT / 2) * 0.91;
  const markerRad = ((3.6 * percentage - 90) * Math.PI) / 180;
  const markerX = cx + markerRadius * Math.cos(markerRad);
  const markerY = cy + markerRadius * Math.sin(markerRad);

  const employees = Number(data.employeeCount) || 0;
  const present = Number(data.presentCount) || 0;
  const presentRatio =
    employees > 0 ? Math.min(Math.max(present / employees, 0), 1) : 0;

  const handleLayout = (event: LayoutChangeEvent) => {
    const w = Math.floor(event.nativeEvent.layout.width);
    if (w > 0) {
      setChartWidth(previous => (previous === w ? previous : w));
    }
  };

  // Convert a touch point into the zone under it.
  // The ring starts at 12 o'clock and runs clockwise.
  const handleTouch = (x: number, y: number) => {
    const dx = x - cx;
    const dy = y - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const outerR = GAUGE_HEIGHT / 2;

    // Ignore touches outside the ring or inside the empty center
    if (dist > outerR || dist < outerR * 0.7) {
      setActiveZone(null);
      return;
    }

    let angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;

    if (angle < 0) angle += 360;
    const pct = angle / 3.6;

    const index = pct < AVERAGE_AT ? 0 : pct < GOOD_AT ? 1 : 2;
    setActiveZone(index);
  };

  const zone = activeZone !== null ? ZONES[activeZone] : null;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Attendance</Text>
      <Text style={styles.subtitle}>Attendance performance</Text>

      <View style={styles.gaugeContainer} onLayout={handleLayout}>
        <View style={{width: chartWidth, height: GAUGE_HEIGHT}}>
          <PolarChart
            key={`${chartWidth}-${dataKey}`}
            data={slices}
            labelKey="label"
            valueKey="value"
            colorKey="color"
            canvasStyle={{width: chartWidth, height: GAUGE_HEIGHT}}>
            <Pie.Chart innerRadius="82%" startAngle={-90}>
              {() => <Pie.Slice />}
            </Pie.Chart>
          </PolarChart>

          <Canvas
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: chartWidth,
              height: GAUGE_HEIGHT,
            }}>
            <Circle cx={markerX} cy={markerY} r={9} color={MARKER} />
            <Circle cx={markerX} cy={markerY} r={5} color="#FFFFFF" />
          </Canvas>

          {/* Touch layer */}
          <View
            style={styles.touchLayer}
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

        <View pointerEvents="none" style={styles.centerText}>
          {zone ? (
            <>
              <Text style={[styles.zoneName, {color: zone.color}]}>
                {zone.label}
              </Text>
              <Text style={styles.zoneRange}>
                {zone.from}% - {zone.to}%
              </Text>
              <Text style={styles.zoneCurrent}>
                Current: {percentage.toFixed(2)}%
              </Text>
            </>
          ) : (
            <>
              <Text style={[styles.percentage, {color: ringColor}]}>
                {percentage.toFixed(2)}%
              </Text>
              <Text style={styles.attendanceText}>Attendance</Text>
              <Text style={styles.hint}>Tap a zone</Text>
            </>
          )}
        </View>
      </View>

      <View style={styles.presentBlock}>
        <View style={styles.presentHeader}>
          <Text style={styles.presentLabel}>Present</Text>
          <Text style={styles.presentValue}>
            {present} of {employees}
          </Text>
        </View>
        <View style={styles.barTrack}>
          <View
            style={[
              styles.barFill,
              {width: `${presentRatio * 100}%`, backgroundColor: ringColor},
            ]}
          />
        </View>
      </View>

      <View style={styles.stats}>
        <View style={[styles.statCard, {borderTopColor: '#087DB4'}]}>
          <Text style={styles.statValue}>{data.employeeCount}</Text>
          <Text style={styles.statLabel}>Employees</Text>
        </View>

        <View style={[styles.statCard, {borderTopColor: '#B78AF5'}]}>
          <Text style={styles.statValue}>{data.meetingCount}</Text>
          <Text style={styles.statLabel}>Meetings</Text>
        </View>

        <View style={[styles.statCard, {borderTopColor: GOOD}]}>
          <Text style={styles.statValue}>{data.presentCount}</Text>
          <Text style={styles.statLabel}>Present</Text>
        </View>

        <View style={[styles.statCard, {borderTopColor: AVERAGE}]}>
          <Text style={styles.statValue}>{data.onDutyCount}</Text>
          <Text style={styles.statLabel}>On Duty</Text>
        </View>
      </View>
    </View>
  );
};

/* Outer component: no hooks, so the early return is safe */
const AttendanceGauge = ({data}: Props) => {
  if (!data) {
    return null;
  }

  const employees = Number(data.employeeCount) || 0;
  const present = Number(data.presentCount) || 0;
  const onDuty = Number(data.onDutyCount) || 0;
  const absent = Math.max(employees - present - onDuty, 0);
  const percentage = Math.min(
    Math.max(Number(data.attendancePercentage) || 0, 0),
    100,
  );
  const ringColor =
    percentage >= GOOD_AT ? GOOD : percentage >= AVERAGE_AT ? AVERAGE : LOW;
  const presentRatio =
    employees > 0 ? Math.min(Math.max(present / employees, 0), 1) : 0;

  return (
    <MultiStyleChart
      title="Attendance"
      subtitle="Attendance performance"
      kind="share"
      rows={[
        {label: 'Present', values: [present], color: GOOD},
        {label: 'On Duty', values: [onDuty], color: AVERAGE},
        {label: 'Absent', values: [absent], color: LOW},
      ]}
      series={[{name: 'Employees', color: GOOD}]}
      formatValue={v => `${Math.round(v)}`}
      formatTooltipValue={v => `${Math.round(v)}`}
      extraLine={r =>
        employees > 0
          ? `Share: ${Math.round(((r.values[0] ?? 0) / employees) * 100)}%`
          : 'Share: -'
      }
      donutCenter={{
        value: `${percentage.toFixed(1)}%`,
        label: 'Attendance',
      }}
      footer={
        <>
          <View style={styles.presentBlock}>
            <View style={styles.presentHeader}>
              <Text style={styles.presentLabel}>Present</Text>
              <Text style={styles.presentValue}>
                {present} of {employees}
              </Text>
            </View>
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  {width: `${presentRatio * 100}%`, backgroundColor: ringColor},
                ]}
              />
            </View>
          </View>

          <View style={styles.stats}>
            <View style={[styles.statCard, {borderTopColor: '#087DB4'}]}>
              <Text style={styles.statValue}>{data.employeeCount}</Text>
              <Text style={styles.statLabel}>Employees</Text>
            </View>

            <View style={[styles.statCard, {borderTopColor: '#B78AF5'}]}>
              <Text style={styles.statValue}>{data.meetingCount}</Text>
              <Text style={styles.statLabel}>Meetings</Text>
            </View>

            <View style={[styles.statCard, {borderTopColor: GOOD}]}>
              <Text style={styles.statValue}>{data.presentCount}</Text>
              <Text style={styles.statLabel}>Present</Text>
            </View>

            <View style={[styles.statCard, {borderTopColor: AVERAGE}]}>
              <Text style={styles.statValue}>{data.onDutyCount}</Text>
              <Text style={styles.statLabel}>On Duty</Text>
            </View>
          </View>
        </>
      }
      original={<GaugeBody data={data} />}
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
  gaugeContainer: {
    height: 230,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 5,
  },
  touchLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  centerText: {
    position: 'absolute',
    top: 0,
    bottom: 20,
    left: 0,
    right: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  percentage: {fontSize: 28, fontWeight: '800'},
  attendanceText: {marginTop: 3, fontSize: 11, color: '#607D8B'},
  hint: {marginTop: 4, fontSize: 10, color: '#90A4AE'},
  zoneName: {fontSize: 22, fontWeight: '800'},
  zoneRange: {marginTop: 2, fontSize: 13, fontWeight: '600', color: '#263B4A'},
  zoneCurrent: {marginTop: 4, fontSize: 11, color: '#607D8B'},
  presentBlock: {marginTop: 6},
  presentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  presentLabel: {fontSize: 12, color: '#607D8B'},
  presentValue: {fontSize: 12, fontWeight: '700', color: '#003B69'},
  barTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E8EEF2',
    overflow: 'hidden',
  },
  barFill: {height: 8, borderRadius: 4},
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  statCard: {
    width: '48%',
    marginBottom: 8,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#F7FBFD',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E1EDF3',
    borderTopWidth: 3,
  },
  statValue: {fontSize: 19, fontWeight: '700', color: '#003B69'},
  statLabel: {marginTop: 3, fontSize: 11, color: '#607D8B'},
});

export default AttendanceGauge;