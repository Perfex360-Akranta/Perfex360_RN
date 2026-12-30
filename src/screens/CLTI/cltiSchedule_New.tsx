import AssistTextInput from '../../components/forms/AssistTextInput';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    View,
    Text,
    Modal,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    Alert,
} from 'react-native';
import MaterialIcons from '@react-native-vector-icons/material-icons/static';
import { useRoute, RouteProp } from '@react-navigation/native';

import Cards from '../../components/grid/Cards_New';
import FieldAssistBar from '../../components/assist/FieldAssistBar';
import AppDropdown from '../../components/forms/AppDropdown';
import EquipmentHeaderNew from '../../components/QRscanner/EquipmentHeaderNEW';
import { EquipmentFnlnDetails } from '../../types/workorder';
import EquipmentScanner from '../../components/QRscanner/EquipmentScanner';
import { useGrid } from '../../context/GridProvider';
import { GridEditProps } from '../../types/GridFilters';
import { ClitCalendarSavePayloadNew } from '../../types/CLTIschedule';
import { saveClitSchedule, ensureClitCalendar } from '../../services/api/CLTIschedule';
import { useAppTheme } from '../../theme/ThemeContext';
import DatePicker from '../../components/forms/DatePicker';
import { getCurrentShift } from '../../services/api/authApi';

type RouteParams = {
    equipmentNo?: string;
};

const STATUS_GREEN = '#C8E6C9';
const STATUS_YELLOW = '#FFF59D';
const STATUS_RED = '#F44336';
const BLANK = '\u00A0';

const HOW_ICON_MAP: Array<{ match: string[]; icon: string }> = [
    { match: ['eye', 'see', 'visual'], icon: 'visibility' },
    { match: ['ear', 'hear', 'sound'], icon: 'hearing' },
    { match: ['nose', 'smell'], icon: 'air' },
    { match: ['oral', 'mouth', 'tongue', 'taste'], icon: 'record-voice-over' },
    { match: ['hand', 'touch'], icon: 'pan-tool' },

     // Maintenance activities
  { match: ['clean', 'cleaning'], icon: 'cleaning-services' },
  { match: ['tight', 'tighten', 'tightening'], icon: 'build' },
  { match: ['lube', 'lubricate', 'lubrication', 'oil'], icon: 'opacity' },
  { match: ['inspect', 'inspection', 'check'], icon: 'search' },
];

const firstValue = (row: any, keys: string[]) => {
    if (!row) {
        return '';
    }

    const lowerMap: Record<string, any> = {};
    Object.keys(row).forEach(key => {
        lowerMap[key.toLowerCase()] = row[key];
    });

    for (const key of keys) {
        const value = lowerMap[key.toLowerCase()];
        if (value !== undefined && value !== null && value !== '' && value !== '{}') {
            return value;
        }
    }
    return '';
};

const pickByKeyPattern = (row: any, pattern: RegExp, exclude?: RegExp) => {
    if (!row) {
        return '';
    }
    for (const key of Object.keys(row)) {
        if (!pattern.test(key)) {
            continue;
        }
        if (exclude && exclude.test(key)) {
            continue;
        }
        const value = row[key];
        if (value !== undefined && value !== null && value !== '' && value !== '{}') {
            return String(value);
        }
    }
    return '';
};

const recordId = (row: any) => {
    if (!row) {
        return '';
    }

    return String(
        firstValue(row, [
            'keyid', // CLCA_KEYID
            'clcakeyid',
            'clca_keyid',
            'clitkeyid',
            'jhkeyid',
            'activityid',
        ]) ||
        pickByKeyPattern(
            row,
            /^keyid$|clca.?keyid|clitkeyid|activityid/i,
            /item|name|desc|how|class|srl|serial|time|sched|ref/i,
        ) ||
        '',
    );
};

const formatHowAction = (field: string, value: any) => {
    if (field.toLowerCase() !== 'howaction') {
        return undefined;
    }
    const v = String(value ?? '').trim().toLowerCase();
    if (!v || v === '{}') {
        return undefined;
    }
    const hit = HOW_ICON_MAP.find(m => m.match.some(k => v.includes(k)));
    return hit ? { icon: hit.icon, iconColor: '#0D5DB8', text: '' } : undefined;
};

const formatCardField = (field: string, value: any, _item: any) => {
    if (field.toLowerCase() === 'howaction') {
        return formatHowAction(field, value);
    }

    if (field.toLowerCase() === 'status') {
        const raw = String(value ?? '');
        const sep = raw.indexOf('|');
        const n = parseInt(sep >= 0 ? raw.slice(0, sep) : raw, 10);
        const remarks = sep >= 0 ? raw.slice(sep + 1).trim() : '';
        const text = remarks || BLANK;

         if (raw.toLowerCase().includes('not ok')) {
        return { text, backgroundColor: STATUS_RED };
    }

        if (n === 1) { return { text, backgroundColor: STATUS_GREEN }; }
        if (n === -1) { return { text, backgroundColor: STATUS_YELLOW }; }
        return { text };
    }

    if (/^m_\d+$/i.test(field)) {
        const raw = String(value ?? '');
        const sep = raw.indexOf('|');
        const n = parseInt(sep >= 0 ? raw.slice(0, sep) : raw, 10);
        const remarks = sep >= 0 ? raw.slice(sep + 1).trim() : '';
        const text = remarks || BLANK;

        if (n === 1) { return { text, backgroundColor: STATUS_GREEN }; }
        if (n === -1) { return { text, backgroundColor: STATUS_YELLOW }; }
        return { text };
    }

    return undefined;
};

