import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Pressable,
} from 'react-native';
import {PolarChart, Pie} from 'victory-native';
import MultiStyleChart from './MultiStyleChart';

interface Slice {
  [key: string]: unknown;
  label: string;
  value: number;
  color: string;
  lossText: string;
}

const {width} = Dimensions.get('window');
const CHART_WIDTH = Math.min(width - 60, 260);
const CHART_HEIGHT = 230;

const colors = ['#506FD8', '#ACD52A', '#FFB718', '#B78AF5', '#50D9E8'];

const ContributionBody = ({slices}: {slices: Slice[]}) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const sliceKey = slices.map(s => `${s.label}:${s.value}`).join('|');

  useEffect(() => {
    setActiveIndex(null);
  }, [sliceKey]);

  const total = slices.reduce((sum, s) => sum + s.value, 0);

  const handleTouch = (x: number, y: number) => {
    if (total <= 0) return;
    const cx = CHART_WIDTH / 2;
    const cy = CHART_HEIGHT / 2;
    const dx = x - cx;
    const dy = y - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const outerR = Math.min(CHART_WIDTH, CHART_HEIGHT) / 2;

    if (dist > outerR) {
      setActiveIndex(null);
      return;
    }

    let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (angle < 0) angle += 360;

    let acc = 0;
    for (let i = 0; i < slices.length; i++) {
      acc += (slices[i].value / total) * 360;
      if (angle <= acc) {
        setActiveIndex(i);
        return;
      }
    }
    setActiveIndex(slices.length - 1);
  };

  const active = activeIndex !== null ? slices[activeIndex] : null;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Loss Contribution</Text>
      <Text style={styles.subtitle}>Contribution by loss type</Text>

      <View style={styles.chartContainer}>
        <View style={{width: CHART_WIDTH, height: CHART_HEIGHT}}>
          <PolarChart
            key={sliceKey}
            data={slices}
            labelKey="label"
            valueKey="value"
            colorKey="color"
            canvasStyle={{width: CHART_WIDTH, height: CHART_HEIGHT}}>
            <Pie.Chart innerRadius="72%">
              {() => <Pie.Slice />}
            </Pie.Chart>
          </PolarChart>

          <View pointerEvents="none" style={styles.center}>
            {active ? (
              <>
                <Text style={styles.centerValue}>{active.value}%</Text>
                <Text style={styles.centerLabel} numberOfLines={2}>
                  {active.label}
                </Text>
                <Text style={styles.centerSub}>{active.lossText}</Text>
              </>
            ) : (
              <Text style={styles.centerHint}>Tap a slice</Text>
            )}
          </View>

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
      </View>

      <View style={styles.legend}>
        {slices.map((item, index) => (
          <Pressable
            key={`${item.label}-${index}`}
            style={[
              styles.legendItem,
              activeIndex === index && styles.legendItemActive,
            ]}
            onPress={() =>
              setActiveIndex(prev => (prev === index ? null : index))
            }>
            <View
              style={[styles.legendColor, {backgroundColor: item.color}]}
            />
            <View style={styles.legendText}>
              <Text style={styles.legendTitle}>{item.label}</Text>
              <Text style={styles.legendValue}>
                {item.value}%{'  '}({item.lossText})
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
};

/* Outer component: no hooks, so the early return is safe */
const LossContributionChart = ({data}: {data: any}) => {
  if (!data?.childContribution || data.childContribution.length === 0) {
    return null;
  }

  const slices: Slice[] = data.childContribution.map(
    (item: any, index: number) => ({
      label: String(item.groupLabel ?? ''),
      value: Number(item.contributionPercentage) || 0,
      color: colors[index % colors.length],
      lossText: String(item.lossText ?? ''),
    }),
  );

  return (
    <MultiStyleChart
      title="Loss Contribution"
      subtitle="Contribution by loss type"
      kind="share"
      rows={slices.map(s => ({
        label: s.label,
        values: [s.value],
        color: s.color,
      }))}
      series={[{name: 'Contribution', color: colors[0]}]}
      formatValue={v => `${Math.round(v)}%`}
      formatTooltipValue={v => `${v}%`}
      extraLine={(_r, i) => `Loss: ${slices[i]?.lossText ?? ''}`}
      donutCenter={{
        value: `${Math.round(slices.reduce((s, x) => s + x.value, 0))}%`,
        label: 'Total',
      }}
      footer={
        <View style={styles.legend}>
          {slices.map((item, index) => (
            <View key={`${item.label}-${index}`} style={styles.legendItem}>
              <View
                style={[styles.legendColor, {backgroundColor: item.color}]}
              />
              <View style={styles.legendText}>
                <Text style={styles.legendTitle}>{item.label}</Text>
                <Text style={styles.legendValue}>
                  {item.value}%{'  '}({item.lossText})
                </Text>
              </View>
            </View>
          ))}
        </View>
      }
      original={<ContributionBody slices={slices} />}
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
  chartContainer: {alignItems: 'center', marginTop: 15},
  center: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 70,
  },
  touchLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  centerValue: {fontSize: 22, fontWeight: '700', color: '#003B69'},
  centerLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#263B4A',
    textAlign: 'center',
    marginTop: 2,
  },
  centerSub: {fontSize: 11, color: '#607D8B', marginTop: 2},
  centerHint: {fontSize: 12, color: '#607D8B'},
  legend: {marginTop: 15},
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderRadius: 6,
  },
  legendItemActive: {backgroundColor: '#EAF4FA'},
  legendColor: {width: 14, height: 14, borderRadius: 3, marginRight: 8},
  legendText: {flex: 1},
  legendTitle: {fontSize: 13, fontWeight: '600', color: '#263B4A'},
  legendValue: {marginTop: 2, fontSize: 11, color: '#607D8B'},
});

export default LossContributionChart;