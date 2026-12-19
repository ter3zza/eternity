import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, MessageCircle, RotateCcw } from 'lucide-react';
import { BottomNav } from './components/BottomNav';
import { ChannelBonusCard } from './components/ChannelBonusCard';
import { DeliveryModal } from './components/DeliveryModal';
import { HeroBanner } from './components/HeroBanner';
import { ProductCard } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { ProfileView } from './components/ProfileView';
import { SettingsModal } from './components/SettingsModal';
import { StoreHeader } from './components/StoreHeader';
import { TopUpModal } from './components/TopUpModal';
import {
  ACCENT_PRESETS,
  CATEGORIES,
  DEFAULT_PROFILE_STATE,
  ITEMS,
  STORE_CONFIG,
  TABS,
} from './data/items';
import type {
  AccentColor,
  CatalogItem,
  CategoryId,
  TabId,
  ThemeMode,
  UserProfileState,
  UserSettings,
} from './types';
import {
  filterCatalogItems,
  getCategoryCounts,
  getCategoryLabel,
} from './utils/catalog';
import {
  applyBalancePurchase,
  applyClaimUltraFreeItem,
  applyItemReview,
  applySubscriptionPurchase,
  applyTopUp,
  canClaimUltraFreeItem,
  formatStars,
  getItemAverageRating,
  getItemReviews,
  isItemCoveredBySubscription,
  isItemOwnedForever,
  recordPurchasedItem,
} from './utils/profile';
import {
  handleTelegramPurchase,
  handleTelegramTopUp,
  initTelegramWebApp,
  openSafeTelegramUrl,
  syncTelegramChromeColors,
  triggerHaptic,
} from './utils/telegram';
import {
  type ServerUserState,
  adminAddStars,
  buyWithServerBalance,
  checkChannelSubscription,
  claimServerUltraGift,
  createStarsInvoice,
  fetchServerProfile,
  isBackendEnabled,
} from './utils/api';

const THEME_STORAGE_KEY = 'eternity_theme';
const PROFILE_STORAGE_KEY = 'eternity_profile_v3';
const LEGACY_PROFILE_STORAGE_KEY = 'eternity_profile_v2';

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';

  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access errors in restricted webviews.
  }

  return 'dark';
}

const VALID_ACCENTS = new Set<AccentColor>(ACCENT_PRESETS.map((p) => p.id));

