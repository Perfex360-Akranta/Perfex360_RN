// types/dmtDashboard.ts

// ---------- Training Capability Heatmap ----------

export interface TrainingCapabilityMonth {
  monthKey: string;
  monthLabel: string;
}

export interface TrainingCapabilityCell {
  monthKey: string;
  trainingCount: number | null;
  attendeeCount: number | null;
  personHours: number | null;
  hoursPerPerson: number | null;
}

export interface TrainingCapabilityRow {
  groupKey: string;
  groupLabel: string;
  cells: TrainingCapabilityCell[];
}

export interface TrainingCapabilityHeatmapResponse {
  flid: string;
  fromDate: string;      // "yyyy-MM-dd"
  toDate: string;        // "yyyy-MM-dd"
  currentLevel: string;  // "UNKNOWN" when empty
  groupLevel: string;    // "NONE" when empty
  months: TrainingCapabilityMonth[];
  rows: TrainingCapabilityRow[];
}


// ---------- Kaizen Conversion ----------

export interface KaizenConversionStage {
  code: string;
  label: string;
  count: number | null;
  conversionFromPrevious: number | null;
  conversionFromSuggestions: number | null;
}

export interface KaizenConversionChild {
  groupKey: string;
  groupLabel: string;
  suggestionCount: number | null;
}

export interface KaizenConversionResponse {
  flid: string;
  fromDate: string;      // "yyyy-MM-dd"
  toDate: string;        // "yyyy-MM-dd"
  currentLevel: string;  // "UNKNOWN" when empty
  groupLevel: string;    // "NONE" when empty
  stages: KaizenConversionStage[];
  pendingCount: number | null;
  rejectedCount: number | null;
  reworkCount: number | null;
  children: KaizenConversionChild[];
}

// ---------- OPL Knowledge Map ----------


export interface OplKnowledgeNode {
  key: string;
  name: string;
  level: string;
  value: number | null;
  children: OplKnowledgeNode[] | null; // recursive; null or [] for leaf nodes
}

export interface OplKnowledgeMapResponse {
  flid: string;
  fromDate: string;      // "yyyy-MM-dd"
  toDate: string;        // "yyyy-MM-dd"
  totalOplCount: number | null;
  nodes: OplKnowledgeNode[];
}