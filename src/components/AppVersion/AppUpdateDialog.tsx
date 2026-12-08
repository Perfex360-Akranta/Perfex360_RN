
import React from 'react';

import {
  Alert,
  Linking,
  Platform,
} from 'react-native';

import RNBlobUtil from 'react-native-blob-util';

import { AppVersionResponse } from '../../services/api/AppVersionApi';


export const showAppUpdateDialog = (
  versionData: AppVersionResponse,
): void => {

  if (!versionData.appActive) {
    Alert.alert(
      'Application Disabled',
      'Perfex360 is currently unavailable.',
      [],
      { cancelable: false },
    );

    return;
  }

  if (!versionData.updateAvailable) {
    return;
  }

  Alert.alert(
    'New Version Available',
    `Version ${versionData.latestVersion}\n\n${versionData.releaseNotes}`,
    [
      ...(versionData.forceUpdate
        ? []
        : [
            {
              text: 'Later',
              style: 'cancel' as const,
            },
          ]),
      {
        text: 'Update Now',
        onPress: () => {
          void downloadAndInstall(versionData);
        },
      },
    ],
    {
      cancelable: !versionData.forceUpdate,
    },
  );
};

export const downloadAndInstall = async (
  versionData: AppVersionResponse,
): Promise<void> => {

  try {

    if (Platform.OS !== 'android') {
      Alert.alert(
        'Unsupported Platform',
        'This APK installation is available only for Android.',
      );

      return;
    }

    const downloadUrl = versionData.apkUrl;

    const filePath =
      `${RNBlobUtil.fs.dirs.DownloadDir}/Perfex360.apk`;

    const result = await RNBlobUtil.config({
      path: filePath,
      addAndroidDownloads: {
        useDownloadManager: false,
        notification: true,
        title: 'Perfex360 Update',
        description: 'Downloading latest application',
        mime: 'application/vnd.android.package-archive',
      },
    }).fetch('GET', downloadUrl);

    const status = result.info().status;

    if (status !== 200) {
      throw new Error('APK download failed');
    }

    const downloadedPath = result.path();

    await RNBlobUtil.android.actionViewIntent(
      downloadedPath,
      'application/vnd.android.package-archive',
    );

  } catch (error: unknown) {

    const message =
      error instanceof Error
        ? error.message
        : 'Unable to download the update';

    Alert.alert(
      'Update Failed',
      message,
    );
  }
};
