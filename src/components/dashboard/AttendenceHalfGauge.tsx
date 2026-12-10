import React from 'react';
import {View, Text, StyleSheet, useWindowDimensions} from 'react-native';
import {Canvas, Path, Skia} from 'react-native-skia';
import MultiStyleChart from './MultiStyleChart';

interface AttendanceGaugeData {
  employeeCount: number;
  meetingCount: number;
  presentCount: number;
  onDutyCount: number;
  attendancePercentage: number;
}

interface Props {
  data: AttendanceGaugeData | null;
}

// Blocks are green at or above this value, amber below it
const GOOD_AT = 90;

const GOOD = '#38B978';
const AVERAGE = '#F4B942';
const ABSENT = '#E57373';
const TRACK = '#E7EDF1';
const STROKE = 18;
const PAD = 4;

const SEGMENTS = 20;
const GAP_DEG = 2;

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

const Stat = ({
  value,
  label,
  color,
}: {
  value: number;
  label: string;
  color: string;
}) => (
  <View style={styles.stat}>
    <View style={[styles.statDot, {backgroundColor: color}]} />
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const StatsRow = ({data}: {data: AttendanceGaugeData}) => (
  <View style={styles.stats}>
    <Stat value={data.employeeCount} label="Employees" color="#2879B9" />
    <Stat value={data.meetingCount} label="Meetings" color="#7657C8" />
    <Stat value={data.presentCount} label="Present" color="#239B67" />
    <Stat value={data.onDutyCount} label="On Duty" color="#C48721" />
  </View>
);

const GaugeBody = ({data}: {data: AttendanceGaugeData}) => {
  const {width: screenWidth} = useWindowDimensions();

  const percentage = Math.min(
    Math.max(Number(data.attendancePercentage) || 0, 0),
    100,
  );
  const ringColor = percentage >= GOOD_AT ? GOOD : AVERAGE;

  const gaugeWidth = Math.min(screenWidth - 70, 340);
  const radius = (gaugeWidth - STROKE) / 2 - PAD;
  const cx = gaugeWidth / 2;
  const cy = radius + STROKE / 2 + PAD;
  const canvasHeight = cy + STROKE / 2 + PAD;

  const segmentDeg = 180 / SEGMENTS;
  const blocks = Array.from({length: SEGMENTS}, (_, i) => {
    const from = i * segmentDeg + GAP_DEG / 2;
    const to = (i + 1) * segmentDeg - GAP_DEG / 2;
    const midPercent = ((i + 0.5) / SEGMENTS) * 100;
    return {
      key: i,
      path: arcSegment(cx, cy, radius, from, to),
      color: midPercent <= percentage ? ringColor : TRACK,
    };
  });

  const canvasKey = `${gaugeWidth}-${data.employeeCount}-${data.presentCount}-${data.onDutyCount}-${percentage}`;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Attendance</Text>
      <Text style={styles.subtitle}>Attendance performance</Text>

      <View style={[styles.gaugeContainer, {height: canvasHeight}]}>
        <Canvas
          key={canvasKey}
          style={{width: gaugeWidth, height: canvasHeight}}>
          {blocks.map(
            block =>
              block.path && (
                <Path
                  key={block.key}
                  path={block.path}
                  style="stroke"
                  strokeWidth={STROKE}
                  color={block.color}
                />
              ),
          )}
        </Canvas>

        <View pointerEvents="none" style={[styles.centerText, {top: cy - 52}]}>
          <Text style={[styles.percentage, {color: ringColor}]}>
            {percentage.toFixed(2)}%
          </Text>
          <Text style={styles.attendance}>Attendance rate</Text>
        </View>
      </View>

      <StatsRow data={data} />
    </View>
  );
};

/* Outer component: no hooks, so the early return is safe */
const AttendanceHalfGauge = ({data}: Props) => {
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

  return (
    <MultiStyleChart
      title="Attendance"
      subtitle="Attendance performance"
      kind="share"
      rows={[
        {label: 'Present', values: [present], color: GOOD},
        {label: 'On Duty', values: [onDuty], color: AVERAGE},
        {label: 'Absent', values: [absent], color: ABSENT},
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
      footer={<StatsRow data={data} />}
      original={<GaugeBody data={data} />}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    margin: 10,
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D7E7EF',
    elevation: 3,
  },
  title: {fontSize: 18, fontWeight: '800', color: '#123B5D'},
  subtitle: {marginTop: 4, fontSize: 12, color: '#75899A'},
  gaugeContainer: {
    marginTop: 12,
    alignItems: 'center',
  },
  centerText: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  percentage: {fontSize: 30, fontWeight: '800', color: '#123B5D'},
  attendance: {marginTop: 3, fontSize: 12, color: '#75899A'},
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 14,
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E7EEF3',
  },
  stat: {flex: 1, alignItems: 'center'},
  statDot: {width: 7, height: 7, borderRadius: 4, marginBottom: 5},
  statValue: {fontSize: 17, fontWeight: '700', color: '#123B5D'},
  statLabel: {
    marginTop: 3,
    fontSize: 10,
    color: '#607D8B',
    textAlign: 'center',
  },
});

export default AttendanceHalfGauge;