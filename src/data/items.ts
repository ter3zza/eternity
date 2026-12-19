import type {
  AccentPreset,
  CatalogItem,
  CategoryConfig,
  FaqEntry,
  StoreConfig,
  TabConfig,
  UserProfileState,
} from '../types';

/**
 * =====================================================================
 * НАСТРОЙКИ МАГАЗИНА ETERNITY
 * =====================================================================
 */
export const STORE_CONFIG: StoreConfig = {
  name: 'Eternity',
  tagline: 'Скрипты, мануалы, сборки и полезный софт. Мгновенная выдача',
  logoImage: '/assets/aistudio/__________3e5f77a9.png',
  heroImage: '/assets/aistudio/____________________________3c2e51ce.png',
  supportUrl: 'https://t.me/eternity_support_hub',
  supportUsername: '@eternity_support_hub',
  botUsername: 'eternity_store_bot',
  footerCopyright: '© 2026 Eternity. Оплата в Telegram Stars.',
  referralPercent: 10,
};

/**
 * =====================================================================
 * ДОСТУПНЫЕ АКЦЕНТНЫЕ ЦВЕТА ИНТЕРФЕЙСА
 * =====================================================================
 */
export const ACCENT_PRESETS: AccentPreset[] = [
  { id: 'violet', label: 'Фиолетовый', swatchLight: '#6D4AFF', swatchDark: '#856BFF' },
  { id: 'blue', label: 'Синий', swatchLight: '#1682B7', swatchDark: '#229ED9' },
  { id: 'red', label: 'Красный', swatchLight: '#C82E42', swatchDark: '#E5485C' },
  { id: 'green', label: 'Зелёный', swatchLight: '#0F8A5F', swatchDark: '#14A573' },
  { id: 'mono', label: 'Чёрный', swatchLight: '#111827', swatchDark: '#F1F5F9' },
];

/**
 * =====================================================================
 * НИЖНЯЯ НАВИГАЦИЯ (5 ВКЛАДОК)
 * =====================================================================
 */
export const TABS: TabConfig[] = [
  {
    id: 'products',
    label: 'Товары',
    heading: 'Готовые решения',
    subheading: 'Скрипты, конфиги и сборки с мгновенной выдачей файла',
    emptyTitle: 'Раздел товаров пока пуст',
    emptyDescription:
      'Скоро здесь появятся скрипты, конфиги и готовые сборки Eternity.',
  },
  {
    id: 'manuals',
    label: 'Мануалы',
    heading: 'База знаний',
    subheading: 'Практические гайды, инструкции и чек-листы в файле',
    emptyTitle: 'Мануалы готовятся к публикации',
    emptyDescription:
      'Мы оформляем пошаговые гайды и инструкции.',
  },
  {
    id: 'subscriptions',
    label: 'Подписки',
    heading: 'Регулярный доступ',
    subheading: 'Закрытые обновления, архивы и приватный канал',
    emptyTitle: 'Подписки скоро откроются',
    emptyDescription:
      'Тарифы с доступом к обновлениям будут добавлены сюда в ближайшее время.',
  },
  {
    id: 'services',
    label: 'Услуги',
    heading: 'Настройка под ключ',
    subheading: 'Индивидуальная помощь от разработчиков и админов',
    emptyTitle: 'Список услуг формируется',
    emptyDescription:
      'Обсудить индивидуальную настройку можно напрямую с поддержкой Eternity.',
  },
  {
    id: 'profile',
    label: 'Профиль',
    heading: 'Личный кабинет',
    subheading: 'Баланс Stars, покупки, рефералы, настройки и поддержка',
    emptyTitle: '',
    emptyDescription: '',
  },
];

/**
 * =====================================================================
 * КАТЕГОРИИ-ФИЛЬТРЫ
 * =====================================================================
 */