const CltiSchedule: React.FC = () => {
    const route = useRoute<RouteProp<{ params: RouteParams }, 'params'>>();
    const { currentUser } = useGrid();
    const cardsRef = useRef<any>(null);

   type ActivityStatus = 'OK' | 'Not OK';

const [activityStatus, setActivityStatus] =
  useState<Record<string, ActivityStatus | ''>>({});

const [activityObservation, setActivityObservation] =
  useState<Record<string, string>>({});

const [activityTagClass, setActivityTagClass] =
  useState<Record<string, string>>({});

// const [saving, setSaving] = useState(false);

    const { colors } = useAppTheme();

    const [equipmentNo, setEquipmentNo] = useState(route.params?.equipmentNo);
    const [machineid, setMachineid] = useState<string | null>(null);
    const [flid, setFlid] = useState<string | null>(null);
    const [factoryId, setFactoryId] = useState<string | null>(null);
    const [sectionId, setSectionId] = useState<string | null>(null);
    const [cellId, setCellId] = useState<string | null>(null);
    const [showScanner, setShowScanner] = useState(false);
    const [appliedParams, setAppliedParams] = useState<Record<string, any> | null>(null);

    const [showEdit, setShowEdit] = useState(false);
    const [saving, setSaving] = useState(false);
    const [viewLoading, setViewLoading] = useState(false);
    const [selectedRow, setSelectedRow] = useState<any>(null);
    const [shift, setShift] = useState('');
    const [notOk, setNotOk] = useState(false);
    const [observation, setObservation] = useState('');

    useEffect(() => {
        handleView();
      }, [shift]);
    const loadShift = async () => {
        try {
          const result = await getCurrentShift();
          setShift(result);
        } catch (error) {
          console.log(error);
        }
      };

    // const changeActivityStatus = (
    // id: string,
    // status: ActivityStatus,
    // ) => {
    //    setActivityStatus(prev => ({
    //        ...prev,
    //        [id]: status,
    //     }));
    // };

//     const changeActivityStatus = (
//     id: string,
//     status: ActivityStatus,
// ) => {
//     const newStatus =
//         activityStatus[id] === status ? '' : status;

//     setActivityStatus(prev => ({
//         ...prev,
//         [id]: newStatus,
//     }));

//     setSelectedActivities(prev => {
//         const updated = new Set(prev);

//         if (newStatus) {
//             updated.add(id);
//         } else {
//             updated.delete(id);
//         }

//         return updated;
//     });
// };

    // const toggleActivitySelection = (id: string) => {
    // setSelectedActivities(prev => {
    //     const updated = new Set(prev);

    //     if (updated.has(id)) {
    //         updated.delete(id);
    //     } else {
    //         updated.add(id);
    //     }

    //     return updated;
    // });
    // };


//     const toggleSelectAll = (rows: any[]) => {
//     const ids = rows
//         .map(row => recordId(row))
//         .filter(Boolean);

//     const allSelected =
//         ids.length > 0 &&
//         ids.every(id => selectedActivities.has(id));

//     setSelectedActivities(prev => {
//         const updated = new Set(prev);

//         if (allSelected) {
//             ids.forEach(id => updated.delete(id));
//         } else {
//             ids.forEach(id => updated.add(id));
//         }

//         return updated;
//     });
// };

// const toggleSelectAll = (rows: any[]) => {
//     const ids = rows
//         .map(row => recordId(row))
//         .filter(Boolean);

//     const allOK =
//         ids.length > 0 &&
//         ids.every(id => activityStatus[id] === 'OK');

//     if (allOK) {
//         // Uncheck all OK
//         setActivityStatus(prev => {
//             const updated = { ...prev };

//             ids.forEach(id => {
//                 updated[id] = '';
//             });

//             return updated;
//         });

//         setSelectedActivities(prev => {
//             const updated = new Set(prev);
//             ids.forEach(id => updated.delete(id));
//             return updated;
//         });
//     } else {
//         // Select all as OK
//         setActivityStatus(prev => {
//             const updated = { ...prev };

//             ids.forEach(id => {
//                 updated[id] = 'OK';
//             });

//             return updated;
//         });

//         setSelectedActivities(prev => {
//             const updated = new Set(prev);
//             ids.forEach(id => updated.add(id));
//             return updated;
//         });
//     }
// };


// const handleSubmitActivities = async (ids: string[]) => {
//     if (ids.length === 0) {
//         Alert.alert('Selection Required', 'Select at least one activity.');
//         return;
//     }

//     if (!machineid || !cellId || !shift) {
//         Alert.alert('Missing Details', 'Equipment, Cell and Shift are required.');
//         return;
//     }

//     if (!currentUser?.employeeId) {
//         Alert.alert('Missing Employee', 'Created By is required.');
//         return;
//     }

//     // const notOkIds = ids.filter(
//     //     id => (activityStatus[id] ?? 'OK') === 'Not OK'
//     // );

//     const notOkIds = ids.filter(
//     id => activityStatus[id] === 'Not OK'
// );

//     if (notOkIds.length > 0 && !bulkObservation.trim()) {
//         Alert.alert(
//             'Observation Required',
//             'Enter observation for Not OK activities.'
//         );
//         return;
//     }

//     // Group activities by status
//     const groups: Record<ActivityStatus, string[]> = {
//         'OK': [],
//         'Not OK': [],
//     };

//     ids.forEach(id => {
//         // const status = activityStatus[id] ?? 'OK';
//         const status = activityStatus[id] || 'OK';
//         groups[status].push(id);
//     });

//     try {
//         setBulkSaving(true);

//         // Submit each status group separately
//         for (const status of ['OK', 'Not OK'] as ActivityStatus[]) {
//             const activities = groups[status];

//             if (activities.length === 0) {
//                 continue;
//             }

//             const payload: ClitCalendarSavePayload = {
//                 activity: activities,
//                 cellId,
//                 machineId: machineid,
//                 shiftId: shift,
//                 status,
//                 observation: status === 'Not OK'
//                     ? bulkObservation.trim()
//                     : '',
//                 createdBy: currentUser.employeeId,
//             };

//             const response = await saveClitSchedule(payload);

//             const result = String(
//                 response?.stnd?.result || ''
//             ).toLowerCase();

//             if (
//                 result === 'error' ||
//                 result === 'no records updated'
//             ) {
//                 throw new Error(
//                     response?.stnd?.message || 'Unable to save activities.'
//                 );
//             }
//         }

//         Alert.alert('Success', 'CLIT activities submitted successfully.');

//         setSelectedActivities(new Set());
//         setActivityStatus({});
//         setBulkObservation('');

//         cardsRef.current?.reload();

//     } catch (error: any) {
//         console.error('CLIT bulk save error:', error);

//         Alert.alert(
//             'Save Failed',
//             error?.response?.data?.stnd?.message ||
//             error?.message ||
//             'Unable to submit activities.'
//         );
//     } finally {
//         setBulkSaving(false);
//     }
// };



    const scannerNavigation = useMemo(
        () => ({
            navigate: (arg: any) => {
                const params = arg?.params ?? arg;
                const scanned = params?.equipmentNo ?? params?.scannedId;
                if (scanned) {
                    setMachineid(null);
                    setFlid(null);
                    setFactoryId(null);
                    setSectionId(null);
                    setCellId(null);
                    setShift('');
                    setAppliedParams(null);
                    setEquipmentNo(String(scanned));
                    setShowScanner(false);
                }
            },
            goBack: () => setShowScanner(false),
        }),
        [],
    );

    const handleView = async () => {
        if (!machineid) {
            // Alert.alert('Equipment is required', 'Please scan an equipment QR code first.');
            return;
        }
        if (!shift) {
            // Alert.alert('Missing field', 'Select the Shift.');
            return;
        }

        try {
            setViewLoading(true);
            const res = await ensureClitCalendar({
                factoryId: factoryId ?? '',
                sectionId: sectionId ?? '',
                cellId: cellId ?? '',
                machineId: machineid,
            });
            console.log('CLIT ENSURE RESPONSE:', res);
            if (String(res?.stnd?.result || '').toLowerCase() !== 'success') {
                Alert.alert('Calendar not ready', res?.stnd?.message || 'Unable to prepare the calendar.');
                return;
            }
        } catch (error: any) {
            console.error('CLIT calendar ensure error:', error);
            Alert.alert(
                'Calendar not ready',
                error?.response?.data?.stnd?.message || error?.message || 'Unable to prepare the calendar.',
            );
            return;
        } finally {
            setViewLoading(false);
        }

        setAppliedParams({
            FLID: flid ?? '',
            EQFNLN: flid ?? '',
            MACHINEID: machineid,
            MACHINENO: equipmentNo,
            SHIFT: shift,
            FACTORYID: factoryId ?? '',
            SECTIONID: sectionId ?? '',
            CELLID: cellId ?? '',
        });
    };

    const closeEdit = () => {
        setShowEdit(false);
        setSaving(false);
    };

    const openScanner = () => setShowScanner(true);

    const handleEquipmentLoaded = (details: EquipmentFnlnDetails) => {
        setMachineid(String(details?.machineid || details?.equipmentNo || equipmentNo || '') || null);
        setFlid(details?.fnlnKeyid ?? null);
        setFactoryId(details?.sbutKeyid ?? null);
        setSectionId(details?.sectKeyid ?? null);
        setCellId(details?.cellKeyid ?? null);
        setShift('');
        setAppliedParams(null);
        loadShift();
    };

    const handleEdit = (record: GridEditProps) => {
        const row = record.row;
        console.log('CLIT EDIT ROW:', row);
        setSelectedRow(row);
        const notOkFlag = String(
            firstValue(row, ['notok', 'notokay', 'ngflag', 'isnotok']) || '',
        )
            .trim()
            .toUpperCase();
        setNotOk(notOkFlag === 'Y' || notOkFlag === 'TRUE' || notOkFlag === '1' || notOkFlag === 'NOT OK');
        setObservation(String(firstValue(row, ['observation', 'observations', 'remarks']) || ''));
        setShowEdit(true);
    };

    const handleNotOkToggle = () => setNotOk(prev => !prev);

    const handleSave = async (selectedRow: any, Dstatus?: string) => {
  const activityId = recordId(selectedRow);

  if (!activityId) {
    Alert.alert('Missing record', 'Activity ID was not found.');
    return;
  }

  const status = Dstatus || activityStatus[activityId];
  const observation = activityObservation[activityId] || '';
  const tagClass = activityTagClass[activityId] || '';

  if (!status) {
    Alert.alert('Missing field', 'Select OK or Not OK.');
    return;
  }

  if (status === 'Not OK' && !observation.trim()) {
    Alert.alert('Missing field', 'Enter the Observation.');
    return;
  }

  if (status === 'Not OK' && !tagClass.trim()) {
    Alert.alert('Missing field', 'Select the Tag Class.');
    return;
  }

  if (!currentUser?.employeeId) {
    Alert.alert('Missing field', 'Created By is required.');
    return;
  }

  const saveCellId = String(
    firstValue(selectedRow, [
      'cellid',
      'cell_id',
      'clca_cellid',
      'cellkeyid',
    ]) || cellId || '',
  );

  const saveMachineId = String(
    firstValue(selectedRow, [
      'machineid',
      'machine_id',
      'clca_machineid',
    ]) || machineid || '',
  );

  const saveShiftId = String(
    shift ||
    firstValue(selectedRow, [
      'planshiftid',
      'shiftid',
      'clca_planshiftid',
      'actualshiftid',
    ]) || '',
  );

  if (!saveCellId || !saveMachineId || !saveShiftId) {
    Alert.alert(
      'Missing details',
      'Cell, Machine and Shift are required.',
    );
    return;
  }

  const payload: ClitCalendarSavePayloadNew = {
    activity: [activityId],
    cellId: saveCellId,
    machineId: saveMachineId,
    shiftId: saveShiftId,
    status,
    observation: status === 'Not OK' ? observation.trim() : '',
    tagClass: status === 'Not OK' ? tagClass : '',
    createdBy: currentUser.employeeId,
  };

  try {
    setSaving(true);

    const response = await saveClitSchedule(payload);

    const result = String(
      response?.stnd?.result || '',
    ).toLowerCase();

    if (result === 'error' || result === 'no records updated') {
      Alert.alert(
        'Save Failed',
        response?.stnd?.message || 'Unable to save activity.',
      );
      return;
    }

    const movedToNext = cardsRef.current?.next();

    if (!movedToNext) {
      Alert.alert(
        'Completed',
        'All activities have been processed successfully.',
      );
    }

  } catch (error: any) {
    console.error('CLIT schedule save error:', error);

    Alert.alert(
      'Save Failed',
      error?.response?.data?.stnd?.message ||
      error?.response?.data?.message ||
      error?.message ||
      'Unable to save activity.',
    );
  } finally {
    setSaving(false);
  }
};

//     const renderActivityActions = (item: any, index: number) => {
//     const id = recordId(item);

//     if (!id) return null;

//     const status = activityStatus[id] ?? 'OK';
//     const isSelected = selectedActivities.has(id);

//     return (
//         <View style={styles.activityActions}>

//             {/* Selection checkbox */}
//             <TouchableOpacity
//                 style={styles.selectionRow}
//                 onPress={() => toggleActivitySelection(id)}
//             >
//                 <MaterialIcons
//                     name={isSelected
//                         ? 'check-box'
//                         : 'check-box-outline-blank'}
//                     size={23}
//                     color={colors.primary}
//                 />

//                 <Text style={{ color: colors.text }}>
//                     Select
//                 </Text>
//             </TouchableOpacity>

//             {/* OK */}
//             <TouchableOpacity
//                 style={[
//                     styles.statusButton,
//                     status === 'OK' && styles.okSelected,
//                 ]}
//                 onPress={() => changeActivityStatus(id, 'OK')}
//             >
//                 <MaterialIcons
//                     name="check-circle"
//                     size={17}
//                     color={status === 'OK' ? '#FFFFFF' : '#2E7D32'}
//                 />
//                 <Text style={[
//                     styles.statusText,
//                     status === 'OK' && styles.selectedStatusText,
//                 ]}>
//                     OK
//                 </Text>
//             </TouchableOpacity>

//             {/* Not OK */}
//             <TouchableOpacity
//                 style={[
//                     styles.statusButton,
//                     status === 'Not OK' && styles.notOkSelected,
//                 ]}
//                 onPress={() => changeActivityStatus(id, 'Not OK')}
//             >
//                 <MaterialIcons
//                     name="cancel"
//                     size={17}
//                     color={status === 'Not OK' ? '#FFFFFF' : '#D32F2F'}
//                 />
//                 <Text style={[
//                     styles.statusText,
//                     status === 'Not OK' && styles.selectedStatusText,
//                 ]}>
//                     Not OK
//                 </Text>
//             </TouchableOpacity>

//             {/* Single Submit */}
//             <TouchableOpacity
//                 style={[
//                     styles.singleSubmit,
//                     { backgroundColor: colors.primary },
//                 ]}
//                 disabled={bulkSaving}
//                 onPress={() => handleSubmitActivities([id])}
//             >
//                 <Text style={styles.submitText}>Submit</Text>
//             </TouchableOpacity>

//         </View>
//     );
// };


const renderActivityActions = (item: any, index: number) => {
  const id = recordId(item);

  if (!id) return null;

  let status = activityStatus[id] || item['status'] || '';
  if (status.toLowerCase().includes('not ok')) {
    status = 'Not OK';
  }else if(status.toLowerCase().includes('ok')) {
    status = 'OK';
  }
  const observation = activityObservation[id] || item['observation'] || '';
  const tagClass = activityTagClass[id] || item['tag'] || '';

  return (
    <View style={styles.activityActions}>

      <Text style={[styles.fieldLabel, { color: colors.text }]}>
        Activity Status *
      </Text>

      {/* <View style={styles.statusRow}>
        <TouchableOpacity
          style={[
            styles.statusChoice,
            status === 'OK' && styles.okSelected,
          ]}
          onPress={() =>
            setActivityStatus(prev => ({ ...prev, [id]: 'OK' }))
          }
        >
          <MaterialIcons
            name="check-circle"
            size={19}
            color={status === 'OK' ? '#FFFFFF' : '#2E7D32'}
          />
          <Text style={[
            styles.statusText,
            status === 'OK' && styles.selectedStatusText,
          ]}>
            OK
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.statusChoice,
            status === 'Not OK' && styles.notOkSelected,
          ]}
          onPress={() =>
            setActivityStatus(prev => ({ ...prev, [id]: 'Not OK' }))
          }
        >
          <MaterialIcons
            name="cancel"
            size={19}
            color={status === 'Not OK' ? '#FFFFFF' : '#D32F2F'}
          />
          <Text style={[
            styles.statusText,
            status === 'Not OK' && styles.selectedStatusText,
          ]}>
            Not OK
          </Text>
        </TouchableOpacity>
      </View> */}

      <View style={styles.statusCheckboxRow}>
    <TouchableOpacity
        style={styles.statusCheckboxOption}
        activeOpacity={0.7}
        onPress={() => {
            setActivityStatus(prev => ({ ...prev, [id]: 'OK' }));
            handleSave(item,'OK');
        }
        }
    >
        <MaterialIcons
            name={status === 'OK' ? 'check-box' : 'check-box-outline-blank'}
            size={23}
            color={status === 'OK' ? '#2E7D32' : colors.textSecondary}
        />
        <Text style={[styles.statusCheckboxText, { color: colors.text }]}>
            OK
        </Text>
    </TouchableOpacity>

    <TouchableOpacity
        style={styles.statusCheckboxOption}
        activeOpacity={0.7}
        onPress={() =>
            setActivityStatus(prev => ({ ...prev, [id]: 'Not OK' }))
        }
    >
        <MaterialIcons
            name={status === 'Not OK' ? 'check-box' : 'check-box-outline-blank'}
            size={23}
            color={status === 'Not OK' ? '#D32F2F' : colors.textSecondary}
        />
        <Text style={[styles.statusCheckboxText, { color: colors.text }]}>
            Not OK
        </Text>
    </TouchableOpacity>
      <TouchableOpacity
        style={[
          styles.saveBtn,
          { backgroundColor: colors.primary },
          saving && styles.disabledBtn,
        ]}
        onPress={() => handleSave(item)}
        disabled={saving}
      >
        <MaterialIcons name="save" size={19} color="#FFFFFF" />
        <Text style={styles.saveBtnText}>
          {saving ? 'Saving...' : ' Save & Next'}
        </Text>
      </TouchableOpacity>
</View>

      {status === 'Not OK' && (
        <>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
            Observation *
          </Text>

          <AssistTextInput
            value={observation}
            onChangeText={value =>
              setActivityObservation(prev => ({
                ...prev,
                [id]: value,
              }))
            }
            placeholder="Enter observation"
            multiline
            numberOfLines={3}
            style={[
              styles.textArea,
              {
                backgroundColor: colors.inputBackground,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
          />

          <AppDropdown
            label="Tag Class"
            manditory={true}
            value={tagClass}
            endpoint="commonFilter/abnForm/Combo_TagClass"
            onChange={value =>
              setActivityTagClass(prev => ({
                ...prev,
                [id]: value,
              }))
            }
          />
        </>
      )}

      {/* <TouchableOpacity
        style={[
          styles.saveBtn,
          { backgroundColor: colors.primary },
          saving && styles.disabledBtn,
        ]}
        onPress={() => handleSave(item)}
        disabled={saving}
      >
        <MaterialIcons name="save" size={19} color="#FFFFFF" />
        <Text style={styles.saveBtnText}>
          {saving ? 'Saving...' : 'Save & Next'}
        </Text>
      </TouchableOpacity> */}

    </View>
  );
};


// const handleStatusChange = (item: any, status: 'OK' | 'NOT OK') => {
//     setData((prev: any[]) =>
//         prev.map(row =>
//             row.id === item.id
//                 ? {
//                     ...row,
//                     status: row.status === status ? '' : status
//                 }
//                 : row
//         )
//     );
// };

// const renderGridHeader = (rows: any[]) => {
//     const ids = rows.map(recordId).filter(Boolean);

//     const allSelected =
//         ids.length > 0 &&
//         ids.every(id => selectedActivities.has(id));

//     return (
//         <View style={[
//             styles.bulkContainer,
//             {
//                 backgroundColor: colors.surface,
//                 borderColor: colors.border,
//             },
//         ]}>

//             <TouchableOpacity
//                 style={styles.selectionRow}
//                 onPress={() => toggleSelectAll(rows)}
//             >
//                 <MaterialIcons
//                     name={allSelected
//                         ? 'check-box'
//                         : 'check-box-outline-blank'}
//                     size={24}
//                     color={colors.primary}
//                 />

//                 <Text style={[
//                     styles.bulkTitle,
//                     { color: colors.text },
//                 ]}>
//                     Select All
//                 </Text>
//             </TouchableOpacity>

//             <Text style={{ color: colors.textSecondary }}>
//                 Selected: {selectedActivities.size}
//             </Text>

//             {Array.from(selectedActivities).some(
//                 id => (activityStatus[id] ?? 'OK') === 'Not OK'
//             ) && (
//                 <View style={{ marginTop: 10 }}>
//                     <Text style={[
//                         styles.fieldLabel,
//                         { color: colors.textSecondary },
//                     ]}>
//                         Common Observation
//                     </Text>

//                     <AssistTextInput
//                         value={bulkObservation}
//                         onChangeText={setBulkObservation}
//                         placeholder="Enter observation for Not OK activities"
//                         multiline
//                         numberOfLines={3}
//                         style={[
//                             styles.textArea,
//                             {
//                                 backgroundColor: colors.inputBackground,
//                                 borderColor: colors.border,
//                                 color: colors.text,
//                             },
//                         ]}
//                     />
//                 </View>
//             )}

//             <TouchableOpacity
//                 style={[
//                     styles.bulkSubmit,
//                     { backgroundColor: colors.primary },
//                     (bulkSaving || selectedActivities.size === 0) &&
//                         styles.disabledBtn,
//                 ]}
//                 disabled={bulkSaving || selectedActivities.size === 0}
//                 onPress={() =>
//                     handleSubmitActivities(
//                         Array.from(selectedActivities)
//                     )
//                 }
//             >
//                 <MaterialIcons
//                     name="save"
//                     size={19}
//                     color="#FFFFFF"
//                 />

//                 <Text style={styles.submitText}>
//                     {bulkSaving ? 'Submitting...' : 'Submit Selected'}
//                 </Text>
//             </TouchableOpacity>

//         </View>
//     );
// };

// const renderGridHeader = (rows: any[]) => {
//     const ids = rows.map(recordId).filter(Boolean);

//     const allOK =
//         ids.length > 0 &&
//         ids.every(id => activityStatus[id] === 'OK');

//     const hasNotOK = ids.some(
//         id => activityStatus[id] === 'Not OK'
//     );

//     return (
//         <View
//             style={[
//                 styles.bulkContainer,
//                 {
//                     backgroundColor: colors.surface,
//                     borderColor: colors.border,
//                 },
//             ]}
//         >
//             {/* Select All as OK */}
//             <TouchableOpacity
//                 style={styles.selectionRow}
//                 onPress={() => toggleSelectAll(rows)}
//             >
//                 <MaterialIcons
//                     name={
//                         allOK
//                             ? 'check-box'
//                             : 'check-box-outline-blank'
//                     }
//                     size={24}
//                     color="#2E7D32"
//                 />

//                 <Text style={[
//                     styles.bulkTitle,
//                     { color: colors.text },
//                 ]}>
//                     Select All (OK)
//                 </Text>
//             </TouchableOpacity>

//             <Text style={{ color: colors.textSecondary }}>
//                 Selected: {selectedActivities.size}
//             </Text>

//             {/* Observation for NOT OK */}
//             {hasNotOK && (
//                 <View style={{ marginTop: 10 }}>
//                     <Text style={[
//                         styles.fieldLabel,
//                         { color: colors.textSecondary },
//                     ]}>
//                         Common Observation
//                     </Text>

//                     <AssistTextInput
//                         value={bulkObservation}
//                         onChangeText={setBulkObservation}
//                         placeholder="Enter observation for Not OK activities"
//                         multiline
//                         numberOfLines={3}
//                         style={[
//                             styles.textArea,
//                             {
//                                 backgroundColor: colors.inputBackground,
//                                 borderColor: colors.border,
//                                 color: colors.text,
//                             },
//                         ]}
//                     />
//                 </View>
//             )}

//             {/* Submit */}
//             <TouchableOpacity
//                 style={[
//                     styles.bulkSubmit,
//                     { backgroundColor: colors.primary },
//                     (bulkSaving || selectedActivities.size === 0) &&
//                         styles.disabledBtn,
//                 ]}
//                 disabled={
//                     bulkSaving || selectedActivities.size === 0
//                 }
//                 onPress={() =>
//                     handleSubmitActivities(
//                         Array.from(selectedActivities)
//                     )
//                 }
//             >
//                 <MaterialIcons
//                     name="save"
//                     size={19}
//                     color="#FFFFFF"
//                 />

//                 <Text style={styles.submitText}>
//                     {bulkSaving ? 'Submitting...' : 'Submit Selected'}
//                 </Text>
//             </TouchableOpacity>
//         </View>
//     );
// };

// const renderGridHeader = (rows: any[]) => {
//     const ids = rows.map(recordId).filter(Boolean);

//     const allOK =
//         ids.length > 0 &&
//         ids.every(id => activityStatus[id] === 'OK');

//     const hasNotOK = ids.some(
//         id => activityStatus[id] === 'Not OK'
//     );

//     return (
//         <View
//             style={[
//                 styles.bulkContainer,
//                 {
//                     backgroundColor: colors.surface,
//                     borderColor: colors.border,
//                 },
//             ]}
//         >
//             {/* HEADER - SINGLE LINE */}
//             <View style={styles.bulkHeaderRow}>

//                 {/* Select All */}
//                 <TouchableOpacity
//                     style={styles.selectionRow}
//                     onPress={() => toggleSelectAll(rows)}
//                 >
//                     <MaterialIcons
//                         name={
//                             allOK
//                                 ? 'check-box'
//                                 : 'check-box-outline-blank'
//                         }
//                         size={22}
//                         color="#2E7D32"
//                     />

//                     <Text style={[
//                         styles.bulkTitle,
//                         { color: colors.text },
//                     ]}>
//                         Select All
//                     </Text>
//                 </TouchableOpacity>

//                 {/* Selected Count */}
//                 <Text style={[
//                     styles.selectedCount,
//                     { color: colors.textSecondary },
//                 ]}>
//                     {selectedActivities.size}/{ids.length}
//                 </Text>

//                 {/* Submit */}
//                 <TouchableOpacity
//                     style={[
//                         styles.bulkSubmit,
//                         { backgroundColor: colors.primary },
//                         (bulkSaving || selectedActivities.size === 0) &&
//                             styles.disabledBtn,
//                     ]}
//                     disabled={
//                         bulkSaving || selectedActivities.size === 0
//                     }
//                     onPress={() =>
//                         handleSubmitActivities(
//                             Array.from(selectedActivities)
//                         )
//                     }
//                 >
//                     <MaterialIcons
//                         name="save"
//                         size={17}
//                         color="#FFFFFF"
//                     />

//                     <Text style={styles.submitText}>
//                         {bulkSaving ? 'Saving...' : 'Submit'}
//                     </Text>
//                 </TouchableOpacity>

//             </View>

//             {/* OBSERVATION - BELOW HEADER */}
//             {hasNotOK && (
//                 <View style={styles.bulkObservationContainer}>
//                     <Text style={[
//                         styles.fieldLabel,
//                         { color: colors.textSecondary },
//                     ]}>
//                         Observation *
//                     </Text>

//                     <AssistTextInput
//                         value={bulkObservation}
//                         onChangeText={setBulkObservation}
//                         placeholder="Enter observation for Not OK activities"
//                         multiline
//                         numberOfLines={3}
//                         style={[
//                             styles.textArea,
//                             {
//                                 backgroundColor: colors.inputBackground,
//                                 borderColor: colors.border,
//                                 color: colors.text,
//                             },
//                         ]}
//                     />
//                 </View>
//             )}

//         </View>
//     );
// };
    return (
        <View style={{ flex: 1, backgroundColor: colors.background }}>
            <EquipmentHeaderNew
                equipmentNo={equipmentNo}
                onScanPress={openScanner}
                title="Equipment"
                onEquipmentLoaded={handleEquipmentLoaded}
            />

            {!equipmentNo || !machineid ? (
                <View style={[styles.emptyState, { backgroundColor: colors.surface }]}>
                    <MaterialIcons name="qr-code-scanner" size={48} color={colors.primary} />
                    <Text style={[styles.emptyTitle, { color: colors.text }]}>No equipment scanned</Text>
                    <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                        Tap the scanner icon to scan a machine's QR code, then select Shift and tap View.
                    </Text>
                    <TouchableOpacity style={[styles.scanCta, { backgroundColor: colors.primary }]} onPress={openScanner}>
                        <Text style={styles.scanCtaText}>Scan QR</Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <>
                    <View  style={[styles.shiftBar,{ backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
                        <View style={styles.shiftDropdown}>
                            <AppDropdown
                                key={`shift-${factoryId ?? 'no-factory'}`}
                                label="Shift"
                                manditory={true}
                                value={shift}
                                endpoint="commonFilter/Shift"
                                params={{ factoryId: factoryId ?? '' }}
                                onChange={value => {
                                    setShift(value);
                                    setAppliedParams(null);
                                }}
                            />
                        </View>
                        <DatePicker
                         label="Date"
                         disable={true}
                         value={new Date()}
       
                        />
                        {/* <TouchableOpacity
                            style={[styles.viewBtn,{ backgroundColor: colors.primary },viewLoading && styles.disabledBtn]}
                            onPress={handleView}
                            disabled={viewLoading}
                        >
                            <Text style={styles.viewBtnText}>{viewLoading ? 'Loading...' : 'View'}</Text>
                        </TouchableOpacity> */}
                    </View>

                    {appliedParams == null ? (
                        <View style={[styles.emptyState, { backgroundColor: colors.surface }]}>
                            <Text style={[styles.emptyTitle, { color: colors.text }]}>Select Shift</Text>
                            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                                Choose a shift and tap View to load CLIT standards.
                            </Text>
                        </View>
                    ) : (
                        <Cards
  key={`${machineid}-${appliedParams.SHIFT}`}
  procedureName="jhn_fn_getschedulearray_new_rn_sb"
  isEdit={false}
  ref={cardsRef}
  conditionParams={appliedParams}
  formatField={formatCardField}
  renderCardActions={renderActivityActions}
  singleCardMode={true}
/>
                    )}
                </>
            )}

            <Modal visible={showScanner} animationType="slide" onRequestClose={() => setShowScanner(false)}>
                <View style={styles.scannerWrap}>
                    <TouchableOpacity style={styles.scannerCloseBtn} onPress={() => setShowScanner(false)}>
                        <MaterialIcons name="close" size={22} color="#FFFFFF" />
                    </TouchableOpacity>
                    {showScanner ? (
                        <EquipmentScanner
                            navigation={scannerNavigation}
                            route={{ params: { returnTo: 'BreakdownEntry' } }}
                        />
                    ) : null}
                </View>
            </Modal>

            <Modal visible={showEdit} transparent animationType="slide" onRequestClose={closeEdit}>
                <View style={styles.overlay}>
                    <View style={[styles.container, { backgroundColor: colors.surface }]}>
                        <TouchableOpacity style={[styles.closeBtn, { backgroundColor: colors.primary }]} onPress={closeEdit}>
                            <MaterialIcons name="close" size={24} color="#FFFFFF" />
                        </TouchableOpacity>

                        <Text style={[styles.title, { color: colors.text }]}>CLIT Schedule</Text>

                        <ScrollView keyboardShouldPersistTaps="handled">
                            <TouchableOpacity
                                style={styles.checkboxRow}
                                onPress={handleNotOkToggle}
                                activeOpacity={0.7}
                            >
                                <View style={[styles.checkbox, { borderColor: colors.primary,backgroundColor: colors.surface,},
                                    notOk && { backgroundColor: colors.primary },]}>
                                    {notOk && <Text style={styles.checkmark}>✓</Text>}
                                </View>
                                <Text style={[styles.checkboxLabel, { color: colors.text }]}>Not OK</Text>
                            </TouchableOpacity>

                            <View style={styles.inputGroup}>
                                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Observation</Text>
                                <AssistTextInput
                                    style={[styles.textArea,{
                                        backgroundColor: notOk ? colors.inputBackground : colors.disabled,
                                        borderColor: colors.border,color: colors.text,},]}
                                    value={observation}
                                    onChangeText={setObservation}
                                    multiline
                                    numberOfLines={4}
                                    editable={notOk}
                                />
                            </View>

                            <TouchableOpacity
                                style={[styles.saveBtn,{ backgroundColor: colors.primary },saving && styles.disabledBtn,]}
                                onPress={handleSave}
                                disabled={saving}
                            >
                                <Text style={styles.saveBtnText}>{saving ? 'Saving...' : 'Save'}</Text>
                            </TouchableOpacity>
                        </ScrollView>
                    </View>
                    {showEdit ? <FieldAssistBar hosted /> : null}
                </View>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    container: {
        width: '90%',
        maxHeight: '85%',
        backgroundColor: '#fff',
        borderRadius: 8,
        padding: 20,
        elevation: 5,
    },
    closeBtn: {
        position: 'absolute',
        top: 10,
        right: 10,
        zIndex: 100,
        padding: 5,
        borderRadius: 10,
        backgroundColor: 'red',
        borderWidth: 1,
        borderColor: '#e2d9d5',
        elevation: 4,
    },
    title: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, color: '#000' },
    fieldLabel: { fontSize: 13, fontWeight: '600', color: '#475569', marginTop: 4, marginBottom: 4 },
    inputGroup: { marginTop: 8 },
    textArea: {
        borderWidth: 1,
        borderColor: '#CBD5E1',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 14,
        color: '#1E293B',
        minHeight: 90,
        textAlignVertical: 'top',
        backgroundColor: '#FFFFFF',
    },
    textAreaDisabled: {
        backgroundColor: '#F1F5F9',
        color: '#94A3B8',
    },
    shiftBar: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        paddingHorizontal: 16,
        paddingTop: 10,
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: '#E5E5E5',
    },
    shiftDropdown: { flex: 1, marginRight: 8 },
    viewBtn: {
        height: 38,
        marginBottom: 12,
        backgroundColor: '#0D5DB8',
        borderRadius: 8,
        paddingHorizontal: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    viewBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
    checkboxRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, marginBottom: 8 },
    checkbox: {
        width: 20,
        height: 20,
        borderWidth: 1.5,
        borderColor: '#1976D2',
        borderRadius: 4,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 8,
        backgroundColor: '#FFFFFF',
    },
    checkboxChecked: { backgroundColor: '#1976D2' },
    checkmark: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
    checkboxLabel: { fontSize: 13, fontWeight: '600', color: '#1E293B' },
    saveBtn: {
        marginTop: 0,
        backgroundColor: '#2E7D32',
        borderRadius: 8,
        padding: 14,
        alignItems: 'center',
        flexDirection: 'row',
    },
    saveBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
    disabledBtn: { opacity: 0.6 },
    emptyState: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
        backgroundColor: '#F8FAFC',
    },
    emptyTitle: { marginTop: 16, fontSize: 18, fontWeight: '700', color: '#1A1A1A' },
    emptyText: { marginTop: 8, textAlign: 'center', color: '#666', fontSize: 14 },
    scanCta: {
        marginTop: 20,
        backgroundColor: '#0D5DB8',
        borderRadius: 10,
        paddingVertical: 12,
        paddingHorizontal: 24,
    },
    scanCtaText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
    scannerWrap: { flex: 1, backgroundColor: '#000' },
    scannerCloseBtn: {
        position: 'absolute',
        top: 16,
        right: 16,
        zIndex: 20,
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(0,0,0,0.55)',
        alignItems: 'center',
        justifyContent: 'center',
    },

//     activityActions: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     flexWrap: 'wrap',
//     gap: 8,
//     marginTop: 12,
//     paddingTop: 10,
//     borderTopWidth: 0.5,
//     borderTopColor: '#CCCCCC',
// },

selectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
},

statusButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#BDBDBD',
},

// okSelected: {
//     backgroundColor: '#2E7D32',
//     borderColor: '#2E7D32',
// },

// notOkSelected: {
//     backgroundColor: '#D32F2F',
//     borderColor: '#D32F2F',
// },

statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#333333',
},

// selectedStatusText: {
//     color: '#FFFFFF',
// },

singleSubmit: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
},

bulkContainer: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 12,
},

