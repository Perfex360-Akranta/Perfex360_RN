import AssistTextInput from '../forms/AssistTextInput';
import DatePicker from '../forms/DatePicker';
import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
} from 'react-native';

import { Picker } from '@react-native-picker/picker';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { useAppTheme } from '../../theme/ThemeContext';
import {
  formatDateToDisplay,
  getConditionsForColumnType,
  isDateColumnType,
  isNumberColumnType,
  isValidFilterDate,
  isWholeIntegerColumn,
  normalizeNumericFilterValue,
  parseFilterDate,
} from '../../utils/columnFilterUtils';

interface Column {
  key: string;
  label: string;
  type: string;
}

interface ColumnFilter {
  id:number | null;
  columnKey: string;
  columnName: string;
  columnType: string;
  condition: string;
  value: string;
}

type NavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'AddColumnFilter'
>;

export default function AddColumnFilterScreen() {

  const { colors } = useAppTheme();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProp<any>>();

  const columns: Column[] = route.params?.columns || [];
  const editFilter: ColumnFilter | null = route.params?.filter || null;
  const onSave = route.params?.onSave;

  const [columnKey, setColumnKey] = useState('');
  const [columnName, setColumnName] = useState('');
  const [columnType, setColumnType] = useState('');

  const [condition, setCondition] = useState('');

  const [value, setValue] = useState('');
  const [valueError, setValueError] = useState('');

  const [conditions, setConditions] = useState<string[]>([]);

  const loadConditions = useCallback(
    (type: string, preferredCondition?: string) => {
      const list = getConditionsForColumnType(type);
      setConditions(list);

      if (preferredCondition) {
        const trimmedPref = preferredCondition.trim().toLowerCase();
        const legacyNumberMap: Record<string, string> = {
          '>': 'greater than',
          '<': 'less than',
          '=': 'equals',
        };
        const normalizedPref =
          isNumberColumnType(type) && legacyNumberMap[trimmedPref]
            ? legacyNumberMap[trimmedPref]
            : trimmedPref;

        const matched = list.find(
          item => item.toLowerCase() === normalizedPref,
        );
        if (matched) {
          setCondition(matched);
          return;
        }
      }

      setCondition(list[0] ?? '');
    },
    [],
  );

  useEffect(() => {
    if (editFilter) {
      setColumnKey(editFilter.columnKey);
      setColumnName(editFilter.columnName);
      setColumnType(editFilter.columnType);
      const initialValue = isDateColumnType(editFilter.columnType)
        ? formatDateToDisplay(editFilter.value) || editFilter.value
        : editFilter.value;
      setValue(initialValue);
      setValueError('');

      loadConditions(editFilter.columnType, editFilter.condition);
    }
  }, [editFilter, loadConditions]);

  const onColumnChanged = (key: string) => {
    setColumnKey(key);

    if (!key) {
      setColumnName('');
      setColumnType('');
      setConditions([]);
      setCondition('');
      setValue('');
      setValueError('');
      return;
    }

    const col = columns.find(x => x.key === key);

    if (!col) {
      return;
    }

    setColumnName(col.label);
    setColumnType(col.type);
    loadConditions(col.type);

    if (key !== columnKey) {
      setValue('');
      setValueError('');
    }
  };

  const handleValueChange = (text: string) => {
    setValue(text);
    if (valueError) {
      setValueError('');
    }
  };

  const saveFilter = () => {
    if (!columnKey) {
      Alert.alert('Select Column');
      return;
    }

    if (!condition) {
      Alert.alert('Select Condition');
      return;
    }

    if (!value.trim()) {
      Alert.alert(
        isDateColumnType(columnType) ? 'Select Date' : 'Enter Value',
      );
      return;
    }

    if (isDateColumnType(columnType) && !isValidFilterDate(value)) {
      setValueError('Please select a valid date');
      Alert.alert('Invalid Date', 'Please select a valid date');
      return;
    }

    let finalValue = value;
    if (isDateColumnType(columnType)) {
      finalValue = formatDateToDisplay(value) || value.trim();
    } else if (isNumberColumnType(columnType)) {
      const integerOnly = isWholeIntegerColumn({
        columnKey,
        columnName,
        columnType,
      });
      const normalizedNum = normalizeNumericFilterValue(value, { integerOnly });
      if (!normalizedNum) {
        const message = integerOnly
          ? 'Please enter a valid whole integer'
          : 'Please enter a valid number';
        setValueError(message);
        Alert.alert('Invalid Number', message);
        return;
      }
      finalValue = normalizedNum;
    }

    setValueError('');

    const newFilter = {
      id: editFilter?.id ?? Date.now(),
      columnKey,
      columnName,
      columnType,
      condition,
      value: finalValue,
    };

    onSave?.(newFilter);
    //back
    navigation.goBack();
  };

  return (

    <ScrollView
      style={[styles.container,{backgroundColor: colors.background,}]}
      contentContainerStyle={{ paddingBottom: 40 }}>

      <Text style={[styles.title,{color: colors.text,}]}>
        Add Column Filter
      </Text>

      <Text style={[styles.label,{color: colors.text,}]}>
        Column
      </Text>

      <View style={[styles.pickerContainer,{borderColor: colors.border,backgroundColor: colors.surface,}]}>

        <Picker
          selectedValue={columnKey}
          onValueChange={onColumnChanged}
          style={{color: colors.text,backgroundColor: colors.surface,}}
          dropdownIconColor={colors.text}>

          <Picker.Item
            label="Select Column"
            value=""
          />

          {columns.map(col => (

            <Picker.Item
              key={col.key}
              label={col.label}
              value={col.key}
            />

          ))}

        </Picker>

      </View>

      <Text style={[styles.label,{color: colors.text,}]}>
        Condition
      </Text>

      <View style={styles.pickerContainer}>

        <Picker
          selectedValue={condition}
          onValueChange={setCondition}
          style={{color: colors.text,backgroundColor: colors.surface,}}
          dropdownIconColor={colors.text}>
          
          {conditions.map(item => (

            <Picker.Item
              key={item}
              label={item}
              value={item}
            />

          ))}

        </Picker>

      </View>

      <Text style={[styles.label,{color: colors.text,}]}>
        Value
      </Text>

      {isDateColumnType(columnType) ? (
        <DatePicker
          value={parseFilterDate(value)}
          allowSentinelDates={true}
          onChange={date => {
            setValue(formatDateToDisplay(date));
            if (valueError) {
              setValueError('');
            }
          }}
        />
      ) : (
        <AssistTextInput
          value={value}
          onChangeText={handleValueChange}
          {...(isNumberColumnType(columnType)
            ? {
                keyboardType: 'numeric' as const,
                autoCorrect: false,
                autoCapitalize: 'none' as const,
              }
            : {})}
          style={[
            styles.input,
            {
              borderColor: colors.border,
              color: colors.text,
              backgroundColor: colors.surface,
            },
            valueError ? styles.inputError : null,
          ]}
          placeholder="Enter Value"
          placeholderTextColor={colors.textSecondary}
          selectionColor={colors.primary}
        />
      )}

      {valueError ? <Text style={styles.errorText}>{valueError}</Text> : null}

      <TouchableOpacity
        style={[styles.saveButton,{backgroundColor: colors.primary,}]}
        onPress={saveFilter}>

        <Text style={styles.saveText}>
          Save
        </Text>

      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.cancelButton,{backgroundColor: colors.surfaceSecondary, borderColor: colors.border,}]}
        onPress={() => navigation.goBack()}>

        <Text style={[styles.cancelText,{color: colors.text,}]}>
          Cancel
        </Text>

      </TouchableOpacity>

    </ScrollView>

  );

}