export const CATEGORIES: CategoryConfig[] = [
  { id: 'all', label: 'Все', icon: 'grid' },
  { id: 'telegram', label: 'Telegram', icon: 'telegram' },
  { id: 'ai', label: 'Нейросети', icon: 'brain' },
  { id: 'discord', label: 'Discord', icon: 'discord' },
  { id: 'rust', label: 'Rust', icon: 'rust' },
  { id: 'roblox', label: 'Roblox', icon: 'roblox' },
  { id: 'pc', label: 'ПК и утилиты', icon: 'monitor' },
];

/**
 * =====================================================================
 * РАБОЧИЕ ЦИФРОВЫЕ ТОВАРЫ С МГНОВЕННОЙ ВЫДАЧЕЙ ФАЙЛОВ
 * Каждый товар содержит реальный файл (поле `delivery.fileContent`),
 * который скачивается сразу после покупки и сохраняется в «Профиль → Мои покупки».
 * Поле `delivery.googleDriveUrl` можно заменить на вашу ссылку Google Диска.
 * =====================================================================
 */
export const ITEMS: CatalogItem[] = [
  {
    id: 'win-cleanup-ps1',
    tab: 'products',
    category: 'pc',
    title: 'Очистка Windows',
    shortDesc: 'Рабочий PowerShell-скрипт очистки временных файлов и DNS-кэша.',
    fullDesc:
      'Простой и безопасный скрипт с открытым кодом для Windows 10/11. Удаляет временные файлы из %TEMP% и C:\\Windows\\Temp, сбрасывает кэш DNS и показывает, сколько мегабайт удалось освободить.',
    features: [
      'Файл eternity-win-clean.ps1 с полностью открытым кодом',
      'Очистка %TEMP%, C:\\Windows\\Temp и кэша DNS',
      'Подсчёт освобождённого места в мегабайтах',
      'Без скрытых команд, телеметрии и лишних правок реестра',
    ],
    priceStars: 0,
    rating: 5.0,
    badge: 'Бесплатно',
    updatedAt: 'Обновлено 12.2026',
    image: '/src/assets/images/item_pc_optimizer_1797614271491.jpg',
    previewTheme: 'emerald',
    previewIcon: 'code',
    buyUrl: 'https://t.me/eternity_store_bot?start=item_win_cleanup_ps1',
    ctaLabel: 'Получить скрипт бесплатно',
    delivery: {
      fileName: 'eternity-win-clean.ps1',
      mimeType: 'text/plain;charset=utf-8',
      installNote:
        'Нажмите ПКМ по файлу → «Выполнить с помощью PowerShell». Для полной очистки C:\\Windows\\Temp лучше запускать PowerShell от имени администратора.',
      fileContent: `# Eternity — Очистка Windows 10/11
# Запуск: ПКМ по файлу -> Выполнить с помощью PowerShell
# Совет: для очистки C:\\Windows\\Temp запустите PowerShell от имени администратора

Write-Host "=== Eternity — Очистка Windows ===" -ForegroundColor Magenta

$tempPaths = @($env:TEMP, "C:\\Windows\\Temp")
$removedFiles = 0
$freedBytes = 0

foreach ($path in $tempPaths) {
  if (Test-Path $path) {
    Get-ChildItem -Path $path -Recurse -Force -ErrorAction SilentlyContinue |
      ForEach-Object {
        try {
          if (-not $_.PSIsContainer) {
            $size = $_.Length
            Remove-Item $_.FullName -Force -ErrorAction Stop
            $removedFiles++
            $freedBytes += $size
          }
        } catch {
          # Занятые системой файлы безопасно пропускаются
        }
      }
  }
}

Write-Host "Сброс DNS-кэша..." -ForegroundColor Yellow
ipconfig /flushdns | Out-Null

$freedMB = [math]::Round($freedBytes / 1MB, 2)
Write-Host "Готово! Удалено файлов: $removedFiles (~$freedMB МБ)" -ForegroundColor Green
Write-Host "Поддержка Eternity: https://t.me/eternity_support_hub"
Pause
`,
    },
    reviews: [
      {
        id: 'rev-win-1',
        itemId: 'win-cleanup-ps1',
        author: 'Артём',
        rating: 5,
        text: 'Удобный и понятный скрипт, почистил временные файлы за пару секунд.',
        createdAt: '14.12.2026',
      },
      {
        id: 'rev-win-2',
        itemId: 'win-cleanup-ps1',
        author: 'Максим К.',
        rating: 5,
        text: 'Открытый код, ничего лишнего не трогает. Спасибо!',
        createdAt: '16.12.2026',
      },
    ],
  },
  {
    id: 'locally-uncensored-ai',
    tab: 'products',
    category: 'ai',
    title: 'Локальная нейросеть без цензуры',
    shortDesc: 'Ссылка на GitHub и инструкция по запуску локальной AI-студии на вашем ПК.',
    fullDesc:
      'Готовая подборка для запуска локальной AI-студии на Windows или Linux без Docker, облачных аккаунтов и сложных команд в терминале. Объединяет локальный чат с LLM, кодинг-агента, генерацию изображений и видео (через автоматически настраиваемый ComfyUI). Сразу после оплаты откроется прямая ссылка на репозиторий и текстовый файл с инструкцией по скачиванию и запуску.',
    features: [
      'Прямая ссылка на GitHub-репозиторий выдаётся сразу после покупки',
      'Текстовый файл locally-uncensored-guide.txt с шагами по установке и запуску',
      'Локальный чат, кодинг-агент и генерация фото/видео в одном приложении',
      'Поддержка Ollama, LM Studio, llama.cpp и встроенных движков без облака',
    ],
    priceStars: 100,
    rating: 5.0,
    badge: 'Нейросеть',
    updatedAt: 'Обновлено 12.2026',
    image: '/assets/aistudio/____________adfb85ce.png',
    imageFit: 'contain',
    previewTheme: 'indigo',
    previewIcon: 'cpu',
    buyUrl: 'https://t.me/eternity_store_bot?start=item_locally_uncensored_ai',
    ctaLabel: 'Купить · 100 ★',
    delivery: {
      fileName: 'locally-uncensored-guide.txt',
      mimeType: 'text/plain;charset=utf-8',
      externalUrl: 'https://github.com/PurpleDoubleD/locally-uncensored',
      externalLabel: 'Открыть репозиторий GitHub',
      installNote:
        'Перейдите по ссылке GitHub ниже, откройте раздел Releases для скачивания установщика (Windows / Linux) или клонируйте исходный код и запустите локально. Скорость работы моделей зависит от видеокарты и объёма ОЗУ.',
      fileContent: `=== Eternity — Локальная нейросеть без цензуры ===

Репозиторий GitHub:
https://github.com/PurpleDoubleD/locally-uncensored

Что внутри:
- Единый интерфейс локальной AI-студии (Tauri + React + Rust)
- Локальный чат с языковыми моделями (LLM) без облачных аккаунтов
- Кодинг-агент с доступом к дереву файлов, чтению/записи и терминалу
- Генерация изображений и видео через автоматически управляемый ComfyUI (FLUX, SDXL, Wan 2.1, HunyuanVideo и др.)
- Автоопределение установленных движков (Ollama, LM Studio, vLLM, KoboldCpp, llama.cpp) либо запуск встроенных

Как скачать и запустить:
1. Откройте ссылку: https://github.com/PurpleDoubleD/locally-uncensored
2. Перейдите в раздел Releases и скачайте установщик под Windows или Linux.
3. Установите и запустите приложение — при первом старте выберите существующий локальный бэкенд или скачайте подходящую модель под вашу видеокарту и ОЗУ.
4. Docker и регистрация в облачных сервисах не требуются.

Поддержка Eternity: https://t.me/eternity_support_hub
`,
    },
    reviews: [
      {
        id: 'rev-ai-1',
        itemId: 'locally-uncensored-ai',
        author: 'Даниил',
        rating: 5,
        text: 'Ссылка пришла сразу после оплаты, установил и запустил на Windows без проблем.',
        createdAt: '17.12.2026',
      },
      {
        id: 'rev-ai-2',
        itemId: 'locally-uncensored-ai',
        author: 'Илья В.',
        rating: 5,
        text: 'Работает локально, всё понятно по инструкции из файла.',
        createdAt: '18.12.2026',
      },
    ],
  },
  {
    id: 'sub-basic',
    tab: 'subscriptions',
    category: 'all',
    title: 'Eternity Basic',
    shortDesc: '1 любая категория на выбор — все товары раздела на 30 дней.',
    fullDesc:
      'Стартовая подписка для тех, кто пользуется одним направлением. Выберите любую категорию (Telegram, Нейросети, Discord, Rust, Roblox или ПК и утилиты) — и все товары и обновления внутри неё будут доступны без доплат в течение 30 дней.',
    features: [
      'Выбор 1 любой категории из всех разделов Eternity',
      'Все товары, скрипты и мануалы выбранной категории',
      'Бесплатные обновления файлов внутри тарифа',
      'Мгновенная активация на 30 дней в профиле',
    ],
    priceStars: 250,
    rating: 5.0,
    badge: '1 категория',
    updatedAt: 'Ежемесячно',
    image: '/assets/aistudio/____________8f6a5e2e.png',
    imageFit: 'cover',
    imageBlend: 'radial-dark',
    previewTheme: 'indigo',
    previewIcon: 'layers',
    buyUrl: 'https://t.me/eternity_store_bot?start=sub_basic_250',
    ctaLabel: 'Оформить Basic · 250 ★',
    subscription: {
      tier: 'basic',
      categoryLimit: 1,
      hasBetaAccess: false,
    },
    reviews: [
      {
        id: 'rev-sub-basic-1',
        itemId: 'sub-basic',
        author: 'Никита',
        rating: 5,
        text: 'Взял одну нужную категорию — выгодно и без лишних переплат.',
        createdAt: '15.12.2026',
      },
    ],
  },
  {
    id: 'sub-plus',
    tab: 'subscriptions',
    category: 'all',
    title: 'Eternity Plus',
    shortDesc: '3 любые категории на выбор со всеми товарами и обновлениями.',
    fullDesc:
      'Оптимальный тариф, если нужно сразу несколько направлений. Выбирайте любые 3 категории — например, Telegram, Discord и ПК и утилиты — и получайте все товары и обновления в них на 30 дней.',
    features: [
      'Выбор 3 любых категорий на ваш вкус',
      'Полный доступ ко всем товарам в выбранных 3 разделах',
      'Своевременные обновления и патчи без доплат',
      'Удобный контроль срока и категорий прямо в профиле',
    ],
    priceStars: 500,
    rating: 5.0,
    badge: '3 категории',
    updatedAt: 'Ежемесячно',
    image: '/assets/aistudio/____________a56c8b5d.png',
    imageFit: 'cover',
    previewTheme: 'sky',
    previewIcon: 'sparkles',
    buyUrl: 'https://t.me/eternity_store_bot?start=sub_plus_500',
    ctaLabel: 'Оформить Plus · 500 ★',
    subscription: {
      tier: 'plus',
      categoryLimit: 3,
      hasBetaAccess: false,
    },
    reviews: [
      {
        id: 'rev-sub-plus-1',
        itemId: 'sub-plus',
        author: 'Владислав',
        rating: 5,
        text: 'Выбрал Telegram, Нейросети и ПК — оптимальный вариант на месяц.',
        createdAt: '16.12.2026',
      },
    ],
  },
  {
    id: 'sub-ultra',
    tab: 'subscriptions',
    category: 'all',
    title: 'Eternity Ultra',
    shortDesc: 'Все категории, бета-тест и 1 товар бесплатно навсегда.',
    fullDesc:
      'Максимальный уровень доступа в Eternity. Открывает абсолютно все категории без ограничений, позволяет выбрать 1 любой товар бесплатно навсегда (он останется у вас даже после окончания подписки), даёт доступ к закрытым бета-тестам новых инструментов раньше остальных и повышенную реферальную ставку.',
    features: [
      '1 любой товар бесплатно навсегда — остаётся даже после окончания подписки',
      'Доступны все категории сразу: Telegram, Нейросети, Discord, Rust, Roblox и ПК и утилиты',
      'Бета-тест: видите и пробуете новые релизы первее всех',
      'Приоритетные ответы в @eternity_support_hub вне очереди',
      'Повышенный реферальный бонус — 15% вместо 10%',
      'Статус Ultra в профиле и доступ к архиву ранних сборок',
    ],
    priceStars: 2000,
    rating: 5.0,
    badge: 'Ultra · Бета-тест',
    updatedAt: 'Ежемесячно',
    image: '/assets/aistudio/____________0abbb490.png',
    imageFit: 'cover',
    previewTheme: 'slate',
    previewIcon: 'crown',
    buyUrl: 'https://t.me/eternity_store_bot?start=sub_ultra_2000',
    ctaLabel: 'Оформить Ultra · 2 000 ★',
    subscription: {
      tier: 'ultra',
      categoryLimit: 'all',
      hasBetaAccess: true,
      hasFreeForeverItem: true,
      referralBonusPercent: 15,
    },
    reviews: [
      {
        id: 'rev-sub-ultra-1',
        itemId: 'sub-ultra',
        author: 'Егор С.',
        rating: 5,
        text: 'Все категории сразу, бета-доступ и повышенный реферальный процент — топ.',
        createdAt: '18.12.2026',
      },
    ],
  },
];

