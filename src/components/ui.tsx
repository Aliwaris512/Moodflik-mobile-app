import React, {
  PropsWithChildren,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  PanResponder,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { router } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, layout, radius, spacing, typography } from '@/constants/theme';
import { RAIL_WIDTH, useResponsive } from '@/hooks/use-responsive';
import { useAuth } from '@/context/AuthContext';
import {
  askWhyService,
  commentsService,
  feedService,
  postService,
  profileService,
} from '@/services/repositories';
import { useFollowState } from '@/services/followState';
import type {
  Comment,
  Conversation,
  Message,
  Notification,
  Post,
  Thread,
  User,
} from '@/types/moodflik';

/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */

// SF Symbols on iOS, Material Symbols on Android and web.
const icons = {
  home: { ios: 'house', android: 'home', web: 'home' },
  bookmark: { ios: 'bookmark', android: 'bookmark', web: 'bookmark' },
  add: { ios: 'plus', android: 'add', web: 'add' },
  bell: { ios: 'bell', android: 'notifications', web: 'notifications' },
  person: { ios: 'person', android: 'person', web: 'person' },
  search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  chat: { ios: 'bubble.left.and.bubble.right', android: 'forum', web: 'forum' },
  heart: { ios: 'heart.fill', android: 'favorite', web: 'favorite' },
  heartOutline: { ios: 'heart', android: 'favorite', web: 'favorite' },
  flipHeart: { ios: 'heart.fill', android: 'favorite', web: 'favorite' },
  back: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  menu: { ios: 'line.3.horizontal', android: 'menu', web: 'menu' },
  more: { ios: 'ellipsis', android: 'more_vert', web: 'more_vert' },
  personAdd: { ios: 'person.badge.plus', android: 'person_add', web: 'person_add' },
  share: { ios: 'arrowshape.turn.up.right', android: 'share', web: 'share' },
  comment: { ios: 'bubble.left', android: 'chat_bubble', web: 'chat_bubble' },
  eye: { ios: 'eye', android: 'visibility', web: 'visibility' },
  eyeOff: { ios: 'eye.slash', android: 'visibility_off', web: 'visibility_off' },
  calendar: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  tag: { ios: 'number', android: 'tag', web: 'tag' },
  edit: { ios: 'square.and.pencil', android: 'edit', web: 'edit' },
  settings: { ios: 'gearshape', android: 'settings', web: 'settings' },
  logout: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' },
  chevronRight: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  chevronDown: { ios: 'chevron.down', android: 'expand_more', web: 'expand_more' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  photo: { ios: 'photo', android: 'photo', web: 'photo' },
  send: { ios: 'paperplane.fill', android: 'send', web: 'send' },
  help: { ios: 'questionmark.circle', android: 'help', web: 'help' },
  info: { ios: 'info.circle', android: 'info', web: 'info' },
  mail: { ios: 'envelope', android: 'mail', web: 'mail' },
  lock: { ios: 'lock', android: 'lock', web: 'lock' },
  trending: { ios: 'chart.line.uptrend.xyaxis', android: 'trending_up', web: 'trending_up' },
  group: { ios: 'person.2', android: 'group', web: 'group' },
  location: { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  mood: { ios: 'face.smiling', android: 'mood', web: 'mood' },
  shield: { ios: 'shield', android: 'shield', web: 'shield' },
  trash: { ios: 'trash', android: 'delete', web: 'delete' },
  sparkles: { ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' },
} satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof icons;

export function Icon({
  name,
  size = 22,
  color = colors.primary,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  const icon = (
    <SymbolView
      name={icons[name]}
      size={size}
      tintColor={color}
      style={{ width: size, height: size }}
    />
  );
  return name === 'flipHeart' ? (
    <View style={{ transform: [{ rotate: '180deg' }] }}>{icon}</View>
  ) : (
    icon
  );
}

/* ------------------------------------------------------------------ */
/* Basics                                                              */
/* ------------------------------------------------------------------ */

export function AppText({
  children,
  variant = 'body',
  color = colors.text,
  style,
  numberOfLines,
}: PropsWithChildren<{
  variant?: keyof typeof typography;
  color?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}>) {
  return (
    <Text
      numberOfLines={numberOfLines}
      maxFontSizeMultiplier={1.4}
      style={[typography[variant], { color }, style]}
    >
      {children}
    </Text>
  );
}

export function Screen({
  children,
  scroll = true,
  refreshing = false,
  onRefresh,
  padded = true,
  style,
  bottomBar = true,
}: PropsWithChildren<{
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  bottomBar?: boolean;
}>) {
  const r = useResponsive();
  const content = (
    <View
      style={[
        styles.screenContent,
        { maxWidth: r.contentMax, padding: r.gutter, gap: r.compact ? spacing.md : spacing.lg },
        !padded && styles.screenContentFlush,
        style,
      ]}
    >
      {children}
    </View>
  );
  if (!scroll) return <View style={styles.screen}>{content}</View>;
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingBottom: bottomBar && !r.rail ? 120 : spacing.xxl }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        ) : undefined
      }
    >
      {content}
    </ScrollView>
  );
}

export const ScreenContainer = Screen;

export function KeyboardScreen({ children }: PropsWithChildren) {
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.screen}
    >
      {children}
    </KeyboardAvoidingView>
  );
}

export function Card({
  children,
  style,
  padded = true,
}: PropsWithChildren<{ style?: StyleProp<ViewStyle>; padded?: boolean }>) {
  return <View style={[styles.card, !padded && styles.cardFlush, style]}>{children}</View>;
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.divider, style]} />;
}

export function SectionTitle({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionTitle}>
      <AppText variant="h3" color={colors.darkText}>
        {title}
      </AppText>
      {action && (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={8}>
          <AppText variant="label" color={colors.primary}>
            {action}
          </AppText>
        </Pressable>
      )}
    </View>
  );
}

export function Chip({
  label,
  selected = false,
  onPress,
  icon,
  tone = 'primary',
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  tone?: 'primary' | 'success' | 'danger';
}) {
  const main =
    tone === 'success' ? colors.success : tone === 'danger' ? colors.danger : colors.primary;
  const soft =
    tone === 'success'
      ? colors.successSoft
      : tone === 'danger'
        ? colors.dangerSoft
        : colors.primarySoft;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: selected ? main : soft },
        pressed && styles.pressed,
      ]}
    >
      {icon && <Icon name={icon} size={16} color={selected ? colors.white : main} />}
      <Text style={[styles.chipText, { color: selected ? colors.white : main }]}>{label}</Text>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */
/* Header & navigation                                                 */
/* ------------------------------------------------------------------ */

