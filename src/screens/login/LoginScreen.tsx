import React, { useState, useEffect, useRef,useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  ImageBackground,
  StyleSheet,
  Platform,
  StatusBar,
  Alert,
  ActivityIndicator,
} from 'react-native';

import { getUserDetails, login } from '../../services/api/authApi';
import { saveUser } from '../../services/storage/userStorage';
import { saveToken } from '../../services/storage/tokenStorage';
import ServerConfigModal from '../../components/model/ServerConfigModel';
import { useGrid } from '../../context/GridProvider';
import { useFieldAssist } from '../../context/FieldAssistContext';
import { useAppTheme } from '../../theme/ThemeContext';
import MaterialIcons from '@react-native-vector-icons/material-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  BIOMETRIC_FACE_ENABLED,
  BIOMETRIC_FEATURE_ENABLED,
  BIOMETRIC_METHOD_KEY,
  BiometricMethod,
  clearBiometricData,
  isBiometricLoginAvailable,
  isInvalidCredentialsError,
  readBiometricCredentials,
  setActiveBiometricUsername,
} from '../../services/auth/biometricService';

import {
  checkAppVersion,
  AppVersionResponse,
} from '../../services/api/AppVersionApi';

import {
  showAppUpdateDialog,downloadAndInstall
} from '../../components/AppVersion/AppUpdateDialog';

import AppUpdateModal from '../../components/AppVersion/AppUpdateModal';

const LoginScreen = ({ navigation }: any) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
const [showServerModal, setShowServerModal] = useState(false);
  const [showBiometricButton, setShowBiometricButton] = useState(false);
  const [biometricMethod, setBiometricMethod] =
    useState<BiometricMethod | null>(null);
  const [biometricLoading, setBiometricLoading] = useState(false);
  const loginInFlightRef = useRef(false);
const { colors,resolvedMode } = useAppTheme();
const { setCurrentUser, setCurrentRole} = useGrid();
const { closeAssist } = useFieldAssist();

  const isDark = resolvedMode === "dark";


const [versionChecking, setVersionChecking] = useState(true);
const [versionChecked, setVersionChecked] = useState(false);
const [versionAllowed, setVersionAllowed] = useState(false);

const [versionData, setVersionData] = useState<AppVersionResponse | null>(null);
const [showUpdateModal, setShowUpdateModal] = useState(false);