/**
 * =====================================================================
 * НАЧАЛЬНОЕ СОСТОЯНИЕ ПРОФИЛЯ (сохраняется в localStorage)
 * =====================================================================
 */
export const DEFAULT_PROFILE_STATE: UserProfileState = {
  balanceStars: 0,
  invitedCount: 0,
  referralEarnedStars: 0,
  referralCode: 'ETN-0001',
  purchasedIds: [],
  foreverItemIds: [],
  activeSubscription: null,
  transactions: [],
  userReviews: [],
  settings: {
    accentColor: 'violet',
    notificationsEnabled: true,
  },
};

/**
 * =====================================================================
 * ВОПРОСЫ И ОТВЕТЫ В РАЗДЕЛЕ «ПОМОЩЬ» ПРОФИЛЯ
 * =====================================================================
 */
export const PROFILE_FAQ: FaqEntry[] = [
  {
    id: 'delivery',
    question: 'Как получить файл после покупки?',
    answer:
      'Сразу после оплаты или получения бесплатного товара откроется окно с кнопкой «Скачать файл» и ссылкой на Google Диск (если она указана). Все покупки также сохраняются в разделе «Профиль → Мои покупки».',
  },
  {
    id: 'currency',
    question: 'В какой валюте хранится баланс?',
    answer:
      'Все цены и баланс в Eternity указаны только в Telegram Stars. В «Настройках» профиля можно сменить акцентный цвет и тему оформления.',
  },
  {
    id: 'topup',
    question: 'Как пополнить баланс звёздами?',
    answer:
      'Нажмите «Пополнить баланс», укажите сумму в Telegram Stars и подтвердите оплату в боте.',
  },
  {
    id: 'support',
    question: 'Как связаться с поддержкой?',
    answer:
      'Нажмите «Написать в @eternity_support_hub» — откроется прямой диалог в Telegram с уже подставленной темой вашего обращения.',
  },
];
