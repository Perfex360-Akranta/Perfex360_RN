import React, { useMemo, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import {
  TrainingCapabilityCell,
  TrainingCapabilityHeatmapResponse,
} from '../../types/dmtDashboard';

type Metric = 'trainingCount' | 'attendeeCount' | 'personHours' | 'hoursPerPerson';

const METRICS: { key: Metric; label: string }[] = [
  { key: 'trainingCount', label: 'Trainings' },
  { key: 'attendeeCount', label: 'Attendees' },
  { key: 'personHours', label: 'Person Hrs' },
  { key: 'hoursPerPerson', label: 'Hrs / Person' },
];

const CELL_W = 64;
const LABEL_W = 110;
const CELL_H = 40;

// light to dark blue based on value relative to max
const colorFor = (value: number, max: number) => {
  if (!value || max <= 0) return '#F1F3F5';
  const t = Math.min(value / max, 1);
  const l = 92 - t * 52; // lightness 92% -> 40%
  return `hsl(211, 80%, ${l}%)`;
};

interface Props {
  data?: TrainingCapabilityHeatmapResponse | null;
}

const TrainingCapabilityHeatmap = ({ data }: Props) => {
  const [metric, setMetric] = useState<Metric>('hoursPerPerson');

  const { lookup, max } = useMemo(() => {
    const map = new Map<string, TrainingCapabilityCell>();
    let maxVal = 0;
    data?.rows?.forEach(row =>
      row.cells?.forEach(cell => {
        map.set(`${row.groupKey}|${cell.monthKey}`, cell);
        maxVal = Math.max(maxVal, cell[metric] ?? 0);
      }),
    );
    return { lookup: map, max: maxVal };
  }, [data, metric]);

  if (!data || !data.rows?.length || !data.months?.length) {
    return (
      <View>
        <Text style={{ fontWeight: '600', fontSize: 16 }}>Training Capability</Text>
        <Text style={{ paddingVertical: 12, color: '#666' }}>No data available</Text>
      </View>
    );
  }

  const fmt = (v: number | null | undefined) =>
    v == null ? '-' : Number.isInteger(v) ? String(v) : v.toFixed(1);

  return (
    <View>
      <Text style={{ fontWeight: '600', fontSize: 16, marginBottom: 8 }}>
        Training Capability
      </Text>

      {/* metric switcher */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
        {METRICS.map(m => (
          <TouchableOpacity
            key={m.key}
            onPress={() => setMetric(m.key)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 16,
              marginRight: 8,
              backgroundColor: metric === m.key ? '#1C7ED6' : '#E9ECEF',
            }}>
            <Text style={{ color: metric === m.key ? '#fff' : '#333' }}>{m.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView horizontal>
        <View>
          {/* header row */}
          <View style={{ flexDirection: 'row' }}>
            <View style={{ width: LABEL_W }} />
            {data.months.map(m => (
              <Text
                key={m.monthKey}
                style={{ width: CELL_W, textAlign: 'center', fontSize: 11, fontWeight: '600' }}>
                {m.monthLabel}
              </Text>
            ))}
          </View>

          {/* data rows */}
          {data.rows.map(row => (
            <View key={row.groupKey} style={{ flexDirection: 'row' }}>
              <Text
                numberOfLines={2}
                style={{ width: LABEL_W, fontSize: 12, alignSelf: 'center' }}>
                {row.groupLabel}
              </Text>
              {data.months.map(m => {
                const cell = lookup.get(`${row.groupKey}|${m.monthKey}`);
                const value = cell?.[metric] ?? 0;
                return (
                  <View
                    key={m.monthKey}
                    style={{
                      width: CELL_W - 2,
                      height: CELL_H,
                      margin: 1,
                      borderRadius: 4,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: colorFor(value, max),
                    }}>
                    <Text
                      style={{
                        fontSize: 11,
                        color: value / (max || 1) > 0.55 ? '#fff' : '#222',
                      }}>
                      {fmt(cell?.[metric])}
                    </Text>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

export default TrainingCapabilityHeatmap;