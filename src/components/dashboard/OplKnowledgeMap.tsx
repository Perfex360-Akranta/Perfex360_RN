import React, { useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { OplKnowledgeMapResponse, OplKnowledgeNode } from '../../types/dmtDashboard';

const COLORS = ['#1C7ED6', '#51CF66', '#FCC419', '#FF922B', '#7950F2', '#F06595'];

// Works whether a parent's value is its own count or already the sum of its children
const valueOf = (n: OplKnowledgeNode): number => {
  const childSum = (n.children ?? []).reduce((s, c) => s + valueOf(c), 0);
  return Math.max(n.value ?? 0, childSum);
};

interface Props {
  data?: OplKnowledgeMapResponse | null;
}

const OplKnowledgeMap = ({ data }: Props) => {
  // path of nodes the user has drilled into
  const [path, setPath] = useState<OplKnowledgeNode[]>([]);

  // reset drill-down when new data arrives (date range changed, refresh)
  useEffect(() => {
    setPath([]);
  }, [data]);

  if (!data || !data.nodes?.length) {
    return (
      <View>
        <Text style={{ fontWeight: '600', fontSize: 16 }}>OPL Knowledge Map</Text>
        <Text style={{ paddingVertical: 12, color: '#666' }}>No data available</Text>
      </View>
    );
  }

  const current = path.length ? path[path.length - 1].children ?? [] : data.nodes;
  const max = Math.max(...current.map(valueOf), 1);
  const total = current.reduce((s, n) => s + valueOf(n), 0) || 1;

  return (
    <View>
      <Text style={{ fontWeight: '600', fontSize: 16 }}>OPL Knowledge Map</Text>
      <Text style={{ fontSize: 12, color: '#666', marginBottom: 8 }}>
        Total OPLs: {data.totalOplCount ?? 0}
      </Text>

      {/* breadcrumb */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 }}>
        <TouchableOpacity onPress={() => setPath([])}>
          <Text style={{ color: path.length ? '#1C7ED6' : '#333', fontWeight: '600' }}>All</Text>
        </TouchableOpacity>
        {path.map((p, i) => (
          <View key={p.key} style={{ flexDirection: 'row' }}>
            <Text style={{ color: '#999' }}> › </Text>
            <TouchableOpacity onPress={() => setPath(path.slice(0, i + 1))}>
              <Text
                style={{
                  color: i === path.length - 1 ? '#333' : '#1C7ED6',
                  fontWeight: '600',
                }}>
                {p.name}
              </Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>

      {/* current level */}
      {current.map((n, i) => {
        const v = valueOf(n);
        const hasChildren = (n.children?.length ?? 0) > 0;
        return (
          <TouchableOpacity
            key={n.key}
            disabled={!hasChildren}
            onPress={() => setPath([...path, n])}
            style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 13, fontWeight: '500', flex: 1 }} numberOfLines={1}>
                {n.name}
                {hasChildren ? '  ›' : ''}
              </Text>
              <Text style={{ fontSize: 13, fontWeight: '600' }}>
                {v} ({((v / total) * 100).toFixed(0)}%)
              </Text>
            </View>
            <View style={{ height: 14, backgroundColor: '#F1F3F5', borderRadius: 4, marginTop: 2 }}>
              <View
                style={{
                  width: `${Math.max((v / max) * 100, 2)}%`,
                  height: '100%',
                  borderRadius: 4,
                  backgroundColor: COLORS[i % COLORS.length],
                }}
              />
            </View>
            <Text style={{ fontSize: 10, color: '#888' }}>{n.level}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

export default OplKnowledgeMap;