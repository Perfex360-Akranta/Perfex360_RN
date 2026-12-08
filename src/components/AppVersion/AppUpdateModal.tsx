
import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
} from 'react-native';
import MaterialIcons from '@react-native-vector-icons/material-icons';

interface Props {
  visible: boolean;
  version: string;
  releaseNotes: string;
  mandatory: boolean;
  onClose: () => void;
  onUpdate: () => void;
}

const AppUpdateModal: React.FC<Props> = ({
  visible,
  version,
  releaseNotes,
  mandatory,
  onClose,
  onUpdate,
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <StatusBar backgroundColor="rgba(0,0,0,0.65)" />

      <View style={styles.overlay}>
        <View style={styles.card}>

          {/* Close Button */}
          <TouchableOpacity
            style={styles.closeButton}
            onPress={onClose}
            activeOpacity={0.7}
          >
            <MaterialIcons
              name="close"
              size={24}
              color="#64748B"
            />
          </TouchableOpacity>

          {/* Update Icon */}
          <View style={styles.iconContainer}>
            <MaterialIcons
              name="system-update"
              size={48}
              color="#FFFFFF"
            />
          </View>

          {/* Title */}
          <Text style={styles.title}>
            Update Available
          </Text>

          <Text style={styles.subtitle}>
            A new version of Perfex360 is ready
          </Text>

          {/* Version Badge */}
          <View style={styles.versionBadge}>
            <Text style={styles.versionText}>
              Version {version}
            </Text>
          </View>

          {/* Release Notes */}
          <View style={styles.releaseBox}>
            <Text style={styles.releaseTitle}>
              What's New
            </Text>

            <Text style={styles.releaseNotes}>
              {releaseNotes || 'Performance improvements and bug fixes.'}
            </Text>
          </View>

          {/* Update Button */}
          <TouchableOpacity
            style={styles.updateButton}
            onPress={onUpdate}
            activeOpacity={0.8}
          >
            <MaterialIcons
              name="download"
              size={22}
              color="#FFFFFF"
            />

            <Text style={styles.updateButtonText}>
              UPDATE NOW
            </Text>
          </TouchableOpacity>

          {/* Close / Later */}
          <TouchableOpacity
            style={styles.laterButton}
            onPress={onClose}
            activeOpacity={0.7}
          >
            <Text style={styles.laterText}>
              {mandatory ? 'CLOSE' : 'LATER'}
            </Text>
          </TouchableOpacity>

        </View>
      </View>
    </Modal>
  );
};

export default AppUpdateModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 20, 40, 0.70)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },

  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 30,
    paddingBottom: 20,
    alignItems: 'center',
    elevation: 15,
  },

  closeButton: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },

  iconContainer: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#0054A6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
  },

  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#003366',
    textAlign: 'center',
  },

  subtitle: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 8,
  },

  versionBadge: {
    backgroundColor: '#E8F2FF',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 16,
  },

  versionText: {
    color: '#0054A6',
    fontWeight: '700',
    fontSize: 14,
  },

  releaseBox: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 16,
    marginTop: 20,
    marginBottom: 20,
  },

  releaseTitle: {
    color: '#003366',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 8,
  },

  releaseNotes: {
    color: '#475569',
    fontSize: 14,
    lineHeight: 21,
  },

  updateButton: {
    width: '100%',
    height: 52,
    backgroundColor: '#0054A6',
    borderRadius: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    elevation: 3,
  },

  updateButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },

  laterButton: {
    paddingVertical: 14,
    paddingHorizontal: 20,
  },

  laterText: {
    color: '#64748B',
    fontWeight: '700',
    fontSize: 14,
  },
});
