
import React, {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  View,
  Text,
  ActivityIndicator,
  Alert,
  StyleSheet,
  BackHandler,
} from 'react-native';

import {
  checkAppVersion,
  AppVersionResponse,
} from '../../services/api/AppVersionApi';

import {
  showAppUpdateDialog,
} from '../../components/AppVersion/AppUpdateDialog';

interface AppVersionGateProps {
  children: React.ReactNode;
}

const AppVersionGate: React.FC<AppVersionGateProps> = ({
  children,
}) => {

  const [loading, setLoading] = useState<boolean>(true);
  const [blocked, setBlocked] = useState<boolean>(false);

  const [versionData, setVersionData] =
    useState<AppVersionResponse | null>(null);

  const verifyVersion = useCallback(async (): Promise<void> => {

    setLoading(true);

    try {

      const response: AppVersionResponse =
        await checkAppVersion();

      setVersionData(response);

      if (!response.appActive) {

        setBlocked(true);

        Alert.alert(
          'Application Disabled',
          'Perfex360 is currently disabled.',
          [],
          { cancelable: false },
        );

        return;
      }

      if (response.forceUpdate) {

        setBlocked(true);

        showAppUpdateDialog(response);

        return;
      }

      setBlocked(false);

      if (response.updateAvailable) {
        showAppUpdateDialog(response);
      }

    } catch (error: unknown) {

      setBlocked(true);

      const message =
        error instanceof Error
          ? error.message
          : 'Unable to verify application version';

      Alert.alert(
        'Server Unavailable',
        message,
        [
           {
      text: '× Close',
      style: 'cancel',
    },
          {
            text: 'Retry',
            onPress: () => {
              void verifyVersion();
            },
          },
        ],
        { cancelable: true },
      );

    } finally {
      setLoading(false);
    }

  }, []);

  useEffect(() => {
    void verifyVersion();
  }, [verifyVersion]);

  useEffect(() => {

    if (!blocked) {
      return;
    }

    const subscription =
      BackHandler.addEventListener(
        'hardwareBackPress',
        () => true,
      );

    return () => subscription.remove();

  }, [blocked]);

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" />

        <Text style={styles.message}>
          Checking application version...
        </Text>
      </View>
    );
  }

  if (blocked) {
    return (
      <View style={styles.container}>

        <Text style={styles.title}>
          Perfex360 Update Required
        </Text>

        <Text style={styles.message}>
          Installed Version: {versionData?.installedVersion}
        </Text>

        <Text style={styles.message}>
          Latest Version: {versionData?.latestVersion}
        </Text>

        <Text style={styles.message}>
          Please update the application to continue.
        </Text>

      </View>
    );
  }

  return <>{children}</>;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
  },

  message: {
    fontSize: 15,
    textAlign: 'center',
    marginTop: 8,
  },
});

export default AppVersionGate;
