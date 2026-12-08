
import DeviceInfo from 'react-native-device-info';
import { authGet } from '../axiosService';

export interface AppVersionResponse {
  appName: string;
  platform: string;
  latestVersion: string;
  minimumVersion: string;
  latestBuildNumber: number;
  installedVersion: string;
  updateAvailable: boolean;
  forceUpdate: boolean;
  appActive: boolean;
  releaseNotes: string;
  apkUrl: string;
  apkSha256: string;
  apkSize: number;
}

export interface AppVersionCheckParams {
  appName: string;
  platform: 'ANDROID' | 'IOS';
  version: string;
  buildNumber: number;
}

export const checkAppVersion =
  async (): Promise<AppVersionResponse> => {

    const version: string = DeviceInfo.getVersion();

    const buildNumber: number =
      Number(DeviceInfo.getBuildNumber());

    const params: AppVersionCheckParams = {
      appName: 'Perfex360',
      platform: 'ANDROID',
      version,
      buildNumber,
    };

    const response: AppVersionResponse =
      await authGet(
        'auth/app-version/check',
        params,
      );

    return response;
  };
