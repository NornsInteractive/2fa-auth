import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  Modal,
  ScrollView,
  Platform,
  Linking,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/useAuthStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useTokenStore } from '../../store/useTokenStore';
import { getColorPalette, THEME_COLOR_OPTIONS } from '../../theme/colors';
import { APP_VERSION_NAME } from '../../utils/updateChecker';
import { t } from '../../utils/i18n';
import { Icon } from './Icon';
import { GitHubIcon } from './GitHubIcon';
import { ApkDownloadModal } from './ApkDownloadModal';

interface FortressHeaderProps {
  onOpenAddModal?: () => void;
  onOpenImportExport?: () => void;
}

export const FortressHeader: React.FC<FortressHeaderProps> = ({ onOpenAddModal, onOpenImportExport }) => {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const user = useAuthStore((s) => s.user);
  const lockVault = useAuthStore((s) => s.lockVault);
  const searchQuery = useTokenStore((s) => s.searchQuery);
  const setSearchQuery = useTokenStore((s) => s.setSearchQuery);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const setThemeMode = useSettingsStore((s) => s.setThemeMode);
  const themeColor = useSettingsStore((s) => s.themeColor);
  const setThemeColor = useSettingsStore((s) => s.setThemeColor);
  const language = useSettingsStore((s) => s.language);
  const setLanguage = useSettingsStore((s) => s.setLanguage);

  const [colorPickerVisible, setColorPickerVisible] = useState(false);
  const [apkModalVisible, setApkModalVisible] = useState(false);
  const [remoteApkUrl, setRemoteApkUrl] = useState<string>(
    (process.env.EXPO_PUBLIC_APK_DOWNLOAD_URL || process.env.EXPO_PUBLIC_APK_URL || '').trim()
  );

  useEffect(() => {
    if (Platform.OS === 'web' && !remoteApkUrl) {
      fetch('/api/config')
        .then((r) => r.json())
        .then((res: any) => {
          if (res?.data?.apkDownloadUrl) {
            setRemoteApkUrl(res.data.apkDownloadUrl.trim());
          }
        })
        .catch(() => {});
    }
  }, [remoteApkUrl]);

  const isDark = themeMode === 'dark';
  const palette = getColorPalette(themeColor, isDark);

  const toggleThemeMode = () => {
    setThemeMode(isDark ? 'light' : 'dark');
  };

  const toggleLanguage = () => {
    setLanguage(language === 'zh' ? 'en' : 'zh');
  };

  const isRefreshing = useTokenStore((s) => s.isRefreshing);
  const refreshTokens = useTokenStore((s) => s.refreshTokens);

  return (
    <View style={[styles.headerContainer, { backgroundColor: palette.surface, borderColor: palette.surfaceVariant }]}>
      {/* Mobile & Desktop Brand Top Row */}
      <View style={styles.topRow}>
        <View style={styles.brandGroup}>
          <View style={[styles.shieldIconWrapper, { backgroundColor: palette.primaryContainer }]}>
            <Icon name="shield_lock" size={20} color="#ffffff" fill />
          </View>
          <Text style={[styles.brandTitle, { color: palette.primary }]}>
            {t('appName', language)}
          </Text>
        </View>

        {/* Action Controls */}
        <View style={styles.headerControls}>
          {/* Theme Color Picker Button */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setColorPickerVisible(true)}
            style={[styles.iconButton, { backgroundColor: palette.surfaceContainerLow }]}
            accessibilityLabel="Switch Theme Color"
          >
            <View style={[styles.colorDot, { backgroundColor: palette.primary }]} />
          </TouchableOpacity>

          {/* Theme Mode Toggle (Light/Dark) */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={toggleThemeMode}
            style={[styles.iconButton, { backgroundColor: palette.surfaceContainerLow }]}
            accessibilityLabel="Toggle Light/Dark"
          >
            <Icon
              name={isDark ? 'light_mode' : 'dark_mode'}
              size={18}
              color={palette.onSurfaceVariant}
            />
          </TouchableOpacity>

          {/* Language Switcher */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={toggleLanguage}
            style={[styles.iconButton, { backgroundColor: palette.surfaceContainerLow }]}
            accessibilityLabel="Switch Language"
          >
            <Text style={[styles.langText, { color: palette.primary }]}>
              {language === 'zh' ? 'EN' : '中'}
            </Text>
          </TouchableOpacity>

          {/* Web APK Download Button (Only displayed if remoteApkUrl is configured) */}
          {Platform.OS === 'web' && !!remoteApkUrl && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setApkModalVisible(true)}
              style={[
                styles.iconButton,
                {
                  backgroundColor: palette.primaryContainer,
                  flexDirection: 'row',
                  paddingHorizontal: 10,
                  width: 'auto',
                  gap: 6,
                },
              ]}
              accessibilityLabel="Download Android APK"
            >
              <Icon name="android" size={16} color="#ffffff" fill />
              <Text style={{ color: '#ffffff', fontSize: 12, fontWeight: '700' }}>
                {language === 'zh' ? '下载 APK' : 'APK'}
              </Text>
            </TouchableOpacity>
          )}

          {/* GitHub Link */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              const url = 'https://github.com/NornsInteractive/2fa-auth';
              if (Platform.OS === 'web' && typeof window !== 'undefined') {
                window.open(url, '_blank');
              } else {
                Linking.openURL(url);
              }
            }}
            style={[styles.iconButton, { backgroundColor: palette.surfaceContainerLow }]}
            accessibilityLabel="GitHub Repository"
          >
            <GitHubIcon size={18} color={palette.onSurfaceVariant} />
          </TouchableOpacity>

          {/* Lock Vault Button */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={lockVault}
            style={[styles.iconButton, { backgroundColor: palette.surfaceContainerLow }]}
            accessibilityLabel={t('navLockVault', language)}
          >
            <Icon name="lock" size={18} color={palette.onSurfaceVariant} />
          </TouchableOpacity>

          {/* User Avatar */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => router.push('/settings')}
            style={styles.avatarWrapper}
          >
            <Image
              source={{
                uri:
                  user?.avatarUrl ||
                  `https://api.dicebear.com/7.x/identicon/png?seed=${encodeURIComponent(user?.email || 'default')}`,
              }}
              style={styles.avatarImage}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Responsive Search & Action Buttons Layout */}
      {isDesktop ? (
        /* Desktop: Search Bar on Left (flex: 1), Action buttons on Right */
        <View style={styles.desktopActionBarRow}>
          <View
            style={[
              styles.desktopSearchContainer,
              {
                backgroundColor: palette.surfaceContainer,
                borderColor: palette.outlineVariant,
              },
            ]}
          >
            <Icon name="search" size={20} color={palette.onSurfaceVariant} style={styles.searchIcon} />
            <TextInput
              style={[styles.desktopSearchInput, { color: palette.onSurface }]}
              placeholder={t('searchPlaceholder', language)}
              placeholderTextColor={palette.onSurfaceVariant}
              value={searchQuery}
              onChangeText={setSearchQuery}
              clearButtonMode="while-editing"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearchQuery('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={{ padding: 4 }}
              >
                <Icon name="close" size={18} color={palette.onSurfaceVariant} />
              </TouchableOpacity>
            )}
          </View>

          {/* Desktop Action Buttons Group */}
          <View style={styles.desktopButtonsGroup}>
            {/* Refresh List Button */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={refreshTokens}
              disabled={isRefreshing}
              style={[
                styles.desktopActionBtn,
                {
                  backgroundColor: palette.secondaryContainer,
                  borderColor: palette.outlineVariant,
                },
              ]}
            >
              {isRefreshing ? (
                <ActivityIndicator size="small" color={palette.onSecondaryContainer} />
              ) : (
                <Icon name="refresh" size={16} color={palette.onSecondaryContainer} />
              )}
              <Text style={[styles.desktopActionBtnText, { color: palette.onSecondaryContainer }]}>
                {language === 'zh' ? '刷新列表' : 'Refresh List'}
              </Text>
            </TouchableOpacity>

            {/* Import & Export Button */}
            {onOpenImportExport && (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={onOpenImportExport}
                style={[
                  styles.desktopActionBtn,
                  {
                    backgroundColor: palette.surfaceContainerLow,
                    borderColor: palette.outlineVariant,
                  },
                ]}
              >
                <Icon name="import_export" size={16} color={palette.onSurface} />
                <Text style={[styles.desktopActionBtnText, { color: palette.onSurface }]}>
                  {language === 'zh' ? '导入/导出' : 'Backup'}
                </Text>
              </TouchableOpacity>
            )}

            {/* Add Token Button */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={onOpenAddModal}
              style={[styles.desktopAddTokenBtn, { backgroundColor: palette.primary }]}
            >
              <Icon name="add" size={18} color="#ffffff" />
              <Text style={styles.desktopAddTokenBtnText}>
                {language === 'zh' ? '新增密钥' : 'Add Token'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        /* Mobile: Top Row Action Buttons, Bottom Row Full-Width Search Bar */
        <View style={styles.mobileSection}>
          {/* Row 1: Action Buttons (刷新列表 / 导入导出 / 新增密钥) */}
          <View style={styles.mobileButtonsRow}>
            {/* Refresh List Button */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={refreshTokens}
              disabled={isRefreshing}
              style={[
                styles.mobileActionBtn,
                {
                  backgroundColor: palette.secondaryContainer,
                  borderColor: palette.outlineVariant,
                },
              ]}
            >
              {isRefreshing ? (
                <ActivityIndicator size="small" color={palette.onSecondaryContainer} />
              ) : (
                <Icon name="refresh" size={15} color={palette.onSecondaryContainer} />
              )}
              <Text
                numberOfLines={1}
                style={[styles.mobileActionBtnText, { color: palette.onSecondaryContainer }]}
              >
                {language === 'zh' ? '刷新列表' : 'Refresh'}
              </Text>
            </TouchableOpacity>

            {/* Import & Export Button */}
            {onOpenImportExport && (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={onOpenImportExport}
                style={[
                  styles.mobileActionBtn,
                  {
                    backgroundColor: palette.surfaceContainerLow,
                    borderColor: palette.outlineVariant,
                  },
                ]}
              >
                <Icon name="import_export" size={15} color={palette.onSurface} />
                <Text
                  numberOfLines={1}
                  style={[styles.mobileActionBtnText, { color: palette.onSurface }]}
                >
                  {language === 'zh' ? '导入/导出' : 'Backup'}
                </Text>
              </TouchableOpacity>
            )}

            {/* Add Token Button */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={onOpenAddModal}
              style={[styles.mobileAddTokenBtn, { backgroundColor: palette.primary }]}
            >
              <Icon name="add" size={16} color="#ffffff" />
              <Text numberOfLines={1} style={styles.mobileAddTokenBtnText}>
                {language === 'zh' ? '新增密钥' : 'Add Token'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Row 2: Full-width Search Input placed directly BELOW the action buttons */}
          <View
            style={[
              styles.mobileSearchContainer,
              {
                backgroundColor: palette.surfaceContainer,
                borderColor: palette.outlineVariant,
              },
            ]}
          >
            <Icon name="search" size={18} color={palette.onSurfaceVariant} style={styles.searchIcon} />
            <TextInput
              style={[styles.mobileSearchInput, { color: palette.onSurface }]}
              placeholder={t('searchPlaceholder', language)}
              placeholderTextColor={palette.onSurfaceVariant}
              value={searchQuery}
              onChangeText={setSearchQuery}
              clearButtonMode="while-editing"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearchQuery('')}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={{ padding: 4 }}
              >
                <Icon name="close" size={16} color={palette.onSurfaceVariant} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Theme Color Picker Modal */}
      <Modal
        visible={colorPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setColorPickerVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setColorPickerVisible(false)}
        >
          <View
            style={[
              styles.colorPickerModal,
              {
                backgroundColor: palette.surfaceContainer,
                borderColor: palette.outlineVariant,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: palette.onSurface }]}>
                {t('themeColorLabel', language)}
              </Text>
              <TouchableOpacity onPress={() => setColorPickerVisible(false)}>
                <Icon name="close" size={20} color={palette.onSurfaceVariant} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.colorOptionsList}>
              {THEME_COLOR_OPTIONS.map((opt) => {
                const isSelected = themeColor === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    activeOpacity={0.7}
                    onPress={() => {
                      setThemeColor(opt.key);
                      setColorPickerVisible(false);
                    }}
                    style={[
                      styles.colorOptionItem,
                      {
                        backgroundColor: isSelected
                          ? palette.secondaryContainer
                          : palette.surfaceContainerLow,
                        borderColor: isSelected ? opt.primary : palette.outlineVariant,
                      },
                    ]}
                  >
                    <View style={[styles.largeColorDot, { backgroundColor: opt.primaryContainer }]} />
                    <Text
                      style={[
                        styles.colorOptionText,
                        {
                          color: palette.onSurface,
                          fontWeight: isSelected ? '700' : '500',
                        },
                      ]}
                    >
                      {language === 'zh' ? opt.nameZh : opt.name}
                    </Text>
                    {isSelected && (
                      <Icon name="check" size={18} color={opt.primaryContainer} style={styles.checkIcon} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* APK Download Modal with QR Code and Direct Download */}
      <ApkDownloadModal
        visible={apkModalVisible}
        apkUrl={remoteApkUrl}
        versionName={APP_VERSION_NAME}
        fileSize="76 MB"
        onClose={() => setApkModalVisible(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  shieldIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: 'Inter, system-ui, sans-serif',
    fontSize: 18,
    fontWeight: '700',
  },
  headerControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  colorDot: {
    width: 14,
    height: 14,
    borderRadius: 9999,
  },
  langText: {
    fontFamily: 'Inter, system-ui, sans-serif',
    fontSize: 12,
    fontWeight: '700',
  },
  avatarWrapper: {
    width: 34,
    height: 34,
    borderRadius: 9999,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e3e2e6',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },

  /* Desktop layout styles */
  desktopActionBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  desktopSearchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 42,
    borderRadius: 9999,
    borderWidth: 1,
  },
  desktopSearchInput: {
    flex: 1,
    fontFamily: 'Inter, system-ui, sans-serif',
    fontSize: 14,
    height: '100%',
    paddingVertical: 0,
  },
  desktopButtonsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  desktopActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 42,
    borderRadius: 9999,
    borderWidth: 1,
    cursor: 'pointer',
  },
  desktopActionBtnText: {
    fontFamily: 'Inter, system-ui, sans-serif',
    fontSize: 13,
    fontWeight: '700',
  },
  desktopAddTokenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    height: 42,
    borderRadius: 9999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    cursor: 'pointer',
  },
  desktopAddTokenBtnText: {
    color: '#ffffff',
    fontFamily: 'Inter, system-ui, sans-serif',
    fontSize: 13,
    fontWeight: '700',
  },

  /* Mobile layout styles */
  mobileSection: {
    width: '100%',
    gap: 10,
  },
  mobileButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    width: '100%',
  },
  mobileActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 6,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
  },
  mobileActionBtnText: {
    fontFamily: 'Inter, system-ui, sans-serif',
    fontSize: 12,
    fontWeight: '600',
  },
  mobileAddTokenBtn: {
    flex: 1.1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 6,
    height: 38,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  mobileAddTokenBtnText: {
    color: '#ffffff',
    fontFamily: 'Inter, system-ui, sans-serif',
    fontSize: 12,
    fontWeight: '700',
  },
  mobileSearchContainer: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
  },
  mobileSearchInput: {
    flex: 1,
    fontFamily: 'Inter, system-ui, sans-serif',
    fontSize: 14,
    height: '100%',
    paddingVertical: 0,
  },

  searchIcon: {
    marginRight: 8,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  colorPickerModal: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitle: {
    fontFamily: 'Inter, system-ui, sans-serif',
    fontSize: 17,
    fontWeight: '700',
  },
  colorOptionsList: {
    gap: 8,
  },
  colorOptionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    cursor: 'pointer',
  },
  largeColorDot: {
    width: 20,
    height: 20,
    borderRadius: 9999,
    marginRight: 12,
  },
  colorOptionText: {
    fontFamily: 'Inter, system-ui, sans-serif',
    fontSize: 14,
    flex: 1,
  },
  checkIcon: {
    marginLeft: 8,
  },
});
