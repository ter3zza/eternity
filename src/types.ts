export type TabId = 'products' | 'manuals' | 'subscriptions' | 'services' | 'profile';

export type CategoryId = 'all' | 'telegram' | 'ai' | 'discord' | 'rust' | 'roblox' | 'pc' | (string & {});

export type ThemeMode = 'light' | 'dark';

export type AccentColor = 'blue' | 'red' | 'green' | 'mono' | 'violet';

export type PreviewTheme = 'slate' | 'sky' | 'indigo' | 'emerald' | 'amber' | 'steel';

export type TopUpMethod = 'stars';

export type TransactionType = 'deposit' | 'purchase' | 'referral';

export type SupportTopic = 'payment' | 'order' | 'referral' | 'other';

export type PreviewIconKey =
  | 'shield'
  | 'wifi'
  | 'server'
  | 'wrench'
  | 'cpu'
  | 'code'
  | 'gamepad'
  | 'layers'
  | 'sparkles'
  | 'crown';

export interface AccentPreset {
  id: AccentColor;
  label: string;
  swatchLight: string;
  swatchDark: string;
}

export interface StoreConfig {
  name: string;
  tagline: string;
  logoImage: string;
  heroImage: string;
  supportUrl: string;
  supportUsername: string;
  botUsername: string;
  footerCopyright: string;
  referralPercent: number;
}

export interface TabConfig {
  id: TabId;
  label: string;
  heading: string;
  subheading: string;
  emptyTitle: string;
  emptyDescription: string;
}

export interface CategoryConfig {
  id: CategoryId;
  label: string;
  icon:
    | 'grid'
    | 'send'
    | 'telegram'
    | 'brain'
    | 'discord'
    | 'rust'
    | 'roblox'
    | 'message-square'
    | 'flame'
    | 'blocks'
    | 'monitor'
    | 'code'
    | 'shield';
}

export type SubscriptionTier = 'basic' | 'plus' | 'ultra';

export interface SubscriptionPlanMeta {
  tier: SubscriptionTier;
  /** Сколько категорий пользователь может выбрать ('all' = все сразу) */
  categoryLimit: number | 'all';
  /** Включён ли ранний доступ к бета-тестам и новым релизам */
  hasBetaAccess: boolean;
  /** Повышенный процент реферальной программы (если есть) */
  referralBonusPercent?: number;
  /** Можно ли забрать 1 товар бесплатно навсегда */
  hasFreeForeverItem?: boolean;
}

export interface ActiveSubscription {
  planId: string;
  planTitle: string;
  tier: SubscriptionTier;
  selectedCategories: CategoryId[];
  priceStars: number;
  hasBetaAccess: boolean;
  referralBonusPercent?: number;
  hasFreeForeverItem?: boolean;
  freeForeverClaimedItemId?: string | null;
  activatedAt: string;
  expiresAt: string;
}

export interface ItemDelivery {
  /** Имя скачиваемого файла (например, 'rust-fps.cfg', 'win11-clean.ps1', 'guide.txt') */
  fileName: string;
  /** MIME-тип содержимого */
  mimeType: string;
  /** Реальное текстовое содержимое файла для мгновенной выдачи */
  fileContent: string;
  /** Необязательная ссылка на Google Диск или архив */
  googleDriveUrl?: string;
  /** Необязательная прямая ссылка (например, на репозиторий GitHub) */
  externalUrl?: string;
  /** Подпись кнопки для внешней ссылки */
  externalLabel?: string;
  /** Короткая инструкция по установке после покупки */
  installNote?: string;
}

export interface ItemReview {
  id: string;
  itemId: string;
  author: string;
  rating: number;
  text: string;
  createdAt: string;
  isUser?: boolean;
}

export interface CatalogItem {
  id: string;
  tab: Exclude<TabId, 'profile'>;
  category: CategoryId;
  title: string;
  shortDesc: string;
  fullDesc: string;
  features: string[];
  /** Базовая цена в Telegram Stars (0 = бесплатно) */
  priceStars: number;
  rating: number;
  badge?: string;
  updatedAt?: string;
  image?: string;
  /** Режим отображения картинки: 'cover' (по умолчанию) или 'contain' для логотипов */
  imageFit?: 'cover' | 'contain';
  /** Необязательное затемнение краёв картинки для бесшовного слияния с чёрным фоном */
  imageBlend?: 'none' | 'radial-dark';
  previewTheme?: PreviewTheme;
  previewIcon?: PreviewIconKey;
  buyUrl: string;
  ctaLabel?: string;
  /** Данные реальной выдачи после покупки */
  delivery?: ItemDelivery;
  /** Метаданные тарифа подписки */
  subscription?: SubscriptionPlanMeta;
  /** Стартовые отзывы о товаре */
  reviews?: ItemReview[];
}

export interface WalletTransaction {
  id: string;
  type: TransactionType;
  title: string;
  subtitle: string;
  amountStars: number;
  createdAt: string;
}

export interface UserSettings {
  accentColor: AccentColor;
  notificationsEnabled: boolean;
}

export interface UserProfileState {
  balanceStars: number;
  invitedCount: number;
  referralEarnedStars: number;
  referralCode: string;
  purchasedIds: string[];
  foreverItemIds: string[];
  activeSubscription: ActiveSubscription | null;
  transactions: WalletTransaction[];
  userReviews: ItemReview[];
  settings: UserSettings;
}

export interface FaqEntry {
  id: string;
  question: string;
  answer: string;
}

export interface TelegramWebAppUser {
  id?: number;
  first_name?: string;
  last_name?: string;
  username?: string;
}

export interface TelegramWebApp {
  initData?: string;
  initDataUnsafe?: {
    user?: TelegramWebAppUser;
  };
  colorScheme?: 'light' | 'dark';
  platform?: string;
  ready: () => void;
  expand: () => void;
  sendData: (data: string) => void;
  openLink?: (url: string, options?: { try_instant_view?: boolean }) => void;
  openTelegramLink?: (url: string) => void;
  openInvoice?: (url: string, callback?: (status: string) => void) => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  HapticFeedback?: {
    impactOccurred: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
    notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
    selectionChanged: () => void;
  };
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp;
    };
  }
}