useEffect(() => {
  closeAssist();
}, [closeAssist]);

  useEffect(() => {
    let isMounted = true;

    const checkBiometricAvailability = async () => {
      if (!BIOMETRIC_FEATURE_ENABLED) {
        if (isMounted) {
          setShowBiometricButton(false);
        }
        return;
      }

      const available = await isBiometricLoginAvailable();
      if (!isMounted) {
        return;
      }

      if (available && BIOMETRIC_FACE_ENABLED && Platform.OS === 'android') {
        let storedMethod: string | null = null;
        try {
          storedMethod = await AsyncStorage.getItem(BIOMETRIC_METHOD_KEY);
        } catch {
          storedMethod = null;
        }
        if (!isMounted) {
          return;
        }
        setBiometricMethod(
          storedMethod === 'face'
            ? 'face'
            : storedMethod === 'fingerprint'
            ? 'fingerprint'
            : null,
        );
      } else {
        setBiometricMethod(null);
      }

      setShowBiometricButton(available);
    };

    checkBiometricAvailability();

    return () => {
      isMounted = false;
    };
  }, []);

  const performLogin = async (loginUsername: string, loginPassword: string) => {
    const result = await login({
      username: loginUsername,
      password: loginPassword,
    });

    setActiveBiometricUsername(loginUsername);
    await saveToken(result.token);
    await saveUser(result.user);
    await loadUserDetails(result.user);
    navigation.replace('Home');
  };

  const onLogin = async () => {

    if (loginInFlightRef.current || loading || biometricLoading) {
      return;
    }


     if (versionChecking) {
    Alert.alert(
      'Please Wait',
      'Checking application version...',
    );
    return;
  }

  if (!versionChecked || !versionAllowed) {
    Alert.alert(
      'Login Blocked',
      'Please verify the application version before login.',
    );
    return;
  }

  if (!username || !password) {
    Alert.alert('Please enter Username and Password');
    return;
  }


    loginInFlightRef.current = true;
    setLoading(true);
    try {
      await performLogin(username, password);
    } catch (e: any) {
      Alert.alert(
        'Login Failed',
        e.response?.data?.message || 'Invalid Username or Password',
      );
    } finally {
      loginInFlightRef.current = false;
      setLoading(false);
    }
  };

  const onBiometricLogin = async () => {
    if (loginInFlightRef.current || loading || biometricLoading) {
      return;
    }

    loginInFlightRef.current = true;
    setBiometricLoading(true);
    try {
      const readResult = await readBiometricCredentials();

      if (readResult.status === 'unavailable') {
        setShowBiometricButton(false);
        Alert.alert(
          'Biometrics Unavailable',
          'Device biometrics are unavailable. Please log in manually.',
        );
        return;
      }

      if (readResult.status !== 'ok') {
        if (readResult.status === 'error') {
          Alert.alert(
            'Biometric Login',
            readResult.message ||
              'Biometric authentication failed. Please log in manually.',
          );
        }
        return;
      }

      try {
        await performLogin(readResult.username, readResult.password);
      } catch (e: any) {
        if (isInvalidCredentialsError(e)) {
          await clearBiometricData();
          setShowBiometricButton(false);
          Alert.alert(
            'Login Failed',
            'Stored credentials are invalid. Please log in manually and re-enable biometric login.',
          );
        } else {
          Alert.alert(
            'Login Failed',
            e?.response?.data?.message || e?.message || 'Network Error',
          );
        }
      }
    } finally {
      loginInFlightRef.current = false;
      setBiometricLoading(false);
    }
  };

  const loadUserDetails = async (user:any) => {
     
     console.log('user:', user);
      if (user) {
        console.log('user:', user);
        const result = await getUserDetails(user.userId);
        if(result.user.userKeyId){
          console.log('userid:', result.user.userKeyId);
          setCurrentUser({
              userId: result.user.userKeyId,
              userName: result.user.username,
              loginId: result.user.loginId,
              employeeId: result.user.employeeId,
          });
        }
        if(result.activeRole){
          console.log('role:', result.activeRole);
          setCurrentRole(result.activeRole);
        }
      }
    };


  const useMethodSpecificBiometricLabel =
    BIOMETRIC_FACE_ENABLED &&
    Platform.OS === 'android' &&
    biometricMethod !== null;
  const biometricIconName =
    useMethodSpecificBiometricLabel && biometricMethod === 'face'
      ? 'face'
      : 'fingerprint';
  const biometricButtonLabel = useMethodSpecificBiometricLabel
    ? biometricMethod === 'face'
      ? 'Login with Face Recognition'
      : 'Login with Fingerprint'
    : 'Login with Fingerprint / Face ID';

  const onLogoPress =  () => {
    if(password == 'Akr'){
      setShowServerModal(true);
    }
  };


  const verifyAppVersion = useCallback(async (): Promise<void> => {
  try {
    setVersionChecking(true);
    setVersionChecked(false);
    setVersionAllowed(false);

    const response: AppVersionResponse =
      await checkAppVersion();

    setVersionData(response);

    // Application disabled by server
    if (!response.appActive) {
      Alert.alert(
        'Application Disabled',
        'Perfex360 is currently unavailable.',
        [],
        { cancelable: false },
      );

      return;
    }

    // Mandatory update
    if (response.forceUpdate) {
      // showAppUpdateDialog(response);
       setShowUpdateModal(true);
      return;
    }

    // Optional update popup
    if (response.updateAvailable) {
      // showAppUpdateDialog(response);
       setShowUpdateModal(true);
    }

    // Allow login if app is active and update is not mandatory
    setVersionAllowed(true);

  } catch (error: any) {
    Alert.alert(
      'Server Unavailable',
      error.response?.data?.message ||
        'Unable to verify application version.',
      [
         {
      text: '× Close',
      style: 'cancel',
    },
        {
          text: 'Retry',
          onPress: () => {
            void verifyAppVersion();
          },
        },
      ],
      { cancelable: true },
    );

  } finally {
    setVersionChecking(false);
    setVersionChecked(true);
  }
}, []);