function HeaderButton({
  icon,
  label,
  onPress,
  badge,
  small = false,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  badge?: number;
  small?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={small ? 8 : 6}
      onPress={onPress}
      style={({ pressed }) => [
        styles.headerButton,
        small && styles.headerButtonSmall,
        pressed && styles.pressed,
      ]}
    >
      <Icon name={icon} size={small ? 18 : 20} />
      {!!badge && (
        <View style={styles.headerBadge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function AppHeader({
  title = 'Moodflik',
  back = false,
  actions = true,
  menu = true,
}: {
  title?: string;
  back?: boolean;
  actions?: boolean;
  menu?: boolean;
}) {
  const r = useResponsive();
  const { counts } = useAuth();
  const small = r.compact || r.short;
  return (
    <View style={[styles.header, { paddingHorizontal: r.gutter, height: small ? 52 : 60 }]}>
      <View style={[styles.headerSide, small && styles.headerSideSmall]}>
        {back && (
          <HeaderButton
            small={small}
            icon="back"
            label="Go back"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          />
        )}
        {menu && (
          <HeaderButton
            small={small}
            icon="menu"
            label="Open menu"
            onPress={() => router.push('/menu')}
          />
        )}
      </View>
      <View pointerEvents="none" style={styles.headerLogoWrap}>
        <Image
          source={require('../../assets/moodflik/moodfliklogo.webp')}
          style={[styles.logo, r.compact && styles.logoSmall]}
          resizeMode="contain"
          accessibilityLabel={title}
        />
      </View>
      <View style={[styles.headerSide, small && styles.headerSideSmall, styles.headerSideRight]}>
        {actions && (
          <HeaderButton
            small={small}
            icon="search"
            label="Search"
            onPress={() => router.push('/search')}
          />
        )}
        {actions && (
          <HeaderButton
            small={small}
            icon="chat"
            label="Messages"
            badge={counts.messages}
            onPress={() => router.push('/direct-message')}
          />
        )}
      </View>
    </View>
  );
}

const tabs = [
  { key: 'home', icon: 'home', label: 'Home', route: '/home' },
  { key: 'favourites', icon: 'bookmark', label: 'Favourites', route: '/favourites' },
  { key: 'add', icon: 'add', label: 'Create post', route: '/create-post' },
  { key: 'notifications', icon: 'bell', label: 'Notifications', route: '/notifications' },
  { key: 'profile', icon: 'person', label: 'Profile', route: '/profile' },
] as const;

export function BottomTabs({
  active = 'home',
  notificationCount,
}: {
  active?: string;
  notificationCount?: number;
}) {
  const insets = useSafeAreaInsets();
  const { counts } = useAuth();
  notificationCount = notificationCount ?? counts.notifications;
  const r = useResponsive();
  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.tabsWrap,
        {
          paddingBottom: Math.max(insets.bottom, r.compact ? spacing.sm : spacing.md),
          paddingHorizontal: r.compact ? spacing.sm : spacing.lg,
        },
      ]}
    >
      <View style={[styles.tabs, r.compact && styles.tabsCompact]}>
        {tabs.map((tab) => {
          const isActive = active === tab.key;
          if (tab.key === 'add') {
            return (
              <Pressable
                key={tab.key}
                accessibilityRole="button"
                accessibilityLabel={tab.label}
                onPress={() => router.push(tab.route)}
                style={({ pressed }) => [
                  styles.tabAdd,
                  r.compact && styles.tabAddCompact,
                  pressed && styles.pressed,
                ]}
              >
                <Icon name="add" size={r.compact ? 22 : 26} color={colors.primary} />
              </Pressable>
            );
          }
          return (
            <Pressable
              key={tab.key}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: isActive }}
              onPress={() => router.replace(tab.route)}
              style={styles.tab}
            >
              <View
                style={[
                  styles.tabIconWrap,
                  r.compact && styles.tabIconCompact,
                  isActive && styles.tabIconActive,
                ]}
              >
                <Icon name={tab.icon} size={22} color={isActive ? colors.primary : colors.white} />
                {tab.key === 'notifications' && notificationCount > 0 && (
                  <View style={styles.tabBadge}>
                    <Text style={styles.badgeText}>{notificationCount}</Text>
                  </View>
                )}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Vertical navigation for wide screens: unfolded foldables, tablets and landscape phones. */
export function NavRail({
  active = '',
  notificationCount,
}: {
  active?: string;
  notificationCount?: number;
}) {
  const insets = useSafeAreaInsets();
  const { counts } = useAuth();
  notificationCount = notificationCount ?? counts.notifications;
  const r = useResponsive();
  const showLabels = !r.short;
  return (
    <View style={[styles.rail, { marginBottom: Math.max(insets.bottom, spacing.md) }]}>
      <Image
        source={require('../../assets/moodflik/app-icon.png')}
        style={styles.railLogo}
        accessibilityLabel="Moodflik"
      />
      <View style={[styles.railItems, r.short && { gap: 2 }]}>
        {tabs.map((tab) => {
          const isActive = active === tab.key;
          if (tab.key === 'add') {
            return (
              <Pressable
                key={tab.key}
                accessibilityRole="button"
                accessibilityLabel={tab.label}
                onPress={() => router.push(tab.route)}
                style={({ pressed }) => [
                  styles.tabAdd,
                  r.short && styles.tabAddCompact,
                  pressed && styles.pressed,
                ]}
              >
                <Icon name="add" size={24} color={colors.primary} />
              </Pressable>
            );
          }
          return (
            <Pressable
              key={tab.key}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: isActive }}
              onPress={() => router.replace(tab.route)}
              style={styles.railItem}
            >
              <View
                style={[
                  styles.tabIconWrap,
                  r.short && styles.tabIconCompact,
                  isActive && styles.tabIconActive,
                ]}
              >
                <Icon name={tab.icon} size={22} color={isActive ? colors.primary : colors.white} />
                {tab.key === 'notifications' && notificationCount > 0 && (
                  <View style={styles.tabBadge}>
                    <Text style={styles.badgeText}>{notificationCount}</Text>
                  </View>
                )}
              </View>
              {showLabels && (
                <Text
                  style={[styles.railLabel, isActive && styles.railLabelActive]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.2}
                >
                  {tab.key === 'favourites'
                    ? 'Saved'
                    : tab.key === 'notifications'
                      ? 'Alerts'
                      : tab.label}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open menu"
        onPress={() => router.push('/menu')}
        style={styles.railItem}
      >
        <View style={[styles.tabIconWrap, r.short && styles.tabIconCompact]}>
          <Icon name="menu" size={22} color={colors.white} />
        </View>
      </Pressable>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Controls                                                            */
/* ------------------------------------------------------------------ */

type ButtonVariant = 'primary' | 'outline' | 'text' | 'soft' | 'success' | 'danger';

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  icon,
  extraIcon,
  size = 'md',
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  icon?: IconName;
  /** A second icon shown after `icon`. */
  extraIcon?: IconName;
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
}) {
  const filled = variant === 'primary' || variant === 'success' || variant === 'danger';
  const fg = filled
    ? colors.white
    : variant === 'soft' || variant === 'outline' || variant === 'text'
      ? colors.primary
      : colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        size === 'sm' && styles.buttonSmall,
        variant === 'primary' && styles.buttonPrimary,
        variant === 'success' && { backgroundColor: colors.success },
        variant === 'danger' && { backgroundColor: colors.danger },
        variant === 'outline' && styles.buttonOutline,
        variant === 'soft' && styles.buttonSoft,
        variant === 'text' && styles.buttonText,
        pressed && styles.pressed,
        (disabled || loading) && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          <Text
            maxFontSizeMultiplier={1.3}
            numberOfLines={1}
            style={[styles.buttonLabel, size === 'sm' && styles.buttonLabelSmall, { color: fg }]}
          >
            {label}
          </Text>
          {icon && <Icon name={icon} size={size === 'sm' ? 16 : 20} color={fg} />}
          {extraIcon && <Icon name={extraIcon} size={size === 'sm' ? 16 : 20} color={fg} />}
        </>
      )}
    </Pressable>
  );
}

export function Input({
  label,
  error,
  hint,
  icon,
  iconColor,
  secureToggle = false,
  rightIcon,
  onRightPress,
  style,
  ...props
}: TextInputProps & {
  label?: string;
  error?: string;
  hint?: string;
  icon?: IconName;
  iconColor?: string;
  secureToggle?: boolean;
  rightIcon?: IconName;
  onRightPress?: () => void;
}) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  const trailing = secureToggle ? (hidden ? 'eyeOff' : 'eye') : rightIcon;
  return (
    <View style={styles.inputWrap}>
      {label && <Text style={styles.inputLabel}>{label}</Text>}
      <View
        style={[
          styles.inputField,
          focused && styles.inputFocused,
          !!error && styles.inputError,
          props.multiline && styles.inputFieldMultiline,
        ]}
      >
        {icon && (
          <Icon
            name={icon}
            size={20}
            color={iconColor ?? (focused ? colors.primary : colors.muted)}
          />
        )}
        <TextInput
          placeholderTextColor={colors.muted}
          {...props}
          secureTextEntry={secureToggle ? hidden : props.secureTextEntry}
          onFocus={(event) => {
            setFocused(true);
            props.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            props.onBlur?.(event);
          }}
          style={[styles.input, props.multiline && styles.inputMultiline, style]}
        />
        {trailing && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              secureToggle ? (hidden ? 'Show password' : 'Hide password') : 'Field action'
            }
            hitSlop={10}
            onPress={secureToggle ? () => setHidden((value) => !value) : onRightPress}
          >
            <Icon name={trailing} size={20} color={colors.primary} />
          </Pressable>
        )}
      </View>
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

export function Checkbox({
  checked,
  onChange,
  children,
}: PropsWithChildren<{ checked: boolean; onChange: (value: boolean) => void }>) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      style={styles.checkboxRow}
    >
      <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
        {checked && <Icon name="check" size={14} color={colors.white} />}
      </View>
      <View style={{ flex: 1 }}>{children}</View>
    </Pressable>
  );
}

export function AppIconButton({
  label,
  onPress,
  children,
  tone = 'plain',
  disabled = false,
}: PropsWithChildren<{
  label: string;
  onPress: () => void;
  tone?: 'plain' | 'soft' | 'solid';
  disabled?: boolean;
}>) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [
        disabled && styles.disabled,
        styles.iconButton,
        tone === 'soft' && { backgroundColor: colors.primarySoft },
        tone === 'solid' && { backgroundColor: colors.primary },
        pressed && styles.pressed,
      ]}
    >
      {children}
    </Pressable>
  );
}

export function AppModal({
  visible,
  title,
  onClose,
  children,
}: PropsWithChildren<{ visible: boolean; title: string; onClose: () => void }>) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose} accessibilityLabel="Close dialog" />
      <View style={styles.modalSheet}>
        <View style={styles.modalHandle} />
        <View style={styles.modalHeader}>
          <AppText variant="h2" color={colors.darkText}>
            {title}
          </AppText>
          <AppIconButton label="Close" onPress={onClose} tone="soft">
            <Icon name="close" size={18} />
          </AppIconButton>
        </View>
        {children}
      </View>
    </Modal>
  );
}

