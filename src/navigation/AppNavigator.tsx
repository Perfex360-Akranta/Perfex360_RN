import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { DrawerActions } from '@react-navigation/native';

import AppHeaderSettingsMenu from '../components/forms/AppHeaderSettingsMenu';
//import HomeScreen from '../screens/home/HomeScreen';
import HomeScreen from '../screens/home/HomeScreenNew';
import AbnormalityFormScreen from '../screens/abnormality/AbnormalityFormScreen';
import AbnormalityView from '../screens/abnormality/AbnormalityView';
import ColumnFilterScreen from '../components/grid/ColumnFilterScreen';
import AddColumnFilterScreen from '../components/grid/AddColumnFilterScreen';
import LoginScreen from '../screens/login/LoginScreen';
import LoginScreenNEW from '../screens/login/LoginScreenNEW';
import AbnormalityCompletion from '../screens/abnormality/AbnormalityCompletion';
import AbnormalityAllocation from '../screens/abnormality/AbnormalityAllocation';
import LogoutButton from '../components/forms/LogoutButton';
import MaterialIcons from '@react-native-vector-icons/material-icons';
import { Image, TouchableOpacity, View } from 'react-native';
import MenuScreen from '../screens/menu/MenuScreen';
import DashboardScreen from '../screens/dashboard/DashboardScreen';
import SuggestionFormScreen from '../screens/suggestion/SuggestionFormScreen';
import SuggestionModification from '../screens/suggestion/SuggestionModification';
import SuggestionView from '../screens/suggestion/SuggestionView';
import SuggestionAcceptReject from '../screens/suggestion/SuggestionAcceptReject';
import KaizenIdeaSheetApproval from '../screens/suggestion/KaizenIdeaSheetApproval';
import WorkflowApprovalListScreen from '../screens/suggestion/WorkflowApprovalListScreen';
//import QrCodeScannerScreen from '../screens/qrscanner/QrCodeScannerScreen';
//import QrIdsScreen from '../screens/qrscanner/QrIdsScreen';
import WorkOrderList from '../screens/WorkOrder/WorkOrderList';
import WorkOrderCompletion from '../screens/WorkOrder/Workordercompletion';
import EquipmentScanner from '../components/QRscanner/EquipmentScanner';
import BreakdownEntry from '../screens/Breakdown/BreakdownEntry';
import BreakdownAllocation from '../screens/Breakdown/BreakdownAllocation';
import BreakdownCompletion from '../screens/Breakdown/BreakdownCompletion';
import GeneralMaintenanceBooking from '../screens/GeneralMaintenance/generalmaintenancebooking';
import GeneralMaintenanceCompletion from '../screens/GeneralMaintenance/generalmaintenancecompletion';
import CltiSchedule from '../screens/CLTI/cltiSchedule_New';
import { useAppTheme } from '../theme/ThemeContext';
import ActionPlanCompletion from '../screens/ActionPlan/ActionPlanCompletion';
import OTGCaptureFormScreen from '../screens/suggestion/OtgCaptureScreen';
import OtgCaptureModification from '../screens/suggestion/OtgCaptureModification';
import SettingsScreen from '../screens/settings/SettingsScreen';
import PCSEntry from '../screens/PCS/PcsEntry';
import PCSProduction from '../screens/PCS/PcsProduction';
import PcsLossEntryStandalone from '../screens/PCS/PcsLossEntryStandalone';