useEffect(() => {
  closeAssist();
  void verifyAppVersion();
}, [closeAssist, verifyAppVersion]);

  return (
    <View style={[styles.container,{ backgroundColor: colors.background } ]}>
      <StatusBar  barStyle={isDark ? 'light-content' : 'dark-content'}  backgroundColor={colors.background} />

      {/* <ImageBackground
        source={require('../../assets/itc09.jpg')}
        resizeMode="cover"
        style={styles.background} blurRadius={1} > */}

        <View style={[styles.overlay,{ backgroundColor: colors.background }]}>

<TouchableOpacity activeOpacity={1} onPress={onLogoPress}>
          <Image
            source={require('../../assets/perfex-logo.png')}
            style={styles.logo}
            
          />
</TouchableOpacity>
          <Text style={[styles.heading, { color: colors.text }]}>
            Enable <Text style={{color:'#ff8c00'}}>Excellence</Text>
          </Text>

          <Text style={[styles.subHeading,{ color: colors.textSecondary }]}>
            Integrated. Intelligent. Impactful.
          </Text>

          <View style={[
    styles.card,
    { backgroundColor: colors.surface },
  ]}>

<ServerConfigModal
  visible={showServerModal}
  onClose={() => setShowServerModal(false)}
/>
<AppUpdateModal
  visible={showUpdateModal}
  version={versionData?.latestVersion || ''}
  releaseNotes={versionData?.releaseNotes || ''}
  mandatory={versionData?.forceUpdate || false}
  onClose={() => setShowUpdateModal(false)}
  onUpdate={() => {
    if (versionData) {
      void downloadAndInstall(versionData);
    }
  }}
/>

            <Text style={[
    styles.cardTitle,
    { color: colors.primary },
  ]}>
              Login to Perfex
            </Text>

            <TextInput
              placeholder="Username"
              placeholderTextColor={colors.textSecondary}
              value={username}
              onChangeText={setUsername}
              style={[
    styles.input,
    {
      color: colors.text,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },]}
              autoCapitalize="none"
            />

            <TextInput
              placeholder="Password"
              placeholderTextColor={colors.textSecondary}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              style={[
    styles.input,
    {
      color: colors.text,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
  ]}
            />

            {/* <TouchableOpacity
              style={styles.loginButton}
              onPress={onLogin}
              disabled={loading || biometricLoading}>

              {loading ? (
                <ActivityIndicator color="#fff"/>
              ) : (
                <Text style={styles.loginText}>LOGIN</Text>
              )}

            </TouchableOpacity> */}
            <TouchableOpacity
  style={[
    styles.loginButton,
    {
      opacity:
        loading || versionChecking || !versionAllowed
          ? 0.5
          : 1,
    },
  ]}
  disabled={
    loading ||
    versionChecking ||
    !versionAllowed
  }
  onPress={onLogin}
>
  {loading || versionChecking ? (
    <ActivityIndicator color="#fff" />
  ) : (
    <Text style={styles.loginText}>LOGIN</Text>
  )}
</TouchableOpacity>
<Text
  style={{
    textAlign: 'center',
    marginTop: 10,
    fontSize: 12,
    color: versionAllowed ? '#008000' : '#D32F2F',
  }}
>
  {versionChecking
    ? 'Checking application version...'
    : versionAllowed
      ? `Version ${versionData?.installedVersion} verified`
      :<TouchableOpacity onPress={() => setShowUpdateModal(true)}>
              <Text style={[styles.forgot,{color: versionAllowed ? '#008000' : '#D32F2F',}]}>
               Application update required, Update?
              </Text>
            </TouchableOpacity> }
</Text>

            {BIOMETRIC_FEATURE_ENABLED && showBiometricButton ? (
              <TouchableOpacity
                style={[styles.biometricButton, { borderColor: colors.primary }]}
                onPress={onBiometricLogin}
                disabled={loading || biometricLoading}
                testID="biometric-login-button">
                {biometricLoading ? (
                  <ActivityIndicator color={colors.primary} />
                ) : (
                  <View style={styles.biometricContent}>
                    <MaterialIcons
                      name={biometricIconName}
                      size={20}
                      color={colors.primary}
                    />
                    <Text
                      style={[styles.biometricText, { color: colors.primary }]}>
                      {biometricButtonLabel}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity>
              <Text style={styles.forgot}>
                Forgot Password?
              </Text>
            </TouchableOpacity>

          </View>

          {/* <Text style={styles.footer}>
            © 2026 ITC Limited
          </Text> */}

        </View>
        
        <View style={styles.footerdeveloped}>
  <Text style={[styles.footerText, { color: colors.text }]}>Developed by</Text>
<View style={styles.developerContainer}>
  <Image
    source={require('../../assets/akranta-logo.png')}
    style={styles.developerLogo}
  />
  </View>
</View>

      {/* </ImageBackground> */}

    </View>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({

  container:{
    flex:1
  },

  // background:{
  //   flex:1
  // },

  overlay:{
    flex:1,
    // backgroundColor:'rgba(0,0,0,0.35)',
    justifyContent:'center',
    alignItems:'center',
    padding:20
  },

  logo:{
    width:350,
    height:100,
    resizeMode:'contain',
    marginBottom:10
  },

  heading:{
    fontSize:30,
    color:'#fff',
    fontWeight:'700'
  },

  subHeading:{
    color:'#fff',
    marginBottom:30,
    fontSize:15
  },

  card:{
    width:'100%',
    backgroundColor:'#fff',
    borderRadius:20,
    padding:25,
    elevation:8
  },

  cardTitle:{
    fontSize:26,
    fontWeight:'700',
    color:'#003366',
    marginBottom:20,
    textAlign:'center'
  },

  input:{
    borderWidth:1,
    borderColor:'#ddd',
    borderRadius:12,
    paddingHorizontal:15,
    height:50,
    marginBottom:15
  },

  loginButton:{
    height:50,
    backgroundColor:'#0054A6',
    borderRadius:12,
    justifyContent:'center',
    alignItems:'center',
    marginTop:5
  },

  loginText:{
    color:'#fff',
    fontWeight:'700',
    fontSize:17
  },

  biometricButton:{
    height:48,
    borderRadius:12,
    borderWidth:1,
    justifyContent:'center',
    alignItems:'center',
    marginTop:12
  },

  biometricContent:{
    flexDirection:'row',
    alignItems:'center',
    gap:8
  },

  biometricText:{
    fontWeight:'600',
    fontSize:15
  },

  forgot:{
    color:'#0054A6',
    marginTop:20,
    textAlign:'center'
  },

  footer:{
    color:'#fff',
    marginTop:30
  },

  footerdeveloped: {
  position: 'absolute',
  bottom: 10,
  alignSelf: 'center',
  alignItems: 'center',
  justifyContent: 'center',
},

footerText: {
  color: '#FFFFFF',
  fontSize: 13,
  
},

developerContainer: {
  alignItems: 'center',
  justifyContent: 'center',
  //marginVertical: 15,
 // backgroundColor: '#FFFFFF',
  borderRadius: 10,
  padding: 1,
  alignSelf: 'center',
},

developerLogo: {
  width: 120,
  height: 35,
  resizeMode: 'contain',
  marginTop: 5,
  opacity: 1,
  tintColor: undefined,
},

});