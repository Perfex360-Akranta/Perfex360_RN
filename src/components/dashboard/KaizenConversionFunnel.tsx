import React from 'react';
import { Text, View } from 'react-native';
import { KaizenConversionResponse } from '../../types/dmtDashboard';

const STAGE_COLORS = ['#1C7ED6', '#339AF0', '#51CF66', '#94D82D', '#FCC419', '#FF922B'];

// percentages are calculated from counts, so the backend scale doesn't matter
const pctOf = (part: number, whole: number) =>
  whole > 0 ? `${((part / whole) * 100).toFixed(1)}%` : '-';

interface Props {
  data?: KaizenConversionResponse | null;
}

const KaizenConversionFunnel = ({ data }: Props) => {
  if (!data || !data.stages?.length) {
    return (
      <View>
        <Text style={{ fontWeight: '600', fontSize: 16 }}>Kaizen Conversion</Text>
        <Text style={{ paddingVertical: 12, color: '#666' }}>No data available</Text>
      </View>
    );
  }

  const children = data.children ?? [];
  const maxStage = Math.max(...data.stages.map(s => s.count ?? 0), 1);
  const maxChild = Math.max(...children.map(c => c.suggestionCount ?? 0), 1);
  const first = data.stages[0].count ?? 0;

  const chips = [
    { label: 'Pending', value: data.pendingCount, color: '#FAB005' },
    { label: 'Rejected', value: data.rejectedCount, color: '#FA5252' },
    { label: 'Rework', value: data.reworkCount, color: '#7950F2' },
  ];

  return (
    <View>
      <Text style={{ fontWeight: '600', fontSize: 16, marginBottom: 8 }}>
        Kaizen Conversion
      </Text>

      {/* funnel stages */}
      {data.stages.map((s, i) => {
        const count = s.count ?? 0;
        const prev = i > 0 ? data.stages[i - 1].count ?? 0 : 0;
        const widthPct = Math.max((count / maxStage) * 100, 4);

        return (
          <View key={s.code} style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 13, fontWeight: '500' }}>{s.label}</Text>
              <Text style={{ fontSize: 13, fontWeight: '600' }}>{count}</Text>
            </View>
            <View style={{ height: 22, backgroundColor: '#F1F3F5', borderRadius: 4 }}>
              <View
                style={{
                  width: `${widthPct}%`,
                  height: '100%',
                  borderRadius: 4,
                  backgroundColor: STAGE_COLORS[i % STAGE_COLORS.length],
                }}
              />
            </View>
            {i > 0 && (
              <Text style={{ fontSize: 11, color: '#666', marginTop: 2 }}>
                {pctOf(count, prev)} from previous · {pctOf(count, first)} of suggestions
              </Text>
            )}
          </View>
        );
      })}

      {/* pending / rejected / rework */}
      <View style={{ flexDirection: 'row', marginTop: 4 }}>
        {chips.map(c => (
          <View
            key={c.label}
            style={{
              flex: 1,
              marginRight: 8,
              padding: 8,
              borderRadius: 8,
              borderLeftWidth: 4,
              borderLeftColor: c.color,
              backgroundColor: '#F8F9FA',
            }}>
            <Text style={{ fontSize: 11, color: '#666' }}>{c.label}</Text>
            <Text style={{ fontSize: 16, fontWeight: '700' }}>{c.value ?? 0}</Text>
          </View>
        ))}
      </View>

      {/* breakdown by child group */}
      {children.length > 0 && (
        <View style={{ marginTop: 14 }}>
          <Text style={{ fontWeight: '600', fontSize: 13, marginBottom: 6 }}>
            Suggestions by {data.groupLevel !== 'NONE' ? data.groupLevel : 'group'}
          </Text>
          {children.map(c => (
            <View
              key={c.groupKey}
              style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
              <Text numberOfLines={1} style={{ width: 100, fontSize: 12 }}>
                {c.groupLabel}
              </Text>
              <View style={{ flex: 1, height: 12, backgroundColor: '#F1F3F5', borderRadius: 3 }}>
                <View
                  style={{
                    width: `${((c.suggestionCount ?? 0) / maxChild) * 100}%`,
                    height: '100%',
                    backgroundColor: '#1C7ED6',
                    borderRadius: 3,
                  }}
                />
              </View>
              <Text style={{ width: 36, textAlign: 'right', fontSize: 12 }}>
                {c.suggestionCount ?? 0}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

export default KaizenConversionFunnel;