import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Platform,
  StatusBar,
  Alert,
  ActivityIndicator,
  Animated,
  Easing,
} from "react-native";

import { getUserDetails, login } from "../../services/api/authApi";
import { saveUser } from "../../services/storage/userStorage";
import { saveToken } from "../../services/storage/tokenStorage";
import ServerConfigModal from "../../components/model/ServerConfigModel";
import { useGrid } from "../../context/GridProvider";
import { useFieldAssist } from "../../context/FieldAssistContext";
import { useAppTheme } from "../../theme/ThemeContext";
import MaterialIcons from "@react-native-vector-icons/material-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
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
} from "../../services/auth/biometricService";

import {
  checkAppVersion,
  AppVersionResponse,
} from "../../services/api/AppVersionApi";

import {
  showAppUpdateDialog,
  downloadAndInstall,
} from "../../components/AppVersion/AppUpdateDialog";

import AppUpdateModal from "../../components/AppVersion/AppUpdateModal";

/* ------------------------------------------------------------------ */
/*  Clay palettes: pastel mint (light) / matte charcoal-teal (dark)    */
/* ------------------------------------------------------------------ */
const PALETTES = {
  light: {
    bg: "#DFF4F3",
    card: "#EFFBFA",
    shadow: "#5AA5A5",
    shadowOpacity: 0.4,
    hi: "rgba(255,255,255,0.95)",
    lo: "rgba(90,165,165,0.28)",
    hiShadow: "#FFFFFF",
    hiShadowOpacity: 0.95,
    btn: "#4DB6B3",
    accent: "#1F8A87",
    ink: "#1F4547",
    sub: "#5E8B8C",
    placeholder: "#7FA7A8",
    sphere: ["#A0E7E5", "#B4F8C8", "#FBE7C6"],
    sphereHi: "rgba(255,255,255,0.7)",
    sphereLo: "rgba(60,140,140,0.25)",
    sphereOpacity: 1,
    footer: "#5E8B8C",
  },
  dark: {
    bg: "#141B1D",
    card: "#1F292B",
    shadow: "#000000",
    shadowOpacity: 0.65,
    hi: "rgba(255,255,255,0.08)",
    lo: "rgba(0,0,0,0.45)",
    hiShadow: "#FFFFFF",
    hiShadowOpacity: 0.05,
    btn: "#3FA9A6",
    accent: "#6FD0CD",
    ink: "#E8F4F4",
    sub: "#8FB0B3",
    placeholder: "#78959A",
    sphere: ["#1F4A4C", "#2A4A38", "#4A4030"],
    sphereHi: "rgba(255,255,255,0.08)",
    sphereLo: "rgba(0,0,0,0.35)",
    sphereOpacity: 0.9,
    footer: "#8FB0B3",
  },
};
type Palette = typeof PALETTES.light;

/* ------------------------------------------------------------------ */
/*  Clay helpers (pure React Native views, no external libs)           */
/* ------------------------------------------------------------------ */

// Light edge on one side, dark on the other: fakes the clay bevel / inset.
const Rim = ({
  radius,
  width = 3,
  hi,
  lo,
  inset = false,
}: {
  radius: number;
  width?: number;
  hi: string;
  lo: string;
  inset?: boolean;
}) => (
  <View
    pointerEvents="none"
    style={{
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      borderRadius: radius,
      borderWidth: width,
      borderTopColor: inset ? lo : hi,
      borderLeftColor: inset ? lo : hi,
      borderBottomColor: inset ? hi : lo,
      borderRightColor: inset ? hi : lo,
    }}
  />
);

// Raised clay surface: dark drop shadow bottom-right, light glow top-left (iOS).
const Clay = ({
  p,
  radius,
  depth = 1,
  style,
  children,
  color,
}: {
  p: Palette;
  radius: number;
  depth?: number;
  style?: any;
  children?: React.ReactNode;
  color?: string;
}) => (
  <View
    style={[
      {
        borderRadius: radius,
        backgroundColor: color || p.card,
        shadowColor: p.hiShadow,
        shadowOpacity: p.hiShadowOpacity,
        shadowRadius: 10 * depth,
        shadowOffset: { width: -5 * depth, height: -5 * depth },
      },
      style,
    ]}
  >
    <View
      style={{
        borderRadius: radius,
        backgroundColor: color || p.card,
        shadowColor: p.shadow,
        shadowOpacity: p.shadowOpacity,
        shadowRadius: 14 * depth,
        shadowOffset: { width: 6 * depth, height: 8 * depth },
        elevation: 10 * depth,
      }}
    >
      {children}
      <Rim radius={radius} width={Math.max(2, 3 * depth)} hi={p.hi} lo={p.lo} />
    </View>
  </View>
);