function readInitialProfile(): UserProfileState {
  if (typeof window === 'undefined') return DEFAULT_PROFILE_STATE;

  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    const legacyRaw = !raw ? window.localStorage.getItem(LEGACY_PROFILE_STORAGE_KEY) : null;
    const source = raw ?? legacyRaw;
    if (!source) return DEFAULT_PROFILE_STATE;
    const parsed = JSON.parse(source) as Partial<UserProfileState>;
    if (
      typeof parsed.balanceStars === 'number' &&
      Array.isArray(parsed.transactions) &&
      typeof parsed.referralCode === 'string'
    ) {
      const rawSettings = (parsed.settings ?? {}) as Partial<UserSettings>;
      const mergedSettings: UserSettings = {
        accentColor: rawSettings.accentColor ?? DEFAULT_PROFILE_STATE.settings.accentColor,
        notificationsEnabled:
          typeof rawSettings.notificationsEnabled === 'boolean'
            ? rawSettings.notificationsEnabled
            : DEFAULT_PROFILE_STATE.settings.notificationsEnabled,
      };
      if (!raw) {
        mergedSettings.accentColor = DEFAULT_PROFILE_STATE.settings.accentColor;
      } else if (!VALID_ACCENTS.has(mergedSettings.accentColor)) {
        mergedSettings.accentColor = DEFAULT_PROFILE_STATE.settings.accentColor;
      }

      return {
        balanceStars: parsed.balanceStars,
        invitedCount:
          typeof parsed.invitedCount === 'number' ? parsed.invitedCount : 0,
        referralEarnedStars:
          typeof parsed.referralEarnedStars === 'number'
            ? parsed.referralEarnedStars
            : 0,
        referralCode: parsed.referralCode,
        purchasedIds: Array.isArray(parsed.purchasedIds)
          ? parsed.purchasedIds.filter((id): id is string => typeof id === 'string')
          : [],
        foreverItemIds: Array.isArray(parsed.foreverItemIds)
          ? parsed.foreverItemIds.filter((id): id is string => typeof id === 'string')
          : [],
        activeSubscription: parsed.activeSubscription ?? null,
        transactions: parsed.transactions,
        userReviews: Array.isArray(parsed.userReviews) ? parsed.userReviews : [],
        settings: mergedSettings,
      };
    }
  } catch {
    // Ignore malformed saved state.
  }

  return DEFAULT_PROFILE_STATE;
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [profile, setProfile] = useState<UserProfileState>(readInitialProfile);
  const [activeTab, setActiveTab] = useState<TabId>('products');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('all');
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null);
  const [focusReviewOnOpen, setFocusReviewOnOpen] = useState(false);
  const [deliveryItem, setDeliveryItem] = useState<CatalogItem | null>(null);
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [topUpSuggestedStars, setTopUpSuggestedStars] = useState<number | undefined>(
    undefined,
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const inFlightOrderRef = useRef(false);
  const [serverMeta, setServerMeta] = useState<{
    isAdmin: boolean;
    channelBonusClaimed: boolean;
    channelBonusStars: number;
    channelUrl: string | null;
  }>({
    isAdmin: false,
    channelBonusClaimed: false,
    channelBonusStars: 50,
    channelUrl: null,
  });
  const [checkingChannelBonus, setCheckingChannelBonus] = useState(false);

  const applyServerState = (server: ServerUserState) => {
    setProfile((prev) => ({
      ...prev,
      balanceStars: server.balanceStars,
      invitedCount: server.invitedCount,
      referralEarnedStars: server.referralEarnedStars,
      referralCode: server.referralCode,
      purchasedIds: server.purchasedIds,
      foreverItemIds: server.foreverItemIds,
      activeSubscription: server.activeSubscription,
      transactions: server.transactions,
    }));
    setServerMeta({
      isAdmin: Boolean(server.isAdmin),
      channelBonusClaimed: Boolean(server.channelBonusClaimed),
      channelBonusStars: server.channelBonusStars ?? 50,
      channelUrl: server.channelUrl ?? null,
    });
  };

  const refreshServerProfile = async () => {
    if (!isBackendEnabled()) return;
    const server = await fetchServerProfile();
    applyServerState(server);
  };

  useEffect(() => {
    const tgTheme = initTelegramWebApp();
    if (tgTheme) {
      try {
        const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (saved !== 'light' && saved !== 'dark') {
          setTheme(tgTheme);
        }
      } catch {
        setTheme(tgTheme);
      }
    }
    if (isBackendEnabled()) {
      void fetchServerProfile()
        .then(applyServerState)
        .catch(() => {
          // Keep last cached state if server is cold-starting on Render free tier.
        });
    }
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && isBackendEnabled()) {
        void fetchServerProfile()
          .then(applyServerState)
          .catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
    syncTelegramChromeColors(theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage write errors.
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.accent = profile.settings.accentColor;
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage write errors.
    }
  }, [profile]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3200);
  };

  const handleToggleTheme = () => {
    triggerHaptic('selection');
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleSelectTab = (tab: TabId) => {
    if (tab === activeTab) return;
    triggerHaptic('selection');
    setActiveTab(tab);
    setSelectedCategory('all');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSelectCategory = (category: CategoryId) => {
    triggerHaptic('selection');
    setSelectedCategory(category);
  };

  const handleOpenTopUp = (suggested?: number) => {
    triggerHaptic('selection');
    setTopUpSuggestedStars(suggested);
    setTopUpOpen(true);
  };

  const handleConfirmTopUp = async (payload: {
    amountStars: number;
    detailLabel: string;
  }) => {
    if (isBackendEnabled()) {
      try {
        const { invoiceLink } = await createStarsInvoice(payload.amountStars);
        setTopUpOpen(false);
        const tg = window.Telegram?.WebApp;
        if (tg?.openInvoice) {
          tg.openInvoice(invoiceLink, (status) => {
            if (status === 'paid') {
              triggerHaptic('light');
              showToast(`Оплата прошла! +${formatStars(payload.amountStars)}`);
              void refreshServerProfile().catch(() => {});
            } else if (status === 'cancelled') {
              showToast('Оплата отменена');
            } else if (status === 'failed') {
              showToast('Не удалось провести оплату Stars');
            }
          });
          return;
        }
        if (openSafeTelegramUrl(invoiceLink)) {
          showToast('Счёт на оплату Stars открыт в Telegram');
          return;
        }
        showToast('Не удалось открыть счёт Telegram Stars');
        return;
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Ошибка создания счёта Telegram Stars',
        );
        return;
      }
    }

    setProfile((prev) => applyTopUp(prev, payload.amountStars, payload.detailLabel));
    const result = handleTelegramTopUp(payload.amountStars, STORE_CONFIG.botUsername);
    setTopUpOpen(false);
    showToast(
      result.mode === 'fallback'
        ? `Баланс пополнен на ${formatStars(payload.amountStars)}`
        : result.message,
    );
  };

  const handleChangeSettings = (patch: Partial<UserSettings>) => {
    triggerHaptic('selection');
    setProfile((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
    if (patch.accentColor) {
      const preset = ACCENT_PRESETS.find((p) => p.id === patch.accentColor);
      if (preset) {
        showToast(`Акцентный цвет: ${preset.label}`);
      }
    }
  };

  const handleResetLocalData = () => {
    setProfile(DEFAULT_PROFILE_STATE);
    setSettingsOpen(false);
    showToast('Локальный баланс и покупки сброшены');
  };

  const handleBuyDirect = (item: CatalogItem) => {
    if (item.priceStars <= 0 && item.delivery) {
      if (isBackendEnabled()) {
        if (inFlightOrderRef.current) return;
        inFlightOrderRef.current = true;
        void buyWithServerBalance({ itemId: item.id, selectedCategories: [] })
          .then(({ state, dmSent }) => {
            triggerHaptic('light');
            applyServerState(state);
            setSelectedItem(null);
            setDeliveryItem(item);
            showToast(
              dmSent
                ? `Файл «${item.delivery?.fileName}» отправлен в личку бота`
                : `Файл «${item.delivery?.fileName}» готов к скачиванию`,
            );
          })
          .catch((err) => {
            showToast(err instanceof Error ? err.message : 'Ошибка получения файла');
          })
          .finally(() => {
            inFlightOrderRef.current = false;
          });
        return;
      }
      triggerHaptic('light');
      setProfile((prev) => recordPurchasedItem(prev, item.id));
      setSelectedItem(null);
      setDeliveryItem(item);
      showToast(`Файл «${item.delivery.fileName}» готов к скачиванию`);
      return;
    }
    const result = handleTelegramPurchase(item);
    setSelectedItem(null);
    showToast(result.message);
  };

  const handleBuyWithBalance = (
    item: CatalogItem,
    selectedCategories: CategoryId[] = [],
    freeForeverItemId?: string | null,
  ) => {
    const giftItem = freeForeverItemId
      ? ITEMS.find((candidate) => candidate.id === freeForeverItemId && !candidate.subscription) ?? null
      : null;

    if (isBackendEnabled()) {
      if (profile.balanceStars < item.priceStars) {
        const missing = item.priceStars - profile.balanceStars;
        setSelectedItem(null);
        handleOpenTopUp(missing);
        showToast(`Не хватает ${formatStars(missing)} на балансе`);
        return;
      }
      if (inFlightOrderRef.current) return;
      inFlightOrderRef.current = true;
      void buyWithServerBalance({
        itemId: item.id,
        selectedCategories,
        freeForeverItemId: freeForeverItemId ?? null,
      })
        .then(({ state, dmSent }) => {
          triggerHaptic('light');
          applyServerState(state);
          setSelectedItem(null);
          if (item.subscription) {
            showToast(
              giftItem && item.subscription.hasFreeForeverItem
                ? dmSent
                  ? `«${item.title}» активна! «${giftItem.title}» отправлен в бот и закреплён навсегда`
                  : `«${item.title}» активна! «${giftItem.title}» закреплён навсегда`
                : `Подписка «${item.title}» активирована на 30 дней`,
            );
          } else if (item.delivery) {
            setDeliveryItem(item);
            showToast(
              dmSent
                ? `Оплачено! Файл «${item.delivery.fileName}» отправлен в личку бота`
                : `Оплачено! Файл «${item.delivery.fileName}» готов`,
            );
          } else {
            showToast(`Оплачено с баланса: «${item.title}»`);
          }
        })
        .catch((err) => {
          showToast(err instanceof Error ? err.message : 'Ошибка оплаты на сервере');
        })
        .finally(() => {
          inFlightOrderRef.current = false;
        });
      return;
    }

    const outcome = item.subscription
      ? applySubscriptionPurchase(profile, item, selectedCategories, new Date(), giftItem)
      : applyBalancePurchase(profile, item.id, item.title, item.priceStars);
    if (!outcome.ok) {
      setSelectedItem(null);
      handleOpenTopUp(outcome.missingStars);
      showToast(`Не хватает ${formatStars(outcome.missingStars)} на балансе`);
      return;
    }
    triggerHaptic('light');
    setProfile(outcome.next);
    setSelectedItem(null);
    if (item.subscription) {
      showToast(
        giftItem && item.subscription.hasFreeForeverItem
          ? `«${item.title}» активна! «${giftItem.title}» закреплён навсегда`
          : `Подписка «${item.title}» активирована на 30 дней`,
      );
    } else if (item.delivery) {
      setDeliveryItem(item);
      showToast(`Оплачено! Файл «${item.delivery.fileName}» готов`);
    } else {
      showToast(`Оплачено с баланса: «${item.title}»`);
    }
  };

  const handleClaimUltraFreeItem = (item: CatalogItem) => {
    if (isBackendEnabled()) {
      if (inFlightOrderRef.current) return;
      inFlightOrderRef.current = true;
      void claimServerUltraGift(item.id)
        .then(({ state, dmSent }) => {
          triggerHaptic('light');
          applyServerState(state);
          setSelectedItem(null);
          if (item.delivery) {
            setDeliveryItem(item);
          }
          showToast(
            dmSent
              ? `«${item.title}» отправлен в личку бота и закреплён навсегда!`
              : `«${item.title}» закреплён за вами навсегда!`,
          );
        })
        .catch((err) => {
          showToast(err instanceof Error ? err.message : 'Не удалось забрать подарок Ultra');
        })
        .finally(() => {
          inFlightOrderRef.current = false;
        });
      return;
    }
    const outcome = applyClaimUltraFreeItem(profile, item);
    if (!outcome.ok) {
      showToast(outcome.error);
      return;
    }
    triggerHaptic('light');
    setProfile(outcome.next);
    setSelectedItem(null);
    if (item.delivery) {
      setDeliveryItem(item);
    }
    showToast(`«${item.title}» закреплён за вами навсегда!`);
  };

  const handleRequestTopUpFromModal = (missingStars: number) => {
    setSelectedItem(null);
    handleOpenTopUp(missingStars);
  };

  const handleSubmitReview = (
    itemId: string,
    author: string,
    rating: number,
    text: string,
  ) => {
    triggerHaptic('light');
    setProfile((prev) => applyItemReview(prev, itemId, author, rating, text));
    showToast('Спасибо! Ваш отзыв опубликован');
  };

  const handleSupportClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    const opened = openSafeTelegramUrl(STORE_CONFIG.supportUrl);
    if (opened) {
      event.preventDefault();
      showToast(`Открываем ${STORE_CONFIG.supportUsername}`);
    } else {
      showToast(`Контакт ${STORE_CONFIG.supportUsername} скопирован`);
    }
  };

  const handleCheckChannelBonus = async () => {
    if (!isBackendEnabled()) {
      showToast('Проверка подписки на канал работает внутри Telegram-бота');
      return;
    }
    if (checkingChannelBonus) return;
    setCheckingChannelBonus(true);
    try {
      const res = await checkChannelSubscription();
      applyServerState(res.state);
      if (res.awarded) {
        triggerHaptic('light');
      }
      showToast(res.message);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка проверки подписки');
    } finally {
      setCheckingChannelBonus(false);
    }
  };

  const handleAdminAddStars = async (amountStars: number, target?: string) => {
    if (!isBackendEnabled()) {
      showToast('Начисление работает только внутри Telegram-бота');
      return;
    }
    try {
      const res = await adminAddStars(amountStars, target);
      applyServerState(res.state);
      triggerHaptic('light');
      showToast(res.message);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Не удалось начислить звёзды');
    }
  };

  const isProfileTab = activeTab === 'profile';

  const activeTabMeta = useMemo(
    () => TABS.find((t) => t.id === activeTab) ?? TABS[0],
    [activeTab],
  );

  const categoriesWithCounts = useMemo(
    () => getCategoryCounts(ITEMS, CATEGORIES, activeTab),
    [activeTab],
  );

  const visibleItems = useMemo(
    () => filterCatalogItems(ITEMS, activeTab, selectedCategory),
    [activeTab, selectedCategory],
  );

  const claimableGiftItems = useMemo(
    () => ITEMS.filter((item) => !item.subscription),
    [],
  );

  const purchasedItems = useMemo(() => {
    const map = new Map(ITEMS.map((item) => [item.id, item]));
    const combinedIds = Array.from(
      new Set([...(profile.foreverItemIds ?? []), ...profile.purchasedIds]),
    );
    return combinedIds
      .map((id) => map.get(id))
      .filter((item): item is CatalogItem => Boolean(item));
  }, [profile.purchasedIds, profile.foreverItemIds]);

  return (
    <div id="top" className="min-h-dvh bg-[#E8ECF2] dark:bg-[#040508] transition-colors duration-200">
      <div className="max-w-[480px] mx-auto min-h-dvh flex flex-col bg-[#F4F6F9] dark:bg-[#07090D] sm:border-x sm:border-slate-900/[0.07] sm:dark:border-white/[0.07] sm:shadow-[0_0_64px_rgba(0,0,0,0.22)]">
        <StoreHeader
          theme={theme}
          balanceStars={profile.balanceStars}
          onToggleTheme={handleToggleTheme}
          onOpenTopUp={() => handleOpenTopUp()}
        />

        <main className="flex-1 w-full px-3.5 pb-main-safe">
          {isProfileTab ? (
            <ProfileView
              profile={profile}
              purchasedItems={purchasedItems}
              claimableGiftItems={claimableGiftItems}
              onClaimUltraFreeItem={handleClaimUltraFreeItem}
              onOpenTopUp={() => handleOpenTopUp()}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenDelivery={(item) => setDeliveryItem(item)}
              onOpenSubscriptions={() => handleSelectTab('subscriptions')}
              onCopySuccess={showToast}
              channelUrl={serverMeta.channelUrl}
              channelBonusStars={serverMeta.channelBonusStars}
              channelBonusClaimed={serverMeta.channelBonusClaimed}
              checkingChannelBonus={checkingChannelBonus}
              onCheckChannelBonus={() => void handleCheckChannelBonus()}
            />
          ) : (
            <>
              <HeroBanner
                categories={categoriesWithCounts}
                selectedCategory={selectedCategory}
                onSelectCategory={handleSelectCategory}
                hideCategories={activeTab === 'subscriptions'}
              />

              {activeTab === 'products' && !serverMeta.channelBonusClaimed && (
                <div className="mt-3.5">
                  <ChannelBonusCard
                    compact
                    channelUrl={serverMeta.channelUrl}
                    bonusStars={serverMeta.channelBonusStars}
                    claimed={serverMeta.channelBonusClaimed}
                    checking={checkingChannelBonus}
                    onCheck={() => void handleCheckChannelBonus()}
                    onNotify={showToast}
                  />
                </div>
              )}

              <section className="mt-5" aria-labelledby="active-section-heading">
                <div className="flex items-end justify-between gap-3 mb-3">
                  <div className="min-w-0">
                    <h2
                      id="active-section-heading"
                      className="text-[19px] font-extrabold tracking-[-0.025em] text-[#0F172A] dark:text-[#F8FAFC]"
                    >
                      {activeTabMeta.heading}
                    </h2>
                    <p className="mt-0.5 text-[12.5px] text-[#64748B] dark:text-[#94A3B8]">
                      {activeTabMeta.subheading}
                    </p>
                  </div>
                  <span className="font-mono text-[11.5px] font-medium tabular-nums text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap shrink-0 pb-0.5">
                    {visibleItems.length}{' '}
                    {visibleItems.length === 1
                      ? 'позиция'
                      : visibleItems.length >= 2 && visibleItems.length <= 4
                        ? 'позиции'
                        : 'позиций'}
                  </span>
                </div>

                {visibleItems.length > 0 ? (
                  <div
                    key={`${activeTab}-${selectedCategory}`}
                    className="grid grid-cols-2 gap-2.5"
                  >
                    {visibleItems.map((item, idx) => {
                      const isForever = isItemOwnedForever(profile, item.id);
                      const statusLabel =
                        item.subscription &&
                        profile.activeSubscription?.planId === item.id
                          ? 'Активна'
                          : isForever
                            ? 'Навсегда'
                            : isItemCoveredBySubscription(item, profile.activeSubscription)
                              ? 'В подписке'
                              : null;
                      const { rating: avgRating, count: revCount } = getItemAverageRating(
                        item,
                        profile.userReviews,
                      );
                      return (
                        <ProductCard
                          key={item.id}
                          item={item}
                          categoryLabel={getCategoryLabel(CATEGORIES, item.category)}
                          statusLabel={statusLabel}
                          displayRating={avgRating}
                          reviewCount={revCount}
                          onOpen={(nextItem) => {
                            setFocusReviewOnOpen(false);
                            setSelectedItem(nextItem);
                          }}
                          animationDelayMs={Math.min(idx * 45, 220)}
                        />
                      );
                    })}
                  </div>
                ) : selectedCategory !== 'all' ? (
                  <div className="rounded-2xl bg-white dark:bg-[#10141C] border border-slate-900/[0.06] dark:border-white/[0.08] px-5 py-9 text-center">
                    <p className="text-[15px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      В этой категории пока нет товаров
                    </p>
                    <p className="mt-1.5 text-[13px] text-[#64748B] dark:text-[#94A3B8]">
                      Выберите другую категорию или вернитесь ко всем позициям раздела «{activeTabMeta.label}».
                    </p>
                    <button
                      type="button"
                      onClick={() => handleSelectCategory('all')}
                      className="mt-4 min-h-[42px] px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-accent-on text-[13px] font-semibold inline-flex items-center gap-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Показать все
                    </button>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-white dark:bg-[#10141C] border border-slate-900/[0.06] dark:border-white/[0.08] shadow-[0_4px_18px_rgba(15,23,42,0.04)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.38)] px-5 py-9 text-center flex flex-col items-center">
                    <div
                      className="w-14 h-14 rounded-2xl overflow-hidden bg-black border border-slate-900/10 dark:border-white/[0.14] shadow-[0_6px_20px_rgba(0,0,0,0.35)] mb-4"
                      aria-hidden="true"
                    >
                      <img
                        src={STORE_CONFIG.logoImage}
                        alt=""
                        className="w-full h-full object-cover scale-[1.24]"
                      />
                    </div>
                    <h3 className="text-[17px] font-extrabold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC]">
                      {activeTabMeta.emptyTitle}
                    </h3>
                    <p className="mt-1.5 text-[13px] leading-[1.5] text-[#64748B] dark:text-[#94A3B8]">
                      {activeTabMeta.emptyDescription}
                    </p>
                    <div className="mt-5 w-full flex flex-col gap-2">
                      <a
                        href={STORE_CONFIG.supportUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={handleSupportClick}
                        className="w-full min-h-[44px] px-4 rounded-xl bg-accent hover:bg-accent-hover text-accent-on text-[13.5px] font-bold inline-flex items-center justify-center gap-2 shadow-accent transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Написать в поддержку</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleSelectTab('profile')}
                        className="w-full min-h-[42px] px-4 rounded-xl bg-accent-soft hover:bg-accent-soft-hover text-accent-ink text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
                      >
                        Открыть профиль
                      </button>
                    </div>
                  </div>
                )}
              </section>
            </>
          )}

          <footer className="mt-7 pt-4 border-t border-slate-900/[0.07] dark:border-white/[0.08] flex flex-col items-center text-center gap-1 text-[11.5px] text-[#64748B] dark:text-[#94A3B8]">
            <span>{STORE_CONFIG.footerCopyright}</span>
            <a
              href={STORE_CONFIG.supportUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleSupportClick}
              className="font-semibold text-accent-ink hover:underline"
            >
              {STORE_CONFIG.supportUsername}
            </a>
          </footer>
        </main>

        <BottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />
      </div>

      <ProductModal
        item={selectedItem}
        categoryLabel={
          selectedItem ? getCategoryLabel(CATEGORIES, selectedItem.category) : ''
        }
        balanceStars={profile.balanceStars}
        isOwned={Boolean(
          selectedItem &&
            (profile.purchasedIds.includes(selectedItem.id) ||
              isItemOwnedForever(profile, selectedItem.id)),
        )}
        isForever={Boolean(
          selectedItem && isItemOwnedForever(profile, selectedItem.id),
        )}
        foreverItemIds={profile.foreverItemIds ?? []}
        claimableItems={claimableGiftItems}
        canClaimAsUltraGift={Boolean(
          selectedItem &&
            !selectedItem.subscription &&
            !isItemOwnedForever(profile, selectedItem.id) &&
            canClaimUltraFreeItem(profile.activeSubscription),
        )}
        isCoveredBySub={Boolean(
          selectedItem &&
            isItemCoveredBySubscription(selectedItem, profile.activeSubscription),
        )}
        activeSubscription={profile.activeSubscription}
        reviews={selectedItem ? getItemReviews(selectedItem, profile.userReviews) : []}
        displayRating={
          selectedItem
            ? getItemAverageRating(selectedItem, profile.userReviews).rating
            : undefined
        }
        reviewCount={
          selectedItem
            ? getItemAverageRating(selectedItem, profile.userReviews).count
            : 0
        }
        initialFocusReview={focusReviewOnOpen}
        onClose={() => {
          setFocusReviewOnOpen(false);
          setSelectedItem(null);
        }}
        onBuyDirect={handleBuyDirect}
        onBuyWithBalance={handleBuyWithBalance}
        onClaimUltraFreeItem={handleClaimUltraFreeItem}
        onRequestTopUp={handleRequestTopUpFromModal}
        onOpenDelivery={(item) => {
          setFocusReviewOnOpen(false);
          setSelectedItem(null);
          setDeliveryItem(item);
        }}
        onSubmitReview={handleSubmitReview}
      />

      <DeliveryModal
        item={deliveryItem}
        onClose={() => setDeliveryItem(null)}
        onNotify={showToast}
        onLeaveReview={(item) => {
          setDeliveryItem(null);
          setFocusReviewOnOpen(true);
          setSelectedItem(item);
        }}
      />

      <TopUpModal
        open={topUpOpen}
        initialStars={topUpSuggestedStars}
        currentBalanceStars={profile.balanceStars}
        onClose={() => setTopUpOpen(false)}
        onConfirm={handleConfirmTopUp}
      />

      <SettingsModal
        open={settingsOpen}
        theme={theme}
        settings={profile.settings}
        onClose={() => setSettingsOpen(false)}
        onToggleTheme={handleToggleTheme}
        onChangeSettings={handleChangeSettings}
        onResetLocalData={handleResetLocalData}
        isAdmin={serverMeta.isAdmin}
        onAdminAddStars={handleAdminAddStars}
        onNotify={showToast}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="animate-toast-pop fixed toast-offset left-1/2 z-50 max-w-[calc(100vw-2rem)] px-4 py-2.5 rounded-2xl bg-[#0F172A]/94 dark:bg-[#F8FAFC]/95 text-white dark:text-[#07090D] shadow-[0_12px_28px_rgba(0,0,0,0.38)] backdrop-blur-md text-[13px] font-semibold inline-flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
