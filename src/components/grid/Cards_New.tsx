//import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import React, {
  useState,
  useEffect,
  forwardRef,
  useImperativeHandle,
  useRef,
} from 'react';

import { functionCall } from '../../services/api/functionCallApi';
import Footer from './footer';
import { CardItemProps, DynamicGridProps, GridFilterProps } from '../../types/GridFilters';
import { Column } from '../../types/GridFilters';
import { useGrid } from '../../context/GridProvider';
import MaterialIcons from '@react-native-vector-icons/material-icons';
import { useAppTheme } from '../../theme/ThemeContext';
import {
  buildGridFilterString,
  resolveColumnType,
} from '../../utils/columnFilterUtils';



interface ApiRow {
  [key: string]: any;
}



const Cards = forwardRef(({
  procedureName,
  conditionParams = {},
  commonParams = {},
  footer = true,
  onRowPress,
  isEdit = false,
  onEdit,
  editCondition,
  formatField,
  renderCardActions,
  renderListHeader,
  singleCardMode = false,
}: DynamicGridProps, ref) => {



const {colors} = useAppTheme();
  const [flid, setFlid] = useState("FNL000000001");
  const [data, setData] = useState<ApiRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [metaRow, setMetaRow] = useState<any>({});
  const [headerRow, setHeaderRow] = useState<any>({});
  const [columns, setColumns] = useState<Column[]>([]);
  const [orderRow, setOrderRow] = useState<any>({});

  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize] = useState(20);
  const [totalCount, setTotalCount] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);



  const toMonth = new Date();

  const fromMonth = new Date();
  fromMonth.setMonth(fromMonth.getMonth() - 1);

  const { filter, setFilter, currentUser, currentRole } = useGrid();


  const formatDate = (date: Date) => {
    const months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];

    return `${String(date.getDate()).padStart(
      2,
      '0',
    )}-${months[date.getMonth()]}-${date.getFullYear()}`;
  };

  const formatMonth = (date: Date) => {
    const months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];

    return `${months[date.getMonth()]}-${date.getFullYear()}`;
  };



  useEffect(() => {
    let updatedForm = { 
      ...filter,
      flid:  filter.flid !== '' ? filter.flid : (currentRole.flid ?? ''),
      fromDate: new Date(1801, 0, 1),
      toDate: new Date(2100, 11, 31),
      fromMonth: fromMonth,
      toMonth: toMonth,
      monthWise: 'Y',
      columnFilters: [],
      conditionParams: conditionParams,
      reload: new Date(), };
      setFilter(updatedForm);
    // setFilter(prev => ({
    //   ...prev,
    //   flid:  filter.flid !== '' ? filter.flid : (currentRole.flid ?? ''),
    //   fromDate: new Date(1801, 0, 1),
    //   toDate: new Date(2100, 11, 31),
    //   fromMonth: fromMonth,
    //   toMonth: toMonth,
    //   monthWise: 'Y',
    //   columnFilters: [],
    //   conditionParams: conditionParams,
    //   reload: new Date(),
    // }));

    //loadData();

  }, [procedureName]);

  useEffect(() => {
     
    setData([]);
    if(currentPage !==1){
      setCurrentPage(1);
    }else{
      loadData();
    }
    setActiveIndex(0);

  }, [filter.reload]);

  useEffect(() => {
    if(currentPage===0) return;
    loadData();
  }, [currentPage]);





  // useImperativeHandle(ref, () => ({
  //   reload: () => {
  //     // loadData();
  //      setFilter(prev => ({
  //     ...prev,
  //     reload: new Date(),
  //   }));
  //   },
  // }));

  useImperativeHandle(ref, () => ({
  reload: () => {
    setFilter(prev => ({
      ...prev,
      reload: new Date(),
    }));
  },

  previous: () => {
    setActiveIndex(prev => Math.max(0, prev - 1));
  },

  next: () => {
    if (activeIndex + 1 < data.length) {
      setActiveIndex(prev => prev + 1);
      return true;
    }

    const totalPages = Math.ceil(totalCount / pageSize);

    if (
      data.length < totalCount &&
      currentPage < totalPages &&
      !loadingMore
    ) {
      // Move to the next activity; fetch its page if needed.
      setActiveIndex(data.length);
      setCurrentPage(prev => prev + 1);
      return true;
    }

    return false;
  },
}));

  const parseMeta = (metaStr: string) => {
    const result: any = {};
    
    if (!metaStr || typeof metaStr !== 'string') {
      return result;
    }

    metaStr.split('#').forEach(part => {
      const idx = part.indexOf('=');

      if (idx > -1) {
        const key = part.substring(0, idx);
        const value = part.substring(idx + 1);

        result[key] = value;
      }
    });

    return result;
  };

  const buildGridFilter = () => {
    return buildGridFilterString(filter.columnFilters);
  };

  const buildConditionParam = (): string => {
    const params: string[] = [];
    if (filter.flid) {
      params.push('FLID=' + filter.flid);
    }


    params.push('FROMDATE=' + formatDate(filter.fromDate ?? new Date(1801, 0, 1)));
    params.push('TODATE=' + formatDate(filter.toDate ?? new Date(2100, 11, 31)));
    params.push('FROMMONTH=' + formatMonth(filter.fromMonth ?? new Date(1801, 0, 1)));
    params.push('TOMONTH=' + formatMonth(filter.toMonth ?? new Date(2100, 11, 31)));
    params.push('ISMONTHWISE=' + filter.monthWise);


    Object.entries(conditionParams).forEach(([key, value]) => {
      params.push(`${key}=${value ?? ''}`);
    });

    return params.join(';') + ';';
  };

  const buildCommonParam = (): string => {
    //   const fromRow = (currentPage - 1) * pageSize + 1;
    //   const toRow = currentPage * pageSize;

    const params: string[] = [];


    const fromRow = (currentPage - 1) * pageSize + 1;
    const toRow = currentPage * pageSize;

    params.push(`FROMTOROW=${fromRow} AND ${toRow}`);

    params.push('FILTERCOND=');
    params.push('ISTOTALCNT=Y');
    // params.push(`FROMTOROW=1 AND 100`);
    params.push(`GRIDFILTER=${buildGridFilter()}`);
    params.push('ISGETCOL=N');

    return params.join(';') + ';';
  };

  const loadData = async () => {
    try {

    if (currentPage === 1) {
      setLoading(true);
    } else {
      setLoadingMore(true);
    }


      const request = {
        vconditionparam: buildConditionParam(),
        vcommonparam: buildCommonParam(),
      };
      console.log('COND PARAM:', request.vconditionparam);
      console.log('COMMON PARAM:', request.vcommonparam);

      const response = await functionCall(procedureName, request)

      // If API returns array directly
      //setData(response);
      console.log('Response', response);

      //setData(response.cur || []);

      const rows = response.cur || [];
      setTotalCount(Number(response.totalcnt || 0));
      console.log('TOTAL ROWS RECEIVED:', rows.length, 'totalcnt field:', response.totalcnt);

      if (rows.length >= 2) {
        if(totalCount < rows.length - 3) setTotalCount(rows.length - 3);
        setMetaRow(rows[0]);
        setHeaderRow(rows[1]);
        setOrderRow(rows[2]);
        const newRows = rows.slice(3);
        const cols: Column[] = Object.keys(rows[0])
          .filter(key => {
            const meta = parseMeta(rows[0][key]);
            if (Object.keys(meta).length === 0) {
              return false;
            }
            return meta.HD !== 'T';
          })
          .map(key => {
            const meta = parseMeta(rows[0][key]);
            const colKey = meta.IND || key;
            const colLabel = rows[1][key] || key;
            const sampleValues = newRows.map(
              (row: ApiRow) =>
                row?.[key] ?? row?.[colKey] ?? row?.[key.toLowerCase()],
            );

            return {
              key: colKey,
              label: colLabel,
              type: resolveColumnType({
                meta,
                key: colKey,
                label: colLabel,
                sampleValues,
              }),
              order: Number(rows[2]?.[key]) || 999999,
            };
          }).sort((a: any, b: any) => a.order - b.order);

        setColumns(cols);

        // setData(rows.slice(3));

      if (currentPage === 1) {
        setData(newRows);
      } else {
        setData(prev => [...prev, ...newRows]);
      }
      }

      // If API returns { rows: [...] }
      // setData(response.data.rows);

    } catch (error) {
      console.log('API Error:', error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }

  };

  const CardItem1 = ({ item , index }: { item: ApiRow , index:number }) => {
    const [expanded, setExpanded] = useState(false);

    const mandatoryFields: string[] = [];
    const moreFields: string[] = [];

    const isFirstRow = index === 0;
    const isLastRow = index === data.length - 1;

    const prevItem = isFirstRow ? null : data[index - 1];
    const nextItem = isLastRow ? null : data[index + 1];

    Object.keys(metaRow).forEach(field => {
      const meta = parseMeta(metaRow[field]);

      if (Object.keys(meta).length === 0) {
        return;
      }

      if (meta.HD === 'T') {
        return;
      }

      if (meta.MT === 'TRUE') {
        mandatoryFields.push(field);
      } else  {
        moreFields.push(field);
      }
    });

    const showEdit = isEdit && (editCondition ? editCondition(item) : true);

    return (
      <View style={styles.card}>
        {/* Mandatory Fields */}

        {mandatoryFields.map(field => (
          <View style={styles.row} key={field}>
            <Text style={styles.label}>
              {headerRow[field] || field}
            </Text>

            <Text style={styles.value}>
              {item[field] ?? '-'}
            </Text>
          </View>
        ))}

        {/* View More Fields */}

        {expanded &&
          moreFields.map(field => (
            <View style={styles.row} key={field}>
              <Text style={styles.label}>
                {headerRow[field] || field}
              </Text>

              <Text style={styles.value}>
                {item[field] ?? '-'}
              </Text>
            </View>
          ))}
        <View style={showEdit ? styles.buttonContainer : ''}>

          {showEdit && (
            <TouchableOpacity
              onPress={() =>
                onEdit?.({ row :item,
                 meta : metaRow,
                 header : headerRow,
                 index : index,
                 prevRow: prevItem,
                 nextRow: nextItem
                }
                  
                )
              }
              style={styles.editBtn}>
              <Text style={styles.editText}>
                Edit
              </Text>
            </TouchableOpacity>)}
          {moreFields.length > 0 && (
            <TouchableOpacity
              onPress={() => setExpanded(!expanded)}
              style={styles.viewMoreBtn}>
              <Text style={styles.viewMoreText}>
                {expanded ? 'View Less' : 'View More'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
       
      </View>
    );
  };


  const CardItem = ({
  item,
  index,
  formatField,
}: CardItemProps) => {
  const [expanded, setExpanded] = useState(false);

  const mandatoryFields: string[] = [];
  const moreFields: string[] = [];

  const isFirstRow = index === 0;
  const isLastRow = index === data.length - 1;

  const prevItem = isFirstRow ? null : data[index - 1];
  const nextItem = isLastRow ? null : data[index + 1];

  // Object.keys(metaRow).forEach(field => {
  //   const meta = parseMeta(metaRow[field]);

  //   if (Object.keys(meta).length === 0 || meta.HD === 'T') {
  //     return;
  //   }

  //   if (meta.MT === 'TRUE') {
  //     mandatoryFields.push(field);
  //   } else {
  //     moreFields.push(field);
  //   }
  // });

  columns.forEach(column => {
  const field = Object.keys(metaRow).find(key => {
    const meta = parseMeta(metaRow[key]);
    return (meta.IND || key) === column.key;
  });

  if (!field) return;

  const meta = parseMeta(metaRow[field]);

  if (meta.MT === 'TRUE') {
    mandatoryFields.push(field);
  } else {
    moreFields.push(field);
  }
});

  const showEdit =
    isEdit && (editCondition ? editCondition(item) : true);

  // Common rendering method for every field
  const renderField = (field: string) => {
    const value = item[field];

    const formatted = formatField?.(field, value, item);

    const displayText =
      formatted?.text ?? String(value ?? '-');

    const showIcon =
      formatted?.showIcon !== false && !!formatted?.icon;

    return (
      <View style={[
      styles.row,
      {borderBottomColor: colors.border},
    ]} key={field}>
        <Text style={[
        styles.label,
        {color: colors.textSecondary},
      ]}>
          {headerRow[field] || field}
        </Text>

        <View
          style={[
        styles.valueContainer,
        {
          backgroundColor:
            formatted?.backgroundColor ?? 'transparent',
        },
      ]}
        >
          {showIcon && (
            <MaterialIcons
              name={formatted!.icon as any}
              size={18}
              color={formatted?.iconColor || formatted?.textColor || colors.text}
            />
          )}

          <Text
            style={[
          styles.value,
          {color: formatted?.textColor ?? colors.text},
        ]}
          >
            {displayText}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View style={[
      styles.card,
      {
        backgroundColor: colors.surface,
        borderColor: colors.border,
      },
    ]}>
      {/* Mandatory Fields */}
      {mandatoryFields.map(field => renderField(field))}

      {/* View More Fields */}
      {expanded &&
        moreFields.map(field => renderField(field))}

      <View style={showEdit ? styles.buttonContainer : undefined}>
        {showEdit && (
          <TouchableOpacity
            onPress={() =>
              onEdit?.({
                row: item,
                meta: metaRow,
                header: headerRow,
                index,
                prevRow: prevItem,
                nextRow: nextItem,
              })
            }
            style={styles.editBtn}
          >
            <Text style={[styles.editText, {color: colors.header}]}>Edit</Text>
          </TouchableOpacity>
        )}

        {moreFields.length > 0 && (
          <TouchableOpacity
            onPress={() => setExpanded(!expanded)}
            style={styles.viewMoreBtn}
          >
            <Text style={[styles.viewMoreText, {color: colors.primary}]}>
              {expanded ? 'View Less' : 'View More'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

       {renderCardActions?.(item, index)}
    </View>
  );
};


  if (loading) {
    return (
      <View style={[
        styles.loader,
        {backgroundColor: colors.background},
      ]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const visibleData = singleCardMode
  ? (data[activeIndex] ? [data[activeIndex]] : [])
  : data;

  const currentStatus = String(data[activeIndex]?.status ?? '').trim();
  const hasStatus = currentStatus.toLowerCase().includes('ok');

return (
  <View style={{ flex: 1, backgroundColor: colors.background }}>

    {singleCardMode && (
      <View style={styles.activityNavigation}>
        <TouchableOpacity
          onPress={() => setActiveIndex(prev => Math.max(0, prev - 1))}
          disabled={activeIndex === 0}
          style={[
            styles.navigationButton,
            activeIndex === 0 && { opacity: 0.4 },
          ]}
        >
          <MaterialIcons name="chevron-left" size={22} color={colors.primary} />
          <Text style={{ color: colors.primary }}>Previous</Text>
        </TouchableOpacity>

        <Text style={{ color: colors.text, fontWeight: '700' }}>
          Activity {data.length ? activeIndex + 1 : 0} of {totalCount}
        </Text>

        <TouchableOpacity
          onPress={() => {
            if (activeIndex + 1 < data.length) {
              setActiveIndex(prev => prev + 1);
              return;
            }

            const totalPages = Math.ceil(totalCount / pageSize);

            if (
              data.length < totalCount &&
              currentPage < totalPages &&
              !loadingMore 
            ) {
              setActiveIndex(data.length);
              setCurrentPage(prev => prev + 1);
            }
          }}
          disabled={
            activeIndex >= totalCount - 1 ||
            loadingMore ||
            !hasStatus
          }
          style={[
            styles.navigationButton,
            (activeIndex >= totalCount - 1 || loadingMore) && {
              opacity: 0.4,
            },
          ]}
        >
          <Text style={{ color: colors.primary }}>Next</Text>
          <MaterialIcons name="chevron-right" size={22} color={colors.primary} />
        </TouchableOpacity>
      </View>
    )}

    <FlatList
      data={visibleData}
      renderItem={({ item }) => (
        <CardItem
          item={item}
          index={singleCardMode ? activeIndex : data.indexOf(item)}
          formatField={formatField}
        />
      )}
      keyExtractor={(item, index) =>
        String(item.keyid ?? item.clcakeyid ?? item.clca_keyid ?? index)
      }
      contentContainerStyle={[
        styles.listContainer,
        { backgroundColor: colors.background },
      ]}
      ListHeaderComponent={
        renderListHeader ? <>{renderListHeader(data)}</> : undefined
      }
      initialNumToRender={10}
      maxToRenderPerBatch={10}
      windowSize={5}
      removeClippedSubviews={!singleCardMode}
      onEndReached={() => {
        if (singleCardMode) return;

        const totalPages = Math.ceil(totalCount / pageSize);

        if (!loadingMore && currentPage < totalPages) {
          setCurrentPage(prev => prev + 1);
        }
      }}
      onEndReachedThreshold={1}
      ListFooterComponent={
        loadingMore ? (
          <View style={{ padding: 15 }}>
            <ActivityIndicator size="small" color={colors.primary} />
          </View>
        ) : null
      }
    />

    {footer && <Footer columns={columns} />}
  </View>
);

//   return (
//     <View style={{flex: 1, backgroundColor: colors.background}}>
//     <FlatList
//       data={data}
//       //renderItem={renderCard}
//       renderItem={({ item , index }) => <CardItem item={item} index={index} formatField={formatField} />}
//       keyExtractor={(_, index) => index.toString()}
//       contentContainerStyle={[
//         styles.listContainer,
//         {backgroundColor: colors.background},
//       ]}
//       ListHeaderComponent={ renderListHeader ? <>{renderListHeader(data)}</>: undefined }
//       initialNumToRender={10}
//       maxToRenderPerBatch={10}
//       windowSize={5}
//       removeClippedSubviews

//       onEndReached={() => {
//     const totalPages = Math.ceil(totalCount / pageSize);

//     if (
//       !loadingMore &&
//       currentPage < totalPages
//     ) {
//       setCurrentPage(prev => prev + 1);
//     }
//   }}

//   onEndReachedThreshold={1}

//   ListFooterComponent={
//     loadingMore ? (
//       <View style={{ padding: 15 }}>
//         <ActivityIndicator size="small" color={colors.primary} />
//       </View>
//     ) : null
//   }
//     />
//  { footer && <Footer  columns={columns} />  }
//     </View>
//   );
});

const styles = StyleSheet.create({
  listContainer: {
    padding: 8,
  },

  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
    elevation: 3,
  },

  row: {
    flexDirection: 'row',
    paddingVertical: 4,
    borderBottomWidth: 0.5,
    borderBottomColor: '#E0E0E0',
  },

  label: {
    width: 130,
    fontWeight: 'bold',
    fontSize: 12,
    color: '#333',
  },

  value: {
    flex: 1,
    fontSize: 12,
    color: '#555',
  },

  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  editBtn: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 5,
  },

  editText: {
    color: '#fff',
    fontWeight: 'bold',
  },

  EditBtn: {
    marginTop: 10,
    alignSelf: 'flex-start',
  },
  viewMoreBtn: {
    marginTop: 10,
    alignSelf: 'flex-end',
  },

  viewMoreText: {
    color: '#007AFF',
    fontWeight: 'bold',
  },
  EditText: {
    color: '#007AFF',
    fontWeight: 'bold',
  },
  valueContainer: {
  flex: 1,
  flexDirection: 'row',
  alignItems: 'center',
  gap: 6,
  paddingHorizontal: 8,
  paddingVertical: 5,
  borderRadius: 6,
},
activityNavigation: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  paddingHorizontal: 12,
  paddingVertical: 10,
},

navigationButton: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 3,
  paddingVertical: 6,
  paddingHorizontal: 4,
},
});

export default Cards;