const styles = StyleSheet.create({

  container: {

    flex: 1,

    backgroundColor: '#fff',

    padding: 15,

  },

  title: {

    fontSize: 22,

    fontWeight: 'bold',

    marginBottom: 20,

  },

  label: {

    fontWeight: '600',

    marginTop: 15,

    marginBottom: 5,

  },

  pickerContainer: {

    borderWidth: 1,

    borderColor: '#ccc',

    borderRadius: 5,

  },

  input: {

    borderWidth: 1,

    borderColor: '#ccc',

    borderRadius: 5,

    paddingHorizontal: 10,

    height: 45,

  },

  errorText: {

    color: '#DC2626',

    fontSize: 12,

    marginTop: 6,

  },

  inputError: {

    borderColor: '#DC2626',

  },

  saveButton: {

    backgroundColor: '#2196F3',

    marginTop: 30,

    padding: 14,

    borderRadius: 5,

    alignItems: 'center',

  },

  saveText: {

    color: '#fff',

    fontWeight: 'bold',

    fontSize: 16,

  },

  cancelButton: {

    marginTop: 10,

    padding: 14,

    borderRadius: 5,

    alignItems: 'center',

    backgroundColor: '#999',

  },

  cancelText: {

    color: '#fff',

    fontWeight: 'bold',

  },

});