bulkTitle: {
    fontSize: 15,
    fontWeight: '700',
},

// bulkSubmit: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 8,
//     padding: 12,
//     borderRadius: 8,
//     marginTop: 12,
// },

submitText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
},

statusOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
},

bulkHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
},

selectedCount: {
    fontSize: 12,
    fontWeight: '600',
},

bulkObservationContainer: {
    marginTop: 12,
    width: '100%',
},

bulkSubmit: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 6,
},
statusRow: {
  flexDirection: 'row',
  gap: 12,
  marginTop: 8,
  marginBottom: 12,
},

statusChoice: {
  flex: 1,
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 7,
  paddingVertical: 12,
  borderRadius: 8,
  borderWidth: 1,
  borderColor: '#BDBDBD',
},

okSelected: {
  backgroundColor: '#2E7D32',
  borderColor: '#2E7D32',
},

notOkSelected: {
  backgroundColor: '#D32F2F',
  borderColor: '#D32F2F',
},

selectedStatusText: {
  color: '#FFFFFF',
},

activityActions: {
  marginTop: 14,
  paddingTop: 12,
  borderTopWidth: 1,
  borderTopColor: '#E0E0E0',
},
statusCheckboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginTop: 8,
    marginBottom: 12,
    gap: 30,
},

statusCheckboxOption: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 38,
    gap: 7,
},

statusCheckboxText: {
    fontSize: 14,
    fontWeight: '600',
},
});

export default CltiSchedule;