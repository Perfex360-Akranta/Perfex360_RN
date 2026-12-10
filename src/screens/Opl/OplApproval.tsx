import React, { useRef, useCallback, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

import Cards from '../../components/grid/Cards';
import { useGrid } from '../../context/GridProvider';
import { workFlowGridParams } from '../../types/workflow';
import { GridEditProps } from '../../types/GridFilters';

const OplApproval: React.FC = () => {
    const { currentUser, currentRole, setFilter } = useGrid();
    const navigation = useNavigation<any>();
    const cardsRef = useRef<any>(null);
    const isFirstFocus = useRef(true);

    // Only JH Leader / DMT Leader can edit; sysadmin and others are view-only
    const roleName = (currentRole?.roleName ?? '').trim().toUpperCase();
    const canEdit = roleName === 'JH LEADER' || roleName === 'DMT LEADER';

        // The function compares ROLELEVELNO with adm_tl_rolemst.role_level
    // (JH LEADER = 1200, DMT LEADER = 4), which differs from currentRole.roleLevel.
    const ROLE_LEVEL_BY_ROLE_ID: Record<string, string> = {
        AROL0006: '1200', // JH LEADER
        AROL0003: '4',    // DMT LEADER
    };
    const approvalRoleLevel =
        ROLE_LEVEL_BY_ROLE_ID[currentRole?.roleId ?? ''] ?? String(currentRole?.roleLevel ?? '');

    useEffect(() => {
        setFilter(prev => ({
            ...prev,
            monthWise: 'Y',
            fromDate: new Date(1801, 0, 1),
            toDate: new Date(2100, 11, 31),
            reload: new Date(),
        }));
    }, []);

    useFocusEffect(
        useCallback(() => {
            if (isFirstFocus.current) {
                isFirstFocus.current = false;
                return;
            }
            cardsRef.current?.reload();
        }, [])
    );

    const handleEdit = (record: GridEditProps) => {
        if (!canEdit) return;
        const row = record.row;
        const params: workFlowGridParams = {
            refId: row.txtoplno,
            flid: row.flid,
            enable: 'Y',
            refType: 'OPL',     // TODO: confirm the workflow ref type for OPL
            transCode: 'OPLAPPROVE',      // TODO: confirm the workflow trans code for OPL
        };
        console.log('OPL approval card edit tapped:', params);
        navigation.replace('WorkflowApprovalList', { record: params, backScreen: 'OplApproval' });
    };

    return (
        <View style={styles.container}>
            <Cards
                procedureName="opl_fn_oplreport_rn_sb"
                isEdit={canEdit}
                onEdit={canEdit ? handleEdit : undefined}
                ref={cardsRef}
                conditionParams={{
                    MODIFYMODE: 'APPROVAL',
                    ROLELEVELNO: approvalRoleLevel,
                    PREPARADBY: currentUser?.employeeId ?? '',
                    FLID: currentRole?.flid ?? '',
                    MPWORTHY: '',
                    UTILISEFUTURE: '',
                    EMPPILLAR: '',
                    OPLMATRIX: '',
                    OPLTYPE: '',
                    OPLNO: '',
                    THEMELIKE: '',
                    MULTIPLETYPE: '',
                    MULTIPLEVAL: '',
                    FACTORYID: '',
                    SECTIONID: '',
                    CELLID: '',
                    MACHINEID: '',
                }}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F5F5F5' },
});

export default OplApproval;