// Floating clay sphere for the background
const Sphere = ({
  size,
  color,
  p,
  style,
  duration = 6500,
  travel = 16,
}: {
  size: number;
  color: string;
  p: Palette;
  style: any;
  duration?: number;
  travel?: number;
}) => {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, {
          toValue: 1,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(anim, {
          toValue: 0,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [anim, duration]);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [-travel, travel],
  });
  const bevel = Math.max(4, size * 0.07);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          opacity: p.sphereOpacity,
          shadowColor: p.shadow,
          shadowOpacity: p.shadowOpacity * 0.8,
          shadowRadius: size * 0.12,
          shadowOffset: { width: size * 0.06, height: size * 0.08 },
          elevation: 6,
          transform: [{ translateY }],
        },
        style,
      ]}
    >
      <Rim radius={size / 2} width={bevel} hi={p.sphereHi} lo={p.sphereLo} />
    </Animated.View>
  );
};

/* ------------------------------------------------------------------ */
/*  Screen                                                             */
/* ------------------------------------------------------------------ */
const LoginScreen = ({ navigation }: any) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showServerModal, setShowServerModal] = useState(false);
  const [showBiometricButton, setShowBiometricButton] = useState(false);
  const [biometricMethod, setBiometricMethod] =
    useState<BiometricMethod | null>(null);
  const [biometricLoading, setBiometricLoading] = useState(false);
  const loginInFlightRef = useRef(false);
  const { resolvedMode } = useAppTheme();
  const { setCurrentUser, setCurrentRole } = useGrid();
  const { closeAssist } = useFieldAssist();
  const { colors } = useAppTheme();

  const [versionChecking, setVersionChecking] = useState(true);
  const [versionChecked, setVersionChecked] = useState(false);
  const [versionAllowed, setVersionAllowed] = useState(false);

  const [versionData, setVersionData] = useState<AppVersionResponse | null>(
    null,
  );
  const [showUpdateModal, setShowUpdateModal] = useState(false);

  useEffect(() => {
    closeAssist();
  }, [closeAssist]);
  const isDark = resolvedMode === "dark";
  const p: Palette = isDark ? PALETTES.dark : PALETTES.light;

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

      if (available && BIOMETRIC_FACE_ENABLED && Platform.OS === "android") {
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
          storedMethod === "face"
            ? "face"
            : storedMethod === "fingerprint"
              ? "fingerprint"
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
    navigation.replace("Home");
  };

  const onLogin = async () => {
    if (loginInFlightRef.current || loading || biometricLoading) {
      return;
    }

    if (versionChecking) {
      Alert.alert("Please Wait", "Checking application version...");
      return;
    }

    if (!versionChecked || !versionAllowed) {
      Alert.alert(
        "Login Blocked",
        "Please verify the application version before login.",
      );
      return;
    }

    if (!username || !password) {
      Alert.alert("Please enter Username and Password");
      return;
    }

    loginInFlightRef.current = true;
    setLoading(true);
    try {
      await performLogin(username, password);
    } catch (e: any) {
      Alert.alert(
        "Login Failed",
        e.response?.data?.message || "Invalid Username or Password",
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

      if (readResult.status === "unavailable") {
        setShowBiometricButton(false);
        Alert.alert(
          "Biometrics Unavailable",
          "Device biometrics are unavailable. Please log in manually.",
        );
        return;
      }

      if (readResult.status !== "ok") {
        if (readResult.status === "error") {
          Alert.alert(
            "Biometric Login",
            readResult.message ||
              "Biometric authentication failed. Please log in manually.",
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
            "Login Failed",
            "Stored credentials are invalid. Please log in manually and re-enable biometric login.",
          );
        } else {
          Alert.alert(
            "Login Failed",
            e?.response?.data?.message || e?.message || "Network Error",
          );
        }
      }
    } finally {
      loginInFlightRef.current = false;
      setBiometricLoading(false);
    }
  };

  const loadUserDetails = async (user: any) => {
    console.log("user:", user);
    if (user) {
      console.log("user:", user);
      const result = await getUserDetails(user.userId);
      if (result.user.userKeyId) {
        console.log("userid:", result.user.userKeyId);
        setCurrentUser({
          userId: result.user.userKeyId,
          userName: result.user.username,
          loginId: result.user.loginId,
          employeeId: result.user.employeeId,
        });
      }
      if (result.activeRole) {
        console.log("role:", result.activeRole);
        setCurrentRole(result.activeRole);
      }
    }
  };

  const useMethodSpecificBiometricLabel =
    BIOMETRIC_FACE_ENABLED &&
    Platform.OS === "android" &&
    biometricMethod !== null;
  const biometricIconName =
    useMethodSpecificBiometricLabel && biometricMethod === "face"
      ? "face"
      : "fingerprint";
  const biometricButtonLabel = useMethodSpecificBiometricLabel
    ? biometricMethod === "face"
      ? "Login with Face Recognition"
      : "Login with Fingerprint"
    : "Login with Fingerprint / Face ID";

  const onLogoPress = () => {
    if (password == "Akr") {
      setShowServerModal(true);
    }
  };

  const verifyAppVersion = useCallback(async (): Promise<void> => {
    try {
      setVersionChecking(true);
      setVersionChecked(false);
      setVersionAllowed(false);

      const response: AppVersionResponse = await checkAppVersion();

      setVersionData(response);

      // Application disabled by server
      if (!response.appActive) {
        Alert.alert(
          "Application Disabled",
          "Perfex360 is currently unavailable.",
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
        "Server Unavailable",
        error.response?.data?.message ||
          "Unable to verify application version.",
        [
          {
            text: "× Close",
            style: "cancel",
          },
          {
            text: "Retry",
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
  const logoSource = require("../../assets/perfex-logo.png");

  return (
    <View style={[styles.container, { backgroundColor: p.bg }]}>
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        backgroundColor="transparent"
        translucent
      />

      {/* ---------- Clay spheres background ---------- */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Sphere
          size={190}
          color={p.sphere[0]}
          p={p}
          style={{ top: -60, left: -60 }}
        />
        <Sphere
          size={110}
          color={p.sphere[1]}
          p={p}
          style={{ top: "40%", right: -40 }}
          duration={5200}
          travel={20}
        />
        <Sphere
          size={170}
          color={p.sphere[2]}
          p={p}
          style={{ bottom: -50, left: -50 }}
          duration={7500}
        />
      </View>

      <View style={styles.overlay}>
        {/* ---------- Real Perfex logo, no plate, no tint ---------- */}
        <TouchableOpacity activeOpacity={1} onPress={onLogoPress}>
          <Image source={logoSource} style={styles.logo} />
        </TouchableOpacity>

        <Text style={[styles.heading, { color: p.ink }]}>
          Enable <Text style={{ color: "#ff8c00" }}>Excellence</Text>
        </Text>

        <Text style={[styles.subHeading, { color: p.sub }]}>
          Integrated. Intelligent. Impactful.
        </Text>

        {/* ---------- Clay login card ---------- */}
        <Clay p={p} radius={32} style={styles.cardWrap}>
          <View style={styles.card}>
            <ServerConfigModal
              visible={showServerModal}
              onClose={() => setShowServerModal(false)}
            />

            <ServerConfigModal
              visible={showServerModal}
              onClose={() => setShowServerModal(false)}
            />
            <AppUpdateModal
              visible={showUpdateModal}
              version={versionData?.latestVersion || ""}
              releaseNotes={versionData?.releaseNotes || ""}
              mandatory={versionData?.forceUpdate || false}
              onClose={() => setShowUpdateModal(false)}
              onUpdate={() => {
                if (versionData) {
                  void downloadAndInstall(versionData);
                }
              }}
            />

            <Text style={[styles.cardTitle, { color: colors.primary }]}>
              Login to Perfex
            </Text>

            <Clay p={p} radius={18} depth={0.45} style={styles.fieldWrap}>
              <View style={styles.field}>
                <MaterialIcons name="person" size={20} color={p.accent} />
                <TextInput
                  placeholder="Username"
                  placeholderTextColor={p.placeholder}
                  value={username}
                  onChangeText={setUsername}
                  style={[styles.input, { color: p.ink }]}
                  autoCapitalize="none"
                />
              </View>
            </Clay>

            <Clay p={p} radius={18} depth={0.45} style={styles.fieldWrap}>
              <View style={styles.field}>
                <MaterialIcons name="lock" size={20} color={p.accent} />
                <TextInput
                  placeholder="Password"
                  placeholderTextColor={p.placeholder}
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                  style={[styles.input, { color: p.ink }]}
                />
              </View>
            </Clay>

            {/* <TouchableOpacity
              style={styles.loginButton}
              onPress={onLogin}
              activeOpacity={0.85}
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
                    loading || versionChecking || !versionAllowed ? 0.5 : 1,
                },
              ]}
              disabled={loading || versionChecking || !versionAllowed}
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
                textAlign: "center",
                marginTop: 10,
                fontSize: 12,
                color: versionAllowed ? "#008000" : "#D32F2F",
              }}
            >
              {versionChecking ? (
                "Checking application version..."
              ) : versionAllowed ? (
                `Version ${versionData?.installedVersion} verified`
              ) : (
                <TouchableOpacity onPress={() => setShowUpdateModal(true)}>
                  <Text
                    style={[
                      styles.forgot,
                      { color: versionAllowed ? "#008000" : "#D32F2F" },
                    ]}
                  >
                    Application update required, Update?
                  </Text>
                </TouchableOpacity>
              )}
            </Text>

            {BIOMETRIC_FEATURE_ENABLED && showBiometricButton ? (
              <TouchableOpacity
                onPress={onBiometricLogin}
                disabled={loading || biometricLoading}
                testID="biometric-login-button"
              >
                <Clay p={p} radius={24} depth={0.5} style={styles.bioWrap}>
                  <View style={styles.biometricButton}>
                    {biometricLoading ? (
                      <ActivityIndicator color={p.accent} />
                    ) : (
                      <View style={styles.biometricContent}>
                        <MaterialIcons
                          name={biometricIconName}
                          size={20}
                          color={p.accent}
                        />
                        <Text
                          style={[styles.biometricText, { color: p.accent }]}
                        >
                          {biometricButtonLabel}
                        </Text>
                      </View>
                    )}
                  </View>
                </Clay>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity>
              <Text style={[styles.forgot, { color: p.accent }]}>
                Forgot Password?
              </Text>
            </TouchableOpacity>
          </View>
        </Clay>
      </View>

      <View style={styles.footerdeveloped}>
        <Text style={[styles.footerText, { color: p.footer }]}>
          Developed by
        </Text>
        <View style={styles.developerContainer}>
          <Image
            source={require("../../assets/akranta-logo.png")}
            style={styles.developerLogo}
          />
        </View>
      </View>
    </View>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: "hidden",
  },

  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },

  logo: {
    width: 300,
    height: 90,
    resizeMode: "contain",
    marginBottom: 14,
  },

  heading: {
    fontSize: 30,
    fontWeight: "700",
  },

  subHeading: {
    marginBottom: 24,
    fontSize: 15,
    letterSpacing: 0.6,
  },

  cardWrap: {
    width: "100%",
  },
  card: {
    padding: 25,
  },

  cardTitle: {
    fontSize: 26,
    fontWeight: "700",
    marginBottom: 20,
    textAlign: "center",
  },

  fieldWrap: {
    marginBottom: 16,
  },
  field: {
    flexDirection: "row",
    alignItems: "center",
    height: 52,
    paddingHorizontal: 16,
  },
  input: {
    flex: 1,
    height: "100%",
    marginLeft: 10,
  },

  loginWrap: {
    marginTop: 4,
  },
  loginButton: {
    height: 52,
    justifyContent: "center",
    alignItems: "center",
  },
  loginRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  loginText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 17,
    letterSpacing: 1,
  },
  arrowCircle: {
    position: "absolute",
    right: 8,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },

  bioWrap: {
    marginTop: 18,
  },
  biometricButton: {
    height: 48,
    justifyContent: "center",
    alignItems: "center",
  },
  biometricContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  biometricText: {
    fontWeight: "600",
    fontSize: 15,
  },

  forgot: {
    marginTop: 20,
    textAlign: "center",
    fontWeight: "500",
  },

  footerdeveloped: {
    position: "absolute",
    bottom: 10,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
  },
  footerText: {
    fontSize: 13,
  },
  developerContainer: {
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  developerLogo: {
    width: 120,
    height: 35,
    resizeMode: "contain",
    marginTop: 5,
    opacity: 1,
  },
});