export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search',
  autoFocus,
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  return (
    <View style={styles.searchBar}>
      <Icon name="search" size={20} color={colors.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        style={styles.searchInput}
        accessibilityLabel={placeholder}
        autoFocus={autoFocus}
      />
      {!!value && (
        <Pressable accessibilityLabel="Clear search" hitSlop={8} onPress={() => onChangeText('')}>
          <Icon name="close" size={18} color={colors.muted} />
        </Pressable>
      )}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Moods                                                               */
/* ------------------------------------------------------------------ */

/** Public web address used in shared links. */
const SHARE_BASE_URL = 'https://www.moodflik.com';
const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.moodflik';
const APP_STORE_URL = 'https://apps.apple.com/us/app/moodflik/id6466197497';

export type MoodSide = 'love' | 'dislike';

export const isDislikeMood = (mood: string) =>
  /dislike|frustrat|upset|angry|hate|p\*+d/i.test(mood);

export const moodOptions: Record<MoodSide, string[]> = {
  love: [
    "I'm loving",
    "I'm excited",
    "I'm so obsessed with",
    "I'm so grateful",
    "I'm feeling super motivated",
  ],
  dislike: ['I dislike', "I'm frustrated", "I'm upset", "I'm angry", "I'm sad"],
};

export const moodExamples: Record<string, string> = {
  "I'm loving": 'My lazy Saturday morning with absolutely no plans! ☀️',
  "I'm excited": "About my next holiday can't come soon enough! ✈️",
  "I'm so obsessed with": 'This new thai restaurant! I feel like trying everything! 🍜',
  "I'm so grateful": 'For the little things that make life beautiful. ❤️',
  "I'm feeling super motivated": "About my new goals, it's time to make things happen! 💪",
  'I dislike': 'This rain immediately after drying out my clothes! 😭',
  "I'm frustrated": 'With my Wi-Fi stopping mid meeting! 😤',
  "I'm upset": 'With plans getting cancelled at the last minute! 😒',
  "I'm angry": 'With people who chew loudly! JUST WHY?! 🤬',
  "I'm sad": 'About missing moments I wish I could relive. 🥺',
};

const MOOD_SMILE = 'What’s got you smiling today?';
const MOOD_NERVES = 'What’s been getting on your nerves today?';

const logoImages = {
  neutral: require('../../assets/moodflik/neutral.png'),
  agreed: require('../../assets/moodflik/agreed.png'),
  disagreed: require('../../assets/moodflik/disagreed.png'),
};
const emojiImages = {
  love: require('../../assets/moodflik/like.png'),
  dislike: require('../../assets/moodflik/dislike.png'),
};

/** The Moodflik heart logo: outline when idle, green when agreed, red-hearted when disagreed. */
export function LogoIcon({
  kind,
  size = 20,
  tint,
}: {
  kind: keyof typeof logoImages;
  size?: number;
  tint?: string;
}) {
  return (
    <Image
      source={logoImages[kind]}
      style={{ width: size * 1.22, height: size, tintColor: tint }}
      resizeMode="contain"
      accessibilityIgnoresInvertColors
    />
  );
}

/** Two tiles: the chosen side is green or red, the other stays purple. */
export function MoodToggle({
  value,
  onChange,
}: {
  value: MoodSide;
  onChange: (value: MoodSide) => void;
}) {
  return (
    <View style={styles.moodTiles} accessibilityRole="tablist">
      {(['love', 'dislike'] as const).map((side) => {
        const active = value === side;
        const tint = side === 'love' ? colors.success : colors.danger;
        return (
          <Pressable
            key={side}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(side)}
            style={[styles.moodTile, { backgroundColor: active ? tint : colors.primaryLight }]}
          >
            <Text maxFontSizeMultiplier={1.2} style={styles.moodTileText}>
              {side === 'love' ? MOOD_SMILE : MOOD_NERVES}
            </Text>
            <Image
              source={emojiImages[side]}
              style={styles.moodTileEmoji}
              resizeMode="contain"
              accessibilityIgnoresInvertColors
            />
          </Pressable>
        );
      })}
    </View>
  );
}

/** Height of the touch area; the visible bar inside it is slimmer. */
const SLIDER_HEIGHT = 44;
const SLIDER_BAR = 20;
const SLIDER_THUMB = 30;
/** How far the heart can be dragged from the centre, as a share of the bar width. */
const SLIDER_DRAG = 0.3;

/** Drag, tap and spring logic for MoodSlider, kept outside the component so it can hold gesture state. */
function createSliderController(initial: MoodSide, onSide: (side: MoodSide) => void) {
  let width = 0;
  let startProgress = 0;
  let tapX = 0;
  let moved = false;
  let side = initial;
  let notify = onSide;
  // 0 = thumb on the green (love) half, 1 = on the red (dislike) half.
  const progress = new Animated.Value(initial === 'love' ? 0 : 1);
  // How far the heart is pulled from the centre while a finger drags it; it springs back on release.
  const drag = new Animated.Value(0);
  const recentre = () =>
    Animated.spring(drag, {
      toValue: 0,
      useNativeDriver: true,
      damping: 16,
      stiffness: 220,
    }).start();
  const travel = () => Math.max(1, width * SLIDER_DRAG);

  const settle = (target: MoodSide) => {
    const changed = target !== side;
    side = target;
    recentre();
    Animated.spring(progress, {
      toValue: target === 'love' ? 0 : 1,
      useNativeDriver: true,
      damping: 16,
      stiffness: 220,
      mass: 0.8,
    }).start();
    if (changed) notify(target);
  };

  const responder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (event) => {
      moved = false;
      tapX = event.nativeEvent.locationX;
      progress.stopAnimation((value) => {
        startProgress = value;
      });
    },
    onPanResponderMove: (_event, gesture) => {
      if (Math.abs(gesture.dx) > 4) moved = true;
      if (moved) {
        progress.setValue(Math.min(1, Math.max(0, startProgress + gesture.dx / travel())));
        const limit = travel();
        drag.setValue(Math.min(limit, Math.max(-limit, gesture.dx)));
      }
    },
    onPanResponderRelease: (_event, gesture) => {
      if (!moved) return settle(tapX > width / 2 ? 'dislike' : 'love');
      const current = Math.min(1, Math.max(0, startProgress + gesture.dx / travel()));
      if (gesture.vx > 0.4) return settle('dislike');
      if (gesture.vx < -0.4) return settle('love');
      settle(current > 0.5 ? 'dislike' : 'love');
    },
  });
  return {
    progress,
    drag,
    panHandlers: responder.panHandlers,
    setCallback: (callback: (next: MoodSide) => void) => {
      notify = callback;
    },
    setWidth: (next: number) => {
      width = next;
    },
    /** Moves the thumb without notifying (for changes that came from outside). */
    moveTo: (target: MoodSide) => {
      if (target === side) return;
      side = target;
      Animated.spring(progress, {
        toValue: target === 'love' ? 0 : 1,
        useNativeDriver: true,
        damping: 16,
        stiffness: 220,
        mass: 0.8,
      }).start();
    },
    settle,
  };
}

/**
 * The Moodflik mood bar: a purple bar with a heart on it. The heart sits on the green side for
 * love and on the red side for dislike; drag it, or tap a side, to switch.
 */
export function MoodSlider({
  value,
  onChange,
  loveLabel = MOOD_SMILE,
  dislikeLabel = MOOD_NERVES,
}: {
  value: MoodSide;
  onChange: (value: MoodSide) => void;
  loveLabel?: string;
  dislikeLabel?: string;
}) {
  const [width, setWidth] = useState(0);
  const [slider] = useState(() => createSliderController(value, onChange));
  useEffect(() => slider.setCallback(onChange), [slider, onChange]);
  useEffect(() => slider.moveTo(value), [slider, value]);

  const { progress, drag } = slider;
  const loveOpacity = progress.interpolate({
    inputRange: [0, 0.5],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });
  const dislikeOpacity = progress.interpolate({
    inputRange: [0.5, 1],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  return (
    <View
      style={styles.moodBar}
      onLayout={(event) => {
        slider.setWidth(event.nativeEvent.layout.width);
        setWidth(event.nativeEvent.layout.width);
      }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Mood filter"
      accessibilityValue={{ text: value === 'love' ? loveLabel : dislikeLabel }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) =>
        slider.settle(event.nativeEvent.actionName === 'increment' ? 'dislike' : 'love')
      }
      {...slider.panHandlers}
    >
      <View pointerEvents="none" style={styles.moodBarTrack}>
        {/* Like: the left half is green. Dislike: the right half is red. The rest stays purple. */}
        <Animated.View
          style={[
            styles.moodBarHalf,
            { left: 0, backgroundColor: colors.success, opacity: loveOpacity },
          ]}
        />
        <Animated.View
          style={[
            styles.moodBarHalf,
            { right: 0, backgroundColor: colors.danger, opacity: dislikeOpacity },
          ]}
        />
      </View>
      {width > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.moodBarThumb,
            { left: width / 2 - SLIDER_THUMB / 2, transform: [{ translateX: drag }] },
          ]}
        >
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              styles.moodBarThumbFill,
              { backgroundColor: colors.success, opacity: loveOpacity },
            ]}
          />
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              styles.moodBarThumbFill,
              { backgroundColor: colors.danger, opacity: dislikeOpacity },
            ]}
          />
          <LogoIcon kind="neutral" size={15} tint={colors.white} />
        </Animated.View>
      )}
    </View>
  );
}

export function MoodSelector({
  value,
  onChange,
  side = 'love',
}: {
  value: string;
  onChange: (value: string) => void;
  side?: MoodSide;
}) {
  const [open, setOpen] = useState(true);
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((current) => !current)}
        style={styles.moodSelect}
      >
        <Text style={styles.moodSelectText}>{value || 'Select Mood'}</Text>
      </Pressable>
      {open &&
        moodOptions[side].map((mood, index) => (
          <Pressable
            key={mood}
            accessibilityRole="radio"
            accessibilityState={{ selected: value === mood }}
            onPress={() => {
              onChange(mood);
              setOpen(false);
            }}
            style={[styles.moodOption, index > 0 && styles.moodOptionDivider]}
          >
            <Text style={[styles.moodOptionText, value === mood && { color: colors.primary }]}>
              {mood}
            </Text>
          </Pressable>
        ))}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* People                                                              */
/* ------------------------------------------------------------------ */

const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

export function Avatar({
  user,
  size = 44,
  ring = false,
  defaultPhoto = false,
}: {
  user: User;
  size?: number;
  ring?: boolean;
  /** Show the default no-profile-picture image instead of initials when there is no photo. */
  defaultPhoto?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const showPhoto = !!user.photoUrl && !failed;
  return (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2 },
        ring && styles.avatarRing,
      ]}
      accessibilityLabel={`${user.displayName} avatar`}
    >
      {showPhoto ? (
        <Image
          source={{ uri: user.photoUrl }}
          style={{ width: '100%', height: '100%', borderRadius: size / 2 }}
          onError={() => setFailed(true)}
        />
      ) : defaultPhoto ? (
        <Image
          source={require('../../assets/moodflik/default_profile.png')}
          style={{ width: '100%', height: '100%', borderRadius: size / 2 }}
        />
      ) : (
        <Text style={[styles.avatarText, { fontSize: size * 0.38 }]}>
          {initials(user.displayName || user.username || '?')}
        </Text>
      )}
    </View>
  );
}

export function UserListItem({
  user,
  actionLabel,
  onAction,
  onPress,
  actionVariant = 'soft',
}: {
  user: User;
  actionLabel?: string;
  onAction?: () => void;
  onPress?: () => void;
  actionVariant?: ButtonVariant;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.listRow, pressed && styles.pressedRow]}
    >
      <Avatar user={user} />
      <View style={styles.listCopy}>
        <AppText variant="h3" color={colors.darkText} numberOfLines={1}>
          {user.displayName}
        </AppText>
        <AppText variant="caption" color={colors.primary}>
          @{user.username}
        </AppText>
      </View>
      {actionLabel && (
        <Button
          label={actionLabel}
          size="sm"
          variant={actionVariant}
          onPress={onAction ?? (() => undefined)}
        />
      )}
    </Pressable>
  );
}

export function ProfileHeader({ user }: { user: User }) {
  return (
    <View style={styles.profileHeader}>
      <Avatar user={user} size={88} ring />
      <AppText variant="h2" color={colors.darkText}>
        {user.displayName}
      </AppText>
      <AppText variant="caption" color={colors.primary}>
        @{user.username}
      </AppText>
    </View>
  );
}

export function StatTile({
  value,
  label,
  tone = 'primary',
  onPress,
}: {
  value: number | string;
  label: string;
  tone?: 'primary' | 'success' | 'danger';
  onPress?: () => void;
}) {
  const main =
    tone === 'success' ? colors.success : tone === 'danger' ? colors.danger : colors.primary;
  const { compact } = useResponsive();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.statTile,
        compact && styles.statTileCompact,
        pressed && styles.pressed,
      ]}
    >
      <Text maxFontSizeMultiplier={1.3} style={[styles.statValue, { color: main }]}>
        {value}
      </Text>
      <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={styles.statLabel}>
        {label}
      </Text>
    </Pressable>
  );
}

export function ProfileStats({
  user,
  onFollowers,
  onFollowing,
}: {
  user: User;
  onFollowers: () => void;
  onFollowing: () => void;
}) {
  return (
    <View style={styles.statRow}>
      <StatTile value={user.followers} label="Followers" onPress={onFollowers} />
      <StatTile value={user.following} label="Following" onPress={onFollowing} />
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Posts                                                               */
/* ------------------------------------------------------------------ */

type HeartParticle = {
  id: number;
  x: number;
  rise: number;
  sway: number;
  size: number;
  delay: number;
  duration: number;
};

function HeartBurst({
  color,
  onDone,
  label,
  flip,
  count,
}: {
  color: string;
  onDone: () => void;
  label?: string;
  flip?: boolean;
  count: number;
}) {
  // Random look for each heart; created once per burst.
  const [particles] = useState<HeartParticle[]>(() =>
    Array.from({ length: count }, (_, id) => ({
      id,
      x: (Math.random() - 0.5) * 70,
      rise: 170 + Math.random() * 120,
      sway: 12 + Math.random() * 22,
      size: 16 + Math.random() * 16,
      delay: Math.random() * 350,
      duration: 2200 + Math.random() * 600,
    })),
  );
  const [progress] = useState(() => particles.map(() => new Animated.Value(0)));
  const [word] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.parallel([
      ...progress.map((value, index) =>
        Animated.timing(value, {
          toValue: 1,
          delay: particles[index].delay,
          duration: particles[index].duration,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ),
      Animated.timing(word, {
        toValue: 1,
        duration: 2400,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => finished && onDone());
  }, [onDone, particles, progress, word]);
  return (
    <>
      {!!label && (
        <Animated.Text
          pointerEvents="none"
          style={[
            styles.floatingWord,
            {
              color,
              opacity: word.interpolate({
                inputRange: [0, 0.1, 0.7, 1],
                outputRange: [0, 1, 1, 0],
              }),
              transform: [
                {
                  translateY: word.interpolate({ inputRange: [0, 1], outputRange: [0, -150] }),
                },
              ],
            },
          ]}
        >
          {label}
        </Animated.Text>
      )}
      {particles.map((particle, index) => {
        const t = progress[index];
        return (
          <Animated.View
            key={particle.id}
            pointerEvents="none"
            style={[
              styles.floatingHeart,
              {
                opacity: t.interpolate({
                  inputRange: [0, 0.08, 0.65, 1],
                  outputRange: [0, 1, 1, 0],
                }),
                transform: [
                  { translateX: particle.x },
                  {
                    translateY: t.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, -particle.rise],
                    }),
                  },
                  {
                    translateX: t.interpolate({
                      inputRange: [0, 0.25, 0.5, 0.75, 1],
                      outputRange: [0, particle.sway, 0, -particle.sway, 0],
                    }),
                  },
                  {
                    scale: t.interpolate({
                      inputRange: [0, 0.15, 1],
                      outputRange: [0.3, 1.15, 0.9],
                    }),
                  },
                ],
              },
            ]}
          >
            {flip ? (
              <FlipHeart size={particle.size} color={color} />
            ) : (
              <Icon name="heart" size={particle.size} color={color} />
            )}
          </Animated.View>
        );
      })}
    </>
  );
}

/** The Moodflik "disagree" heart: the same heart, upside down. */
export function FlipHeart({ size, color }: { size: number; color: string }) {
  return <Icon name="flipHeart" size={size} color={color} />;
}

/** The old app's two overlapping speech bubbles: the comment icon for a post's Why. */
export function WhyCommentIcon({
  size = 18,
  color = colors.muted,
}: {
  /** Height in points; the picture is a little wider than tall. */
  size?: number;
  color?: string;
}) {
  return <Icon name="comment" size={size} color={color} />;
}

/** Green heart, a slash, then the upside-down red heart: "things you love and dislike". */
export function LoveDislikeIcon({ size = 18 }: { size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.3 }}>
      <Icon name="heart" size={size} color={colors.success} />
      <View
        style={{
          width: 1.5,
          height: size * 1.2,
          borderRadius: 1,
          backgroundColor: colors.muted,
          transform: [{ rotate: '0deg' }],
        }}
      />
      <FlipHeart size={size} color={colors.danger} />
    </View>
  );
}

/** Hearts that float up and fade over a couple of seconds each time `trigger` changes. */
function FloatingHearts({
  trigger,
  color,
  label,
  flip = false,
  count = 9,
}: {
  trigger: number;
  color: string;
  label?: string;
  flip?: boolean;
  count?: number;
}) {
  const [bursts, setBursts] = useState<number[]>([]);
  const [seen, setSeen] = useState(0);
  if (trigger !== seen) {
    setSeen(trigger);
    if (trigger > 0) setBursts((current) => [...current, trigger]);
  }
  return (
    <View pointerEvents="none" style={styles.floatingHearts}>
      {bursts.map((id) => (
        <HeartBurst
          key={id}
          color={color}
          label={label}
          flip={flip}
          count={count}
          onDone={() => setBursts((current) => current.filter((item) => item !== id))}
        />
      ))}
    </View>
  );
}

export type MenuAction = {
  label: string;
  onPress: () => void;
  tone?: 'default' | 'danger';
};

/** A bottom sheet of actions. Works on iOS, Android and web (unlike Alert.alert with buttons). */
export function ActionMenu({
  visible,
  title,
  actions,
  onClose,
}: {
  visible: boolean;
  title: string;
  actions: MenuAction[];
  onClose: () => void;
}) {
  return (
    <AppModal visible={visible} title={title} onClose={onClose}>
      <View style={{ gap: spacing.sm, paddingBottom: spacing.lg }}>
        {actions.map((action) => (
          <Pressable
            key={action.label}
            accessibilityRole="button"
            onPress={() => {
              onClose();
              action.onPress();
            }}
            style={({ pressed }) => [styles.menuAction, pressed && styles.pressedRow]}
          >
            <Text
              style={[styles.menuActionText, action.tone === 'danger' && { color: colors.danger }]}
            >
              {action.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </AppModal>
  );
}

/** Posts whose "Ask why" the user has already used; the option goes away afterwards. */
const askedWhyPosts = new Set<string>();
const askedWhySubscribers = new Set<(postId: string) => void>();

export function markPostAskedWhy(postId: string) {
  askedWhyPosts.add(postId);
  askedWhySubscribers.forEach((notify) => notify(postId));
}

/* ------------------------------------------------------------------ */
/* Block, mute and report dialogs                                      */
/* ------------------------------------------------------------------ */

const MUTE_BLUE = '#2F80ED';

function DialogShell({
  visible,
  title,
  onClose,
  children,
  footer,
}: PropsWithChildren<{
  visible: boolean;
  title: string;
  onClose: () => void;
  footer: React.ReactNode;
}>) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.dialogBackdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Close dialog"
        />
        <View style={styles.dialogCard}>
          <View style={styles.dialogHeader}>
            <Text style={styles.dialogTitle}>{title}</Text>
          </View>
          <ScrollView
            style={{ flexGrow: 0 }}
            contentContainerStyle={styles.dialogBody}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
          <View style={styles.dialogFooter}>{footer}</View>
        </View>
      </View>
    </Modal>
  );
}

function DialogButton({
  label,
  onPress,
  color,
  disabled,
}: {
  label: string;
  onPress: () => void;
  color?: string;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.dialogButton,
        { backgroundColor: color ?? colors.lighterGray },
        disabled && { opacity: 0.45 },
        pressed && { opacity: 0.8 },
      ]}
    >
      <Text style={[styles.dialogButtonText, color ? { color: colors.white } : null]}>{label}</Text>
    </Pressable>
  );
}

export function BlockDialog({
  visible,
  username,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  username: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <DialogShell
      visible={visible}
      title={`Block @${username}?`}
      onClose={onCancel}
      footer={
        <>
          <DialogButton label="Cancel" onPress={onCancel} />
          <DialogButton label="Block" color={colors.danger} onPress={onConfirm} />
        </>
      }
    >
      <Text style={styles.dialogText}>
        Hey, just checking — are you sure you want to block @{username}?
      </Text>
      <Text style={styles.dialogText}>If you go through with it:</Text>
      {[
        'They won’t see your posts, moods, or Why’s.',
        'They can’t interact with you or find you in search.',
        'You won’t see anything they post either.',
      ].map((line) => (
        <Text key={line} style={[styles.dialogText, styles.dialogBullet]}>
          {'\u2022  '}
          {line}
        </Text>
      ))}
      <Text style={styles.dialogText}>
        It’s not permanent — you can always unblock later if you have a change of heart.
      </Text>
      <Text style={styles.dialogText}>
        🌈 Protect your vibe, Moodflikker — we’ve got your back.
      </Text>
    </DialogShell>
  );
}

export function MuteDialog({
  visible,
  username,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  username: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <DialogShell
      visible={visible}
      title={`Mute @${username}?`}
      onClose={onCancel}
      footer={
        <>
          <DialogButton label="Cancel" onPress={onCancel} />
          <DialogButton label="Mute" color={MUTE_BLUE} onPress={onConfirm} />
        </>
      }
    >
      <Text style={styles.dialogText}>
        Sometimes you don’t need to block — you just need a little quiet.
      </Text>
      <Text style={styles.dialogText}>
        When you mute @{username}, you won’t see their posts or comments in your feed.
      </Text>
      <Text style={styles.dialogText}>They won’t know you muted them.</Text>
      <Text style={styles.dialogText}>They can still see and interact with your posts.</Text>
      <Text style={styles.dialogText}>
        It’s low-key. It’s chill. It’s temporary if you want it to be.
      </Text>
      <Text style={styles.dialogText}>Ready to mute?</Text>
    </DialogShell>
  );
}

export const reportReasonList = [
  'It’s spam',
  'I just don’t like it (No judgement...)',
  'Nudity or sexual activity',
  'Hate speech or symbols',
  'Bullying or harassment',
  'False information',
  'Scam or fraud',
  'Violence or dangerous organizations',
  'Intellectual property violation',
  'Sale of illegal or regulated goods',
  'Suicide or self-injury',
  'Eating disorders',
];

export function ReportDialog({
  visible,
  username,
  onCancel,
  onSubmit,
}: {
  visible: boolean;
  username: string;
  onCancel: () => void;
  onSubmit: (reason: string, details: string) => void;
}) {
  const [reason, setReason] = useState<string | null>(null);
  const [details, setDetails] = useState('');
  const close = () => {
    setReason(null);
    setDetails('');
    onCancel();
  };
  return (
    <DialogShell
      visible={visible}
      title="Report User"
      onClose={close}
      footer={
        <>
          <DialogButton
            label="Submit Report"
            color={colors.primary}
            disabled={!reason}
            onPress={() => {
              if (!reason) return;
              onSubmit(reason, details.trim());
              setReason(null);
              setDetails('');
            }}
          />
          <DialogButton label="Cancel" onPress={close} />
        </>
      }
    >
      <Text style={styles.dialogHeading}>🚨 Report @{username}?</Text>
      <Text style={styles.dialogText}>
        If someone’s behaviour crosses the line — harassment, hate speech, spam, anything that makes
        Moodflik less safe — please let us know.
      </Text>
      <Text style={styles.dialogText}>✅ Reports are confidential.</Text>
      <Text style={styles.dialogText}>✅ Our Trust & Safety team reviews every report.</Text>
      <Text style={styles.dialogText}>
        ✅ Blocking is a separate action — you can block them, too, if you’d like.
      </Text>
      <Text style={styles.dialogQuestion}>Why are you reporting @{username}?</Text>
      {reportReasonList.map((item) => (
        <Pressable
          key={item}
          accessibilityRole="radio"
          accessibilityState={{ selected: reason === item }}
          onPress={() => setReason(item)}
          style={styles.radioRow}
        >
          <View style={[styles.radio, reason === item && { borderColor: colors.primary }]}>
            {reason === item && <View style={styles.radioDot} />}
          </View>
          <Text style={styles.radioLabel}>{item}</Text>
        </Pressable>
      ))}
      <Text style={styles.dialogCaption}>
        (Choose one and optionally describe what happened below.)
      </Text>
      <Text style={styles.dialogQuestion}>Tell us more (optional)</Text>
      <TextInput
        value={details}
        onChangeText={setDetails}
        multiline
        maxLength={200}
        style={styles.dialogInput}
        accessibilityLabel="Tell us more"
      />
      <Text style={styles.dialogCaption}>
        We’re here to keep Moodflik safe and welcoming for everyone. Thanks for speaking up. 🌈
      </Text>
    </DialogShell>
  );
}