export type RootStackParamList = {
  Login: undefined;
  Home: undefined;
  Menu: undefined;
  Settings: undefined;
  dashboard: undefined;
  AbnForm: undefined;
  AbnView: undefined;
  AbnComp: undefined;
  AbnAllocation: undefined;

  Suggestion: { editRecord?: any, originalId?: string } | undefined;
  SuggestionModification: undefined;
  SuggestionView: undefined;
  SuggestionAcceptReject: undefined;
  KaizenApproval: undefined;
  WorkflowApprovalList: { record: any } | undefined;
  //QrCodeScanner: { returnTo?: 'QrIds' } | undefined;
  //QrIds: { scannedId?: string } | undefined;
  WorkOrderCompletion: { workorderno?: string } | undefined;
  EquipmentScanner: { returnTo?: 'WorkOrderList' | 'BreakdownEntry' | 'Suggestion' } | undefined;
  BreakdownEntry: { equipmentNo?: string } | undefined;
  BreakdownAllocation: { equipmentNo?: string } | undefined;
  BreakdownCompletion: { equipmentNo?: string } | undefined;
  GeneralMaintenanceBooking: { equipmentNo?: string } | undefined;
  GeneralMaintenanceCompletion: { equipmentNo?: string } | undefined;
  Cltischedule: undefined;
  ActionPlanComp: undefined;
  OtgCapture: { editRecord?: any, originalId?: string } | undefined;
  OtgCaptureModify: undefined;
  PCSEntry: undefined;
  PCSProduction: undefined;
  PcsLossEntryStandalone: undefined;
  WorkOrderList: undefined;


  ColumnFilter: {
    columns: any[];
    savedFilter: any;
  };
  AddColumnFilter: {
    columns: any[];
    filter?: any;
    onSave?: (filter: any) => void;
  };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {

  const { colors } = useAppTheme();
  return (
    <Stack.Navigator initialRouteName="Login" screenOptions={({ navigation }) => ({
      headerStyle: {
        backgroundColor: colors.header,
      },
      headerTintColor: colors.text,
      headerTitleStyle: {
        color: colors.text,
        fontWeight: '600',
      },
      headerShadowVisible: true,

      headerRight: () => <AppHeaderSettingsMenu />,
      headerLeft: () => (
        <TouchableOpacity
          onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
          style={{ marginLeft: 10 }}>
          <MaterialIcons
            name="menu"
            size={28}
            color={colors.text}
          />
        </TouchableOpacity>
      ),
    })}>
      <Stack.Screen
        name="Login"
        component={LoginScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={{
          headerTitle: () => (
            <Image
              source={require('../assets/perfex-logo.png')}
              style={{
                width: 200,
                height: 60,
                resizeMode: 'contain',
              }}
            />
          ),
          // title: 'Perfex360'  , 
          // headerRight: () => <LogoutButton />,
        }}
      />
      <Stack.Screen
        name="Menu"
        component={MenuScreen}
        options={({ navigation }) => ({
          title: 'Menu',
          headerLeft: () => (
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <MaterialIcons
                name="arrow-back"
                size={28}
                color={colors.text}
                style={{ marginLeft: 10 }}
              />
            </TouchableOpacity>
          ),
        })}
      />

      <Stack.Screen
        name="dashboard"
        component={DashboardScreen}
        options={{ title: 'Dashboard' }}
      />
      <Stack.Screen
        name="AbnForm"
        component={AbnormalityFormScreen}
        options={{ title: 'Abnormality Identification' }}
      />
      <Stack.Screen
        name="AbnView"
        component={AbnormalityView}
        options={{ title: 'Abnormality View' }}
      />

      <Stack.Screen
        name="AbnAllocation"
        component={AbnormalityAllocation}
        options={{ title: 'Abnormality Allocation' }}
      />
      <Stack.Screen
        name="AbnComp"
        component={AbnormalityCompletion}
        options={{ title: 'Abnormality Completion' }}
      />



      <Stack.Screen
        name="Suggestion"
        component={SuggestionFormScreen}
        options={{ title: 'Kaizen Suggestion' }}
      />

      <Stack.Screen
        name="SuggestionModification"
        component={SuggestionModification}
        options={{ title: 'Suggestion Modification' }}
      />

      <Stack.Screen
        name="SuggestionView"
        component={SuggestionView}
        options={{ title: 'Suggestion View' }}
      />


      <Stack.Screen
        name="SuggestionAcceptReject"
        component={SuggestionAcceptReject}
        options={{ title: 'Suggestion Accept/Reject' }}
      />

      <Stack.Screen
        name="ColumnFilter"
        component={ColumnFilterScreen}
        options={{ title: 'Column Filters' }}
      />

      <Stack.Screen
        name="AddColumnFilter"
        component={AddColumnFilterScreen}
        options={{ title: 'Add Filter' }}
      />

      <Stack.Screen
        name="KaizenApproval"
        component={KaizenIdeaSheetApproval}
        options={{ title: 'Kaizen Approval' }}
      />

      <Stack.Screen
        name="WorkflowApprovalList"
        component={WorkflowApprovalListScreen}
        options={{ title: 'Workflow Approval' }}
      />

      {/* <Stack.Screen
        name="QrCodeScanner"
        component={QrCodeScannerScreen}
        options={{ title: 'QR Code Scanner' }}
      /> */}

      <Stack.Screen
        name="EquipmentScanner"
        component={EquipmentScanner}
        options={{ title: 'Equipment Scanner' }}
      />

      {/* <Stack.Screen
        name="QrIds"
        component={QrIdsScreen}
        options={{ title: 'QR IDs' }}
      /> */}

      <Stack.Screen
        name="WorkOrderList"
        component={WorkOrderList}
        options={{ title: 'Work Order List' }}
      />

      <Stack.Screen
        name="WorkOrderCompletion"
        component={WorkOrderCompletion}
        options={{ title: 'Work Order Completion' }}
      />

      <Stack.Screen
        name="BreakdownEntry"
        component={BreakdownEntry}
        options={{ title: 'Breakdown Entry' }}
      />

      <Stack.Screen
        name="BreakdownAllocation"
        component={BreakdownAllocation}
        options={{ title: 'Breakdown Allocation' }}
      />

      <Stack.Screen
        name="BreakdownCompletion"
        component={BreakdownCompletion}
        options={{ title: 'Breakdown Completion' }}
      />

      <Stack.Screen
        name="GeneralMaintenanceBooking"
        component={GeneralMaintenanceBooking}
        options={{ title: 'General Maintenance' }}
      />

      <Stack.Screen
        name="GeneralMaintenanceCompletion"
        component={GeneralMaintenanceCompletion}
        options={{ title: 'General Maintenance Completion' }}
      />

      <Stack.Screen
        name="Cltischedule"
        component={CltiSchedule}
        options={{ title: 'CLTI Schedule' }}
      />

      <Stack.Screen
        name="ActionPlanComp"
        component={ActionPlanCompletion}
        options={{ title: 'Action Plan Completion' }}
      />

      <Stack.Screen
        name="OtgCapture"
        component={OTGCaptureFormScreen}
        options={{ title: 'OTG Capture' }}
      />
      <Stack.Screen
        name="OtgCaptureModify"
        component={OtgCaptureModification}
        options={{ title: 'OTG Capture Modify' }}
      />

      <Stack.Screen
        name="PCSEntry"
        component={PCSEntry}
        options={{ title: 'PCS Entry' }}
      />

      <Stack.Screen
        name="PCSProduction"
        component={PCSProduction}
        options={{ title: 'PCS Production' }}
      />

      <Stack.Screen
        name="PcsLossEntryStandalone"
        component={PcsLossEntryStandalone}
        options={{ title: 'PCS Loss Entry' }}
      />

      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={({ navigation }) => ({
          title: 'Settings',
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={{ marginLeft: 10 }}>
              <MaterialIcons
                name="arrow-back"
                size={28}
                color={colors.text}
              />
            </TouchableOpacity>
          ),
        })}
      />

    </Stack.Navigator>


  );
}