export function PostCard({
  post,
  onComment,
  onRemoved,
  onChanged,
  showFollow = true,
}: {
  post: Post;
  onComment?: () => void;
  /** Called when the post should disappear from the list (deleted, muted author, blocked author). */
  onRemoved?: (postId: string) => void;
  onChanged?: (post: Post) => void;
  showFollow?: boolean;
}) {
  const [reaction, setReaction] = useState(post.reacted);
  const [likes, setLikes] = useState(post.likes);
  const [dislikes, setDislikes] = useState(post.dislikes);
  const [saved, setSaved] = useState(!!post.favourite);
  const [whyOpen, setWhyOpen] = useState(false);
  const [whyLikes, setWhyLikes] = useState(post.whyLikes ?? 0);
  const [whyDislikes, setWhyDislikes] = useState(post.whyDislikes ?? 0);
  const [whyReaction, setWhyReaction] = useState(post.whyReacted);
  const whyComments = post.whyComments ?? 0;
  const subscribeCommentsCount = useCallback(
    (notify: () => void) => commentsService.subscribeCount(post.id, notify),
    [post.id],
  );
  const getCommentsCount = useCallback(
    () => commentsService.cachedCount(post.id) ?? post.comments,
    [post.id, post.comments],
  );
  const commentsCount = useSyncExternalStore(
    subscribeCommentsCount,
    getCommentsCount,
    getCommentsCount,
  );
  const [follow, setFollow] = useFollowState(post.author);
  const [askedWhy, setAskedWhy] = useState(
    () => !!post.hasWhyQuestion || askedWhyPosts.has(post.id),
  );
  const [agreeBurst, setAgreeBurst] = useState(0);
  const [disagreeBurst, setDisagreeBurst] = useState(0);
  const [savedBurst, setSavedBurst] = useState(0);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (tapTimer.current) clearTimeout(tapTimer.current);
    },
    [],
  );
  const [menu, setMenu] = useState<
    'none' | 'options' | 'report' | 'delete' | 'mute' | 'block' | 'unfollow'
  >('none');
  const [note, setNote] = useState('');
  const hideAskWhy = askedWhy || !!post.hasWhyQuestion || askedWhyPosts.has(post.id);
  const dislike = post.type ? post.type === 'dislike' : isDislikeMood(post.mood);
  const tint = dislike ? colors.danger : colors.success;
  const soft = dislike ? colors.dangerSoft : colors.successSoft;
  const reacted = reaction === 'like';
  const disliked = reaction === 'dislike';
  const isMine = !!post.mine;
  const { compact } = useResponsive();

  useEffect(() => {
    void commentsService.count(post.id).catch((reason: unknown) => {
      console.error('Unable to verify comment count', reason);
    });
  }, [post.id]);

  useEffect(() => {
    const update = (postId: string) => {
      if (postId === post.id) setAskedWhy(true);
    };
    askedWhySubscribers.add(update);
    return () => {
      askedWhySubscribers.delete(update);
    };
  }, [post.id]);

  const fail = (reason: unknown, fallback: string) => {
    console.error(fallback, reason);
    setNote(reason instanceof Error ? reason.message : fallback);
  };

  const toggleReaction = async (kind: 'like' | 'dislike') => {
    const previous = { reaction, likes, dislikes };
    const removing = reaction === kind;
    setReaction(removing ? undefined : kind);
    setLikes((value) =>
      Math.max(0, value + (kind === 'like' ? (removing ? -1 : 1) : reaction === 'like' ? -1 : 0)),
    );
    setDislikes((value) =>
      Math.max(
        0,
        value + (kind === 'dislike' ? (removing ? -1 : 1) : reaction === 'dislike' ? -1 : 0),
      ),
    );
    if (!removing) (kind === 'like' ? setAgreeBurst : setDisagreeBurst)((value) => value + 1);
    try {
      const fresh = await feedService.toggleReaction(post.id, kind);
      setLikes(fresh.likes);
      setDislikes(fresh.dislikes);
    } catch (reason: unknown) {
      setReaction(previous.reaction);
      setLikes(previous.likes);
      setDislikes(previous.dislikes);
      fail(reason, 'We could not save your reaction.');
    }
  };
  // One tap on the Moodflik heart agrees; a quick second tap disagrees.
  const onHeartPress = () => {
    if (tapTimer.current) {
      clearTimeout(tapTimer.current);
      tapTimer.current = null;
      void toggleReaction('dislike');
      return;
    }
    tapTimer.current = setTimeout(() => {
      tapTimer.current = null;
      void toggleReaction('like');
    }, 280);
  };
  const toggleSaved = async () => {
    const previous = saved;
    setSaved(!previous);
    if (!previous) setSavedBurst((value) => value + 1);
    try {
      await feedService.toggleFavourite(post.id);
    } catch (reason: unknown) {
      setSaved(previous);
      fail(reason, 'We could not update your favourites.');
    }
  };
  const toggleFollow = async () => {
    const previous = follow;
    try {
      if (previous === 'none') {
        setFollow(await profileService.follow(post.author.id));
      } else {
        setFollow('none');
        await profileService.unfollow(post.author.id);
      }
    } catch (reason: unknown) {
      setFollow(previous);
      fail(reason, 'We could not update that follow.');
    }
  };
  const sharePost = async () => {
    try {
      const result = await Share.share({
        message: [
          `Hey, check out this mood on Moodflik\n${SHARE_BASE_URL}/post/${post.id}`,
          '',
          'Download Moodflik:',
          `Google Play: ${PLAY_STORE_URL}`,
          `App Store: ${APP_STORE_URL}`,
        ].join('\n'),
      });
      if (result.action === Share.sharedAction) await feedService.share(post.id);
    } catch (reason: unknown) {
      fail(reason, 'We could not share this post.');
    }
  };
  const reactToWhy = async (type: 'like' | 'dislike') => {
    const previous = {
      reaction: whyReaction,
      likes: whyLikes,
      dislikes: whyDislikes,
    };
    const nextReaction = previous.reaction === type ? undefined : type;
    setWhyReaction(nextReaction);
    setWhyLikes((value) =>
      Math.max(
        0,
        value + (type === 'like' ? (nextReaction ? 1 : -1) : previous.reaction === 'like' ? -1 : 0),
      ),
    );
    setWhyDislikes((value) =>
      Math.max(
        0,
        value +
          (type === 'dislike' ? (nextReaction ? 1 : -1) : previous.reaction === 'dislike' ? -1 : 0),
      ),
    );
    try {
      const fresh = await askWhyService.reactToWhy(post.id, type);
      setWhyLikes(fresh.likes);
      setWhyDislikes(fresh.dislikes);
    } catch (reason: unknown) {
      setWhyReaction(previous.reaction);
      setWhyLikes(previous.likes);
      setWhyDislikes(previous.dislikes);
      fail(reason, 'We could not save your reaction.');
    }
  };
  const run = async (work: () => Promise<void>, fallback: string, removes = false) => {
    try {
      await work();
      if (removes) onRemoved?.(post.id);
    } catch (reason: unknown) {
      fail(reason, fallback);
    }
  };

  const optionActions: MenuAction[] = isMine
    ? [
        { label: 'Edit post', onPress: () => router.push(`/edit-post?postId=${post.id}`) },
        {
          label: post.askWhy === false ? 'Allow Ask Why' : 'Turn off Ask Why',
          onPress: () =>
            void run(async () => {
              const enabled = await postService.toggleAskWhy(post.id);
              onChanged?.({ ...post, askWhy: enabled });
            }, 'We could not update Ask Why.'),
        },
        { label: 'Delete post', tone: 'danger', onPress: () => setMenu('delete') },
      ]
    : [
        {
          label: `Mute @${post.author.username}`,
          onPress: () => setMenu('mute'),
        },
        { label: `Report @${post.author.username}`, onPress: () => setMenu('report') },
        {
          label: `Block @${post.author.username}`,
          tone: 'danger',
          onPress: () => setMenu('block'),
        },
      ];

  return (
    <View style={[styles.postCard, compact && styles.postCardCompact]}>
      <View style={[styles.postAuthor, compact && { gap: spacing.sm }]}>
        <Pressable
          onPress={() =>
            router.push(isMine ? '/profile' : `/user-profile?userId=${post.author.id}`)
          }
        >
          <Avatar user={post.author} size={compact ? 38 : 44} />
        </Pressable>
        <View style={styles.authorCopy}>
          <Text style={styles.authorName} numberOfLines={1}>
            {post.author.displayName}
          </Text>
          <Text style={styles.username} numberOfLines={1}>
            @{post.author.username}
          </Text>
          {!!post.edited && <Text style={styles.time}>Edited</Text>}
        </View>
        {showFollow && !isMine && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              follow === 'approved'
                ? 'Unfollow'
                : follow === 'pending'
                  ? 'Cancel request'
                  : 'Follow'
            }
            hitSlop={6}
            onPress={() => (follow === 'none' ? void toggleFollow() : setMenu('unfollow'))}
            style={[styles.followPill, follow !== 'none' && styles.followPillOn]}
          >
            <Icon
              name={follow === 'none' ? 'personAdd' : 'check'}
              size={16}
              color={follow === 'none' ? colors.primary : colors.white}
            />
          </Pressable>
        )}
        <AppIconButton label="Post options" onPress={() => setMenu('options')}>
          <Icon name="more" size={20} color={colors.muted} />
        </AppIconButton>
      </View>

      <Text maxFontSizeMultiplier={1.3} style={[styles.mood, compact && styles.moodCompact]}>
        {post.mood}
      </Text>

      <View style={[styles.bubble, { backgroundColor: tint }]}>
        <Text style={styles.bubbleText}>{post.content}</Text>
        {post.media?.[0] && post.media[0].type === 'image' && (
          <Image source={{ uri: post.media[0].uri }} style={styles.bubbleMedia} />
        )}
        {post.media?.[0] && post.media[0].type === 'video' && <PostVideo uri={post.media[0].uri} />}
      </View>

      {whyOpen && !!post.why && (
        <View style={[styles.whyBox, { backgroundColor: soft, borderLeftColor: tint }]}>
          <Text style={[styles.whyLabel, { color: tint }]}>Why?</Text>
          <Text style={styles.whyText}>{post.why}</Text>
          <View style={styles.whyActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Agree with this reason"
              accessibilityState={{ selected: whyReaction === 'like' }}
              onPress={() => void reactToWhy('like')}
              style={[
                styles.whyReact,
                whyReaction === 'like' && { backgroundColor: colors.successSoft },
              ]}
            >
              <Icon name="heart" size={15} color={colors.success} />
              <Text style={styles.actionCount}>{whyLikes}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Disagree with this reason"
              accessibilityState={{ selected: whyReaction === 'dislike' }}
              onPress={() => void reactToWhy('dislike')}
              style={[
                styles.whyReact,
                whyReaction === 'dislike' && { backgroundColor: colors.dangerSoft },
              ]}
            >
              <FlipHeart size={15} color={colors.danger} />
              <Text style={styles.actionCount}>{whyDislikes}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Comments on this Why insight"
              onPress={() => router.push(`/comments?postId=${post.id}&mode=why`)}
              style={styles.whyReact}
            >
              <WhyCommentIcon size={18} color={colors.muted} />
              <Text style={styles.actionCount}>({whyComments})</Text>
            </Pressable>
          </View>
        </View>
      )}

      {!!note && <Text style={styles.postNote}>{note}</Text>}

      <View style={[styles.postActions, compact && { gap: 0 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Agree"
          accessibilityHint="Double tap quickly to disagree"
          accessibilityState={{ selected: reacted }}
          onPress={onHeartPress}
          style={[styles.actionPill, reacted && { backgroundColor: colors.successSoft }]}
        >
          <LogoIcon kind={reacted ? 'agreed' : 'neutral'} size={18} />
          <Text style={[styles.actionCount, reacted && { color: colors.success }]}>{likes}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Disagree"
          accessibilityState={{ selected: disliked }}
          onPress={() => void toggleReaction('dislike')}
          style={[styles.actionPill, disliked && { backgroundColor: colors.dangerSoft }]}
        >
          <LogoIcon kind={disliked ? 'disagreed' : 'neutral'} size={18} />
          <Text style={[styles.actionCount, disliked && { color: colors.danger }]}>{dislikes}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="View comments"
          onPress={onComment}
          style={styles.actionPill}
        >
          <Icon name="comment" size={18} color={colors.muted} />
          <Text style={styles.actionCount}>{commentsCount}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={saved ? 'Remove from favourites' : 'Save to favourites'}
          onPress={() => void toggleSaved()}
          style={[styles.actionPill, saved && { backgroundColor: colors.primary }]}
        >
          <Icon name="bookmark" size={18} color={saved ? colors.white : colors.muted} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Share post"
          onPress={() => void sharePost()}
          style={styles.actionPill}
        >
          <Icon name="share" size={18} color={colors.muted} />
        </Pressable>
        {post.why && (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: whyOpen }}
            onPress={() => setWhyOpen((value) => !value)}
            style={[styles.whyButton, styles.whyButtonEnd]}
          >
            <Text style={styles.whyButtonText}>Why?</Text>
            <View style={{ transform: [{ rotate: whyOpen ? '180deg' : '0deg' }] }}>
              <Icon name="chevronDown" size={16} />
            </View>
          </Pressable>
        )}
        {post.askWhy !== false && !hideAskWhy && !isMine && (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/ask-why-threads?postId=${post.id}`)}
            style={[styles.whyButton, styles.whyButtonEnd]}
          >
            <Text style={styles.whyButtonText}>Ask why</Text>
          </Pressable>
        )}
      </View>

      <FloatingHearts trigger={agreeBurst} color={colors.success} label="Agree" />
      <FloatingHearts trigger={disagreeBurst} color={colors.danger} label="Disagree" flip />
      <FloatingHearts trigger={savedBurst} color={colors.primary} label="Favourites" count={0} />
      <ActionMenu
        visible={menu === 'options'}
        title="Post options"
        actions={optionActions}
        onClose={() => setMenu('none')}
      />
      <ReportDialog
        visible={menu === 'report'}
        username={post.author.username}
        onCancel={() => setMenu('none')}
        onSubmit={(reason, details) => {
          setMenu('none');
          void run(async () => {
            await feedService.report(post.id, details ? `${reason}: ${details}` : reason);
            setNote('Thanks. This post has been reported to the Moodflik team.');
          }, 'We could not report this post.');
        }}
      />
      <MuteDialog
        visible={menu === 'mute'}
        username={post.author.username}
        onCancel={() => setMenu('none')}
        onConfirm={() => {
          setMenu('none');
          void run(() => profileService.mute(post.author.id), 'We could not mute this user.', true);
        }}
      />
      <BlockDialog
        visible={menu === 'block'}
        username={post.author.username}
        onCancel={() => setMenu('none')}
        onConfirm={() => {
          setMenu('none');
          void run(
            () => profileService.block(post.author.id),
            'We could not block this user.',
            true,
          );
        }}
      />
      <ActionMenu
        visible={menu === 'unfollow'}
        title={
          follow === 'pending' ? 'Cancel follow request?' : `Unfollow @${post.author.username}?`
        }
        actions={[
          {
            label: follow === 'pending' ? 'Cancel request' : 'Unfollow',
            tone: 'danger',
            onPress: () => void toggleFollow(),
          },
          { label: 'Keep', onPress: () => undefined },
        ]}
        onClose={() => setMenu('none')}
      />
      <ActionMenu
        visible={menu === 'delete'}
        title="Delete this post?"
        actions={[
          {
            label: 'Yes, delete it',
            tone: 'danger',
            onPress: () =>
              void run(() => postService.remove(post.id), 'We could not delete this post.', true),
          },
          { label: 'Keep it', onPress: () => undefined },
        ]}
        onClose={() => setMenu('none')}
      />
    </View>
  );
}

export function PostActions({ post, onComment }: { post: Post; onComment?: () => void }) {
  return <PostCard post={post} onComment={onComment} />;
}

export function CommentItem({ comment }: { comment: Comment }) {
  return (
    <View style={styles.commentRow}>
      <Avatar user={comment.author} size={36} />
      <View style={styles.commentBubble}>
        <Text style={styles.authorName}>
          {comment.author.displayName}{' '}
          <Text style={styles.username}>@{comment.author.username}</Text>
        </Text>
        <AppText>{comment.body}</AppText>
        <AppText variant="caption" color={colors.muted}>
          {comment.createdAt}
        </AppText>
      </View>
    </View>
  );
}

export function ThreadItem({ thread, onPress }: { thread: Thread; onPress: () => void }) {
  // Colour comes from which side the post lives on, never from guessing at the wording.
  const dislike = thread.post.type ? thread.post.type === 'dislike' : isDislikeMood(thread.title);
  const tint = dislike ? colors.danger : colors.success;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.threadTop}>
        <Avatar user={thread.post.author} size={40} defaultPhoto />
        <View style={{ flex: 1 }}>
          <AppText variant="h3" color={tint}>
            {thread.title}
          </AppText>
          <AppText variant="caption" color={colors.muted}>
            {thread.comments} comments
          </AppText>
        </View>
        <Icon name="chevronRight" size={18} color={colors.muted} />
      </View>
      <View style={[styles.bubble, { backgroundColor: tint }]}>
        <Text numberOfLines={3} style={styles.bubbleText}>
          {thread.post.content}
        </Text>
      </View>
      {!!thread.post.why && (
        <View style={styles.threadWhy}>
          <AppText variant="caption" color={tint}>
            Why?
          </AppText>
          <AppText numberOfLines={3}>{thread.post.why}</AppText>
        </View>
      )}
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */
/* Notifications & messages                                            */
/* ------------------------------------------------------------------ */

const notificationIcon: Record<string, { icon: IconName; color: string }> = {
  reaction: { icon: 'heart', color: colors.success },
  follow: { icon: 'personAdd', color: colors.primary },
  'follow-request': { icon: 'personAdd', color: colors.primary },
  comment: { icon: 'comment', color: colors.primary },
  favourite: { icon: 'bookmark', color: colors.primary },
  message: { icon: 'chat', color: colors.primary },
  'message-request': { icon: 'chat', color: colors.primary },
  mention: { icon: 'tag', color: colors.primary },
  thread: { icon: 'help', color: colors.primary },
  post: { icon: 'mood', color: colors.success },
};

export function NotificationItem({
  item,
  onPress,
  onAccept,
  onDecline,
}: {
  item: Notification;
  onPress?: () => void;
  onAccept?: () => Promise<void>;
  onDecline?: () => Promise<void>;
}) {
  const meta = notificationIcon[item.kind ?? 'reaction'] ?? notificationIcon.reaction;
  const [handled, setHandled] = useState<'accepted' | 'declined' | null>(null);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.notification,
        !item.read && styles.notificationUnread,
        pressed && styles.pressedRow,
      ]}
    >
      <View>
        {item.actor ? (
          <Avatar user={item.actor} size={46} defaultPhoto />
        ) : (
          <View style={styles.avatar} />
        )}
        <View style={[styles.notificationBadge, { backgroundColor: meta.color }]}>
          <Icon name={meta.icon} size={11} color={colors.white} />
        </View>
      </View>
      <View style={styles.listCopy}>
        <Text style={styles.notificationText}>
          {item.actor && <Text style={styles.notificationActor}>@{item.actor.username} </Text>}
          {item.title}
        </Text>
        {!!item.body && (
          <Text style={styles.notificationBody} numberOfLines={1}>
            “{item.body}”
          </Text>
        )}
        <Text style={styles.time}>{item.time}</Text>
        {item.kind === 'follow-request' &&
          (handled ? (
            <Text style={styles.hint}>Request {handled}</Text>
          ) : (
            <View style={styles.inlineButtons}>
              <Button
                label="Accept"
                size="sm"
                onPress={() => void onAccept?.().then(() => setHandled('accepted'))}
              />
              <Button
                label="Decline"
                size="sm"
                variant="soft"
                onPress={() => void onDecline?.().then(() => setHandled('declined'))}
              />
            </View>
          ))}
      </View>
      {!item.read && <View style={styles.unreadDot} />}
    </Pressable>
  );
}

export function MessageBubble({ message, mine = false }: { message: Message; mine?: boolean }) {
  return (
    <View style={[styles.messageBubble, mine && styles.messageBubbleMine]}>
      <AppText color={mine ? colors.white : colors.text}>{message.body}</AppText>
      <AppText variant="caption" color={mine ? colors.primarySoft : colors.muted}>
        {message.createdAt}
      </AppText>
    </View>
  );
}

export function ConversationItem({
  conversation,
  onPress,
}: {
  conversation: Conversation;
  onPress: () => void;
}) {
  const unread = conversation.unreadCount > 0;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.listRow, pressed && styles.pressedRow]}
    >
      <Avatar user={conversation.participant} size={50} />
      <View style={styles.listCopy}>
        <View style={styles.rowBetween}>
          <AppText variant="h3" color={colors.darkText}>
            {conversation.participant.displayName}
          </AppText>
          <AppText variant="caption" color={unread ? colors.primary : colors.muted}>
            {conversation.updatedAt}
          </AppText>
        </View>
        <View style={styles.rowBetween}>
          <AppText
            variant="caption"
            color={unread ? colors.darkText : colors.muted}
            numberOfLines={1}
            style={{ flex: 1 }}
          >
            {conversation.lastMessage}
          </AppText>
          {unread && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{conversation.unreadCount}</Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

function PostVideo({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri);
  return (
    <VideoView
      player={player}
      style={styles.bubbleMedia}
      contentFit="contain"
      nativeControls
      accessibilityLabel="Post video"
    />
  );
}

export function Composer({
  value,
  onChangeText,
  onSend,
  placeholder,
  sending = false,
}: {
  value: string;
  onChangeText: (value: string) => void;
  onSend: () => void;
  placeholder: string;
  /** True while a message is being sent: Send is disabled so a second tap cannot repeat it. */
  sending?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        style={styles.composerInput}
        multiline
        accessibilityLabel={placeholder}
      />
      <AppIconButton label="Send" tone="solid" onPress={onSend} disabled={sending}>
        <Icon name="send" size={18} color={colors.white} />
      </AppIconButton>
    </View>
  );
}

export function BottomActionBar({ children }: PropsWithChildren) {
  return <View style={styles.bottomActionBar}>{children}</View>;
}

export function MenuRow({
  icon,
  label,
  onPress,
  tone = 'primary',
  last = false,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  tone?: 'primary' | 'danger';
  last?: boolean;
}) {
  const main = tone === 'danger' ? colors.danger : colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuRow,
        !last && styles.menuRowBorder,
        pressed && styles.pressedRow,
      ]}
    >
      <View
        style={[
          styles.menuIcon,
          { backgroundColor: tone === 'danger' ? colors.dangerSoft : colors.primarySoft },
        ]}
      >
        <Icon name={icon} size={18} color={main} />
      </View>
      <Text style={[styles.menuLabel, tone === 'danger' && { color: colors.danger }]}>{label}</Text>
      <Icon name="chevronRight" size={18} color={colors.lightGray} />
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */
/* States                                                              */
/* ------------------------------------------------------------------ */

export function StateView({
  type,
  message,
}: {
  type: 'loading' | 'empty' | 'error';
  message: string;
}) {
  return (
    <View style={styles.state}>
      {type === 'loading' ? (
        <ActivityIndicator color={colors.primary} size="large" />
      ) : (
        <View style={styles.stateIcon}>
          <Icon name={type === 'error' ? 'info' : 'mood'} size={30} />
        </View>
      )}
      <Text style={styles.stateText}>{message}</Text>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Styles                                                              */
/* ------------------------------------------------------------------ */

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  screenContent: {
    width: '100%',
    maxWidth: layout.contentMaxWidth,
    alignSelf: 'center',
    padding: spacing.lg,
    gap: spacing.lg,
  },
  screenContentFlush: { padding: 0 },
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  pressedRow: { backgroundColor: colors.primarySoft },

  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    ...layout.shadow,
  },
  cardFlush: { padding: 0, overflow: 'hidden', gap: 0 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.lighterGray, width: '100%' },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },

  chip: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
  },
  chipText: { fontFamily: fonts.nunitoSemiBold, fontSize: 14 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },

  header: {
    height: 60,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
  },
  headerSide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minWidth: 88,
    zIndex: 1,
  },
  headerSideSmall: { gap: 6, minWidth: 78 },
  headerSideRight: { justifyContent: 'flex-end' },
  headerLogoWrap: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: { width: 130, height: 40 },
  logoSmall: { width: 100, height: 32 },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    ...layout.shadow,
    shadowOpacity: 0.06,
  },
  headerButtonSmall: { width: 36, height: 36, borderRadius: 18 },
  headerBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.danger,
    borderWidth: 2,
    borderColor: colors.background,
  },

  tabsWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.lg },
  tabs: {
    height: layout.tabBarHeight,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    ...layout.shadowStrong,
  },
  tabsCompact: { height: 56, paddingHorizontal: 4 },
  tab: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'center' },
  tabIconCompact: { width: 38, height: 38, borderRadius: 19 },
  tabAddCompact: { width: 44, height: 44, borderRadius: 22 },
  rail: {
    width: RAIL_WIDTH - spacing.md,
    marginLeft: spacing.md,
    marginTop: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'space-between',
    ...layout.shadowStrong,
  },
  railLogo: { width: 40, height: 40, borderRadius: 12 },
  railItems: { alignItems: 'center', gap: spacing.sm },
  railItem: { alignItems: 'center', gap: 2, minWidth: 64 },
  railLabel: { fontFamily: fonts.nunitoSemiBold, fontSize: 11, color: 'rgba(255,255,255,0.75)' },
  railLabelActive: { color: colors.white, fontFamily: fonts.nunitoBold },
  tabIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconActive: { backgroundColor: colors.white },
  tabAdd: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    marginHorizontal: spacing.xs,
  },
  tabBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.danger,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  badgeText: { color: colors.white, fontFamily: fonts.nunitoBold, fontSize: 10, lineHeight: 13 },

  button: {
    minHeight: 52,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
  },
  buttonSmall: { minHeight: 36, borderRadius: radius.pill, paddingHorizontal: spacing.lg },
  buttonPrimary: { backgroundColor: colors.primary, ...layout.shadow, shadowOpacity: 0.22 },
  buttonOutline: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.primary },
  buttonSoft: { backgroundColor: colors.primarySoft },
  buttonText: {
    backgroundColor: 'transparent',
    paddingHorizontal: spacing.sm,
    minHeight: layout.touchTarget,
  },
  buttonLabel: { fontFamily: fonts.nunitoBold, fontSize: 17 },
  buttonLabelSmall: { fontSize: 14 },
  disabled: { opacity: 0.5 },

  inputWrap: { gap: 6 },
  inputLabel: { ...typography.label, color: colors.darkText, marginLeft: 2 },
  inputField: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.lighterGray,
  },
  inputFieldMultiline: { alignItems: 'flex-start', paddingVertical: spacing.sm },
  inputFocused: { borderColor: colors.primary, backgroundColor: colors.surface },
  inputError: { borderColor: colors.danger },
  input: {
    flex: 1,
    minHeight: 50,
    color: colors.darkText,
    fontFamily: fonts.nunitoRegular,
    fontSize: 16,
  },
  inputMultiline: { minHeight: 96, textAlignVertical: 'top', paddingTop: spacing.sm },
  hint: { ...typography.caption, color: colors.muted, marginLeft: 2 },
  error: { ...typography.caption, color: colors.danger, marginLeft: 2 },

  checkboxRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxChecked: { backgroundColor: colors.primary },

  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },

  modalBackdrop: { flex: 1, backgroundColor: colors.overlay },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.xl,
    paddingTop: spacing.md,
    gap: spacing.lg,
  },
  modalHandle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.lighterGray,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },

  searchBar: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    ...layout.shadow,
    shadowOpacity: 0.05,
  },
  searchInput: {
    flex: 1,
    minHeight: 48,
    color: colors.darkText,
    fontFamily: fonts.nunitoRegular,
    fontSize: 16,
  },

  moodTiles: { flexDirection: 'row', gap: spacing.md },
  moodTile: {
    flex: 1,
    minHeight: 120,
    borderRadius: radius.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  moodTileText: {
    flex: 1,
    fontFamily: fonts.nunitoSemiBold,
    fontSize: 17,
    lineHeight: 24,
    color: colors.white,
  },
  moodTileEmoji: { width: 30, height: 30 },
  moodSelect: {
    borderWidth: 1,
    borderColor: colors.lighterGray,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  moodSelectText: { ...typography.body, color: colors.text },
  moodOption: { paddingHorizontal: spacing.md, paddingVertical: spacing.lg },
  moodOptionDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.muted,
  },
  moodOptionText: { ...typography.body, color: colors.darkText },
  moodBar: { height: SLIDER_HEIGHT, justifyContent: 'center' },
  moodBarTrack: {
    height: SLIDER_BAR,
    borderRadius: SLIDER_BAR / 2,
    overflow: 'hidden',
    backgroundColor: colors.primaryLight,
  },
  moodBarHalf: { position: 'absolute', top: 0, bottom: 0, width: '50%' },
  moodBarThumb: {
    position: 'absolute',
    top: (SLIDER_HEIGHT - SLIDER_THUMB) / 2,
    width: SLIDER_THUMB,
    height: SLIDER_THUMB,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodBarThumbFill: { borderRadius: SLIDER_THUMB / 2 },

  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  avatarRing: { borderWidth: 4, borderColor: colors.surface },
  avatarText: { color: colors.primary, fontFamily: fonts.nunitoBold },

  listRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  listCopy: { flex: 1, gap: 2 },
  profileHeader: { alignItems: 'center', gap: spacing.xs },
  floatingHearts: {
    position: 'absolute',
    left: spacing.lg + 8,
    bottom: spacing.lg + 8,
    width: 0,
    height: 0,
  },
  floatingHeart: { position: 'absolute', left: 0, bottom: 0 },
  dialogBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '88%',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  dialogHeader: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.lighterGray,
  },
  dialogTitle: { fontFamily: fonts.nunitoBold, fontSize: 18, color: colors.darkText },
  dialogBody: { padding: spacing.lg, gap: spacing.md },
  dialogText: { ...typography.body, color: colors.text },
  dialogBullet: { paddingLeft: spacing.sm },
  dialogHeading: { fontFamily: fonts.nunitoBold, fontSize: 20, color: colors.darkText },
  dialogQuestion: { fontFamily: fonts.nunitoBold, fontSize: 15, color: colors.darkText },
  dialogCaption: { ...typography.caption, color: colors.muted },
  dialogInput: {
    minHeight: 84,
    borderWidth: 1,
    borderColor: colors.lighterGray,
    borderRadius: radius.sm,
    padding: spacing.sm,
    textAlignVertical: 'top',
    color: colors.text,
  },
  dialogFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.lighterGray,
  },
  dialogButton: {
    minHeight: 40,
    minWidth: 92,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogButtonText: { fontFamily: fonts.nunitoBold, fontSize: 15, color: colors.text },
  radioRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 32 },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.primary },
  radioLabel: { ...typography.body, color: colors.text, flexShrink: 1 },
  floatingWord: {
    position: 'absolute',
    left: 28,
    bottom: 0,
    fontFamily: fonts.nunitoBold,
    fontSize: 16,
  },
  menuAction: {
    minHeight: layout.touchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
  menuActionText: { fontFamily: fonts.nunitoSemiBold, fontSize: 16, color: colors.darkText },
  whyActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  whyReact: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  postNote: { ...typography.caption, color: colors.muted },
  statRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  statTile: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: 4,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  statTileCompact: { minWidth: '45%' },
  statValue: { fontFamily: fonts.nunitoBold, fontSize: 20, lineHeight: 26 },
  statLabel: { ...typography.caption, color: colors.muted },

  postCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    ...layout.shadow,
  },
  postCardCompact: { padding: spacing.md, borderRadius: radius.md },
  postAuthor: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  authorCopy: { flex: 1 },
  authorName: {
    fontFamily: fonts.nunitoBold,
    fontSize: 15,
    lineHeight: 20,
    color: colors.darkText,
  },
  username: { color: colors.primary, fontFamily: fonts.nunitoRegular },
  time: { ...typography.caption, color: colors.muted },
  followPill: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  followPillOn: { backgroundColor: colors.primary },
  mood: {
    fontFamily: fonts.nunitoMedium,
    fontStyle: 'italic',
    fontSize: 24,
    lineHeight: 36,
    color: colors.darkText,
    marginTop: spacing.xs,
    // Space below the text so descenders (the "g" in "I'm loving") never touch the post box.
    marginBottom: spacing.md,
    paddingBottom: 4,
    paddingRight: 8,
  },
  moodCompact: { fontSize: 19, lineHeight: 30, marginBottom: spacing.md, paddingBottom: 4 },
  bubble: { borderRadius: radius.md, borderTopLeftRadius: 4, padding: spacing.md, gap: spacing.md },
  bubbleText: {
    fontFamily: fonts.nunitoSemiBold,
    fontSize: 16,
    lineHeight: 22,
    color: colors.white,
  },
  bubbleMedia: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: radius.sm,
    backgroundColor: colors.overlay,
  },
  whyBox: {
    borderLeftWidth: 3,
    borderRadius: radius.sm,
    padding: spacing.md,
    gap: 2,
    alignSelf: 'stretch',
    overflow: 'hidden',
  },
  whyLabel: { fontFamily: fonts.nunitoBold, fontSize: 13 },
  whyText: { ...typography.body, color: colors.text },
  postActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  actionPill: {
    minHeight: 36,
    minWidth: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
  },
  actionCount: { fontFamily: fonts.nunitoSemiBold, fontSize: 13, color: colors.muted },
  whyButton: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  whyButtonEnd: { marginLeft: 'auto' },
  whyButtonText: { fontFamily: fonts.nunitoBold, fontSize: 14, color: colors.primary },

  commentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  commentBubble: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderTopLeftRadius: 4,
    padding: spacing.md,
    gap: 2,
  },
  threadTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  threadWhy: {
    marginTop: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    gap: spacing.xs,
  },
  threadIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },

  notification: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  notificationUnread: { backgroundColor: '#FAF6FE' },
  notificationBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  notificationText: { ...typography.body, color: colors.text },
  notificationActor: { fontFamily: fonts.nunitoBold, color: colors.darkText },
  notificationBody: { ...typography.caption, color: colors.muted, fontStyle: 'italic' },
  unreadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
    marginTop: 6,
  },
  inlineButtons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },

  messageBubble: {
    alignSelf: 'flex-start',
    maxWidth: '80%',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    borderBottomLeftRadius: 4,
    backgroundColor: colors.surface,
    gap: 2,
  },
  messageBubbleMine: {
    alignSelf: 'flex-end',
    backgroundColor: colors.primary,
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: 4,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    ...layout.shadow,
  },
  composerInput: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderRadius: 22,
    paddingHorizontal: spacing.lg,
    paddingTop: 11,
    paddingBottom: 11,
    backgroundColor: colors.background,
    color: colors.darkText,
    fontFamily: fonts.nunitoRegular,
    fontSize: 16,
  },
  bottomActionBar: { padding: spacing.md, backgroundColor: colors.surface },

  menuRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  menuRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.lighterGray,
  },
  menuIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: { flex: 1, fontFamily: fonts.nunitoSemiBold, fontSize: 16, color: colors.darkText },

  state: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    gap: spacing.md,
  },
  stateIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  stateText: { ...typography.body, color: colors.muted, textAlign: 'center' },
});

export const commonStyles = styles;
