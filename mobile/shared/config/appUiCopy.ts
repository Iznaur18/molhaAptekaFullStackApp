import {
  SELLER_PRODUCTS_LIMIT_PREMIUM,
  SELLER_PRODUCTS_LIMIT_REGULAR,
} from "@molha/api-contract";

import type { CatalogEmptyReason } from "@/entities/product/lib/resolveCatalogEmptyReason";
import { pluralizeRu } from "@/shared/lib/pluralizeRu";
import { pluralizeRuBall } from "@/shared/lib/pluralizeRuBall";

export const API_CLIENT_UI = {
  INVALID_SERVER_RESPONSE: "Неверный ответ сервера",
  FETCH_ME_FALLBACK: "Не удалось загрузить профиль",
  FETCH_PRODUCTS_FALLBACK: "Не удалось загрузить каталог",
  FETCH_CATALOG_PRODUCT_FALLBACK: "Не удалось загрузить товар",
  LOGIN_FALLBACK: "Не удалось войти",
  REGISTER_FALLBACK: "Не удалось зарегистрироваться",
  LOGOUT_FALLBACK: "Не удалось выйти",
  NETWORK_ERROR: "Нет подключения к интернету",
  TIMEOUT_ERROR: "Превышено время ожидания ответа",
  API_URL_MISSING: "Не задан EXPO_PUBLIC_API_URL",
  CATALOG_EMPTY: "Товаров пока нет",
  CATALOG_EMPTY_NEAR: "Нет товаров рядом с вашим адресом.",
  CATALOG_ERROR: "Ошибка загрузки каталога",
  FETCH_CART_FALLBACK: "Не удалось загрузить корзину",
  REPLACE_CART_FALLBACK: "Не удалось обновить корзину",
  CREATE_ORDER_FALLBACK: "Не удалось оформить заказ",
  FETCH_ADDRESS_SUGGESTIONS_FALLBACK: "Не удалось загрузить подсказки адреса",
  FETCH_ADDRESS_GEOLOCATE_FALLBACK: "Не удалось определить адрес по карте",
  FETCH_CATEGORY_DISPLAYS_FALLBACK: "Не удалось загрузить категории",
  FETCH_CATALOG_FEED_DISPLAYS_FALLBACK: "Не удалось загрузить подборки каталога",
  FETCH_MANAGE_TOGGLE_DISPLAYS_FALLBACK: "Не удалось загрузить оформление кнопок",
  FETCH_FAQ_ITEM_LINKS_FALLBACK: "Не удалось загрузить ссылки FAQ",
  PATCH_FAQ_ITEM_LINK_FALLBACK: "Не удалось сохранить ссылку FAQ",
  FETCH_BADGE_EXPLAINS_FALLBACK: "Не удалось загрузить описания бейджей",
  PATCH_MANAGE_TOGGLE_DISPLAY_FALLBACK: "Не удалось сохранить оформление кнопки",
  PATCH_CATEGORY_DISPLAY_FALLBACK: "Не удалось сохранить категорию",
  PATCH_CATALOG_FEED_DISPLAY_FALLBACK: "Не удалось сохранить подборку",
  FETCH_MY_ORDERS_FALLBACK: "Не удалось загрузить заказы",
  FETCH_CATEGORY_CHILDREN_FALLBACK: "Не удалось загрузить подкатегории",
  FETCH_CATEGORY_BREADCRUMB_FALLBACK: "Не удалось загрузить путь категории",
  UPDATE_ORDER_STATUS_FALLBACK: "Не удалось обновить заказ",
  SUBMIT_PRODUCT_REPORT_FALLBACK: "Не удалось отправить жалобу",
  FETCH_PRODUCT_REPORT_STATUS_FALLBACK: "Не удалось проверить жалобу",
  UPDATE_PROFILE_FALLBACK: "Не удалось сохранить профиль",
  UPLOAD_IMAGE_FALLBACK: "Не удалось загрузить файл",
  FETCH_WISHLIST_FALLBACK: "Не удалось загрузить список желаний",
  REPLACE_WISHLIST_FALLBACK: "Не удалось сохранить список желаний",
  FETCH_MY_FOLLOWING_FALLBACK: "Не удалось загрузить подписки",
  FETCH_MY_FOLLOWERS_FALLBACK: "Не удалось загрузить подписчиков",
  FETCH_MY_RECEIVED_VOTES_FALLBACK: "Не удалось загрузить голоса",
  UNFOLLOW_USER_FALLBACK: "Не удалось отписаться",
  BLOCK_USER_FALLBACK: "Не удалось заблокировать пользователя",
  UNBLOCK_USER_FALLBACK: "Не удалось разблокировать пользователя",
  MARK_NOTIFICATIONS_READ_FALLBACK: "Не удалось очистить уведомления",
  RECORD_PRODUCT_VIEW_FALLBACK: "Не удалось зафиксировать просмотр",
  FETCH_PRODUCT_REVIEWS_FALLBACK: "Не удалось загрузить отзывы",
  FETCH_PRODUCT_REVIEW_SUMMARY_FALLBACK: "Не удалось загрузить сводку отзывов",
  FETCH_TOP_PRICE_OFFERS_FALLBACK: "Не удалось загрузить предложения",
  FOLLOW_USER_FALLBACK: "Не удалось подписаться",
  FETCH_MY_PRODUCTS_FALLBACK: "Не удалось загрузить ваши товары",
  FETCH_MY_SALES_FALLBACK: "Не удалось загрузить продажи",
  CREATE_PRODUCT_FALLBACK: "Не удалось создать товар",
  FETCH_CATEGORY_ROOTS_FALLBACK: "Не удалось загрузить категории",
  FETCH_PRODUCT_PROMOTION_TARIFFS_FALLBACK: "Не удалось загрузить тарифы продвижения",
  FETCH_PRODUCT_PROMOTION_BOOST_PRODUCTS_FALLBACK:
    "Не удалось загрузить товары с продвижением",
  REQUEST_PRODUCT_PROMOTION_FALLBACK: "Не удалось оформить продвижение",
  PATCH_MY_PRODUCT_FALLBACK: "Не удалось сохранить товар",
  DELETE_MY_PRODUCT_FALLBACK: "Не удалось удалить товар",
  SET_RAFFLE_PARTICIPATION_FALLBACK: "Не удалось обновить участие в розыгрыше",
  FETCH_INSTALLMENT_PROGRAM_FALLBACK: "Не удалось загрузить рассрочку",
  UPSERT_INSTALLMENT_PROGRAM_FALLBACK: "Не удалось сохранить рассрочку",
  FETCH_PREMIUM_STATUS_FALLBACK: "Не удалось загрузить премиум",
  PURCHASE_PREMIUM_FALLBACK: "Не удалось оформить премиум",
  PREMIUM_PURCHASE_SUCCESS: "Премиум оформлен",
  FETCH_LOYALTY_POINTS_STATUS_FALLBACK: "Не удалось загрузить баллы",
  FETCH_MONTHLY_LOYALTY_POINTS_FALLBACK:
    "Не удалось загрузить прогресс баллов за месяц",
  LOYALTY_POINTS_PURCHASE_SUCCESS: "Баллы зачислены",
  ADMIN_FREE_CREDIT_LOYALTY_POINTS_FALLBACK: "Не удалось начислить баллы",
  FETCH_USERS_LOYALTY_RAFFLE_SETTINGS_FALLBACK:
    "Не удалось загрузить настройки розыгрыша среди пользователей",
  PATCH_USERS_LOYALTY_RAFFLE_SETTINGS_FALLBACK:
    "Не удалось сохранить настройки розыгрыша среди пользователей",
  FETCH_DATA_CONFIRMATION_STATUS_FALLBACK: "Не удалось загрузить статус",
  SUBMIT_DATA_CONFIRMATION_FALLBACK: "Не удалось отправить заявку",
  SUBMIT_PRODUCT_REVIEW_FALLBACK: "Не удалось опубликовать отзыв",
  SUBMIT_PRICE_OFFER_FALLBACK: "Не удалось отправить предложение цены",
  FETCH_PRICE_OFFER_FALLBACK: "Не удалось загрузить предложение цены",
  FETCH_INCOMING_PRICE_OFFERS_FALLBACK: "Не удалось загрузить входящие ставки",
  FETCH_SELLER_PRICE_OFFERS_FALLBACK: "Не удалось загрузить аукцион",
  FETCH_MY_PRICE_OFFER_BIDS_FALLBACK: "Не удалось загрузить ваши ставки",
  ACCEPT_PRICE_OFFER_FALLBACK: "Не удалось принять ставку",
  REJECT_PRICE_OFFER_FALLBACK: "Не удалось отклонить ставку",
  CREATE_RAFFLE_FALLBACK: "Не удалось создать розыгрыш",
  PATCH_RAFFLE_FALLBACK: "Не удалось сохранить розыгрыш",
  FETCH_MY_RAFFLE_FALLBACK: "Не удалось загрузить розыгрыш",
  FETCH_RAFFLE_FALLBACK: "Не удалось загрузить розыгрыш",
  FETCH_RAFFLE_PRODUCTS_FALLBACK: "Не удалось загрузить товары розыгрыша",
  FETCH_RAFFLE_PARTICIPANTS_FALLBACK: "Не удалось загрузить участников розыгрыша",
  FETCH_RAFFLE_CREATE_ADVERTISING_FALLBACK: "Не удалось загрузить услугу «Розыгрыш»",
  UNLOCK_RAFFLE_CREATE_FALLBACK: "Не удалось оплатить создание розыгрыша",
  CANCEL_RAFFLE_CREATE_FALLBACK: "Не удалось отменить создание розыгрыша",
  PAUSE_RAFFLE_FALLBACK: "Не удалось снять розыгрыш с витрины",
  DELETE_RAFFLE_FALLBACK: "Не удалось удалить розыгрыш",
  FETCH_MODERATION_QUEUE_FALLBACK: "Не удалось загрузить очередь модерации",
  APPROVE_PRODUCT_MODERATION_FALLBACK: "Не удалось одобрить товар",
  REJECT_PRODUCT_MODERATION_FALLBACK: "Не удалось отклонить товар",
  FETCH_PRODUCT_REPORTS_FALLBACK: "Не удалось загрузить жалобы",
  RESOLVE_PRODUCT_REPORTS_FALLBACK: "Не удалось обработать жалобы",
  FETCH_DATA_CONFIRMATION_QUEUE_FALLBACK: "Не удалось загрузить заявки",
  RESOLVE_DATA_CONFIRMATION_FALLBACK: "Не удалось обработать заявку",
  FETCH_RAFFLES_QUEUE_FALLBACK: "Не удалось загрузить розыгрыши",
  FETCH_PRODUCT_PROMOTIONS_QUEUE_FALLBACK: "Не удалось загрузить очередь продвижения",
  APPROVE_PRODUCT_PROMOTION_FALLBACK: "Не удалось одобрить продвижение",
  REJECT_PRODUCT_PROMOTION_FALLBACK: "Не удалось отклонить продвижение",
  APPROVE_RAFFLE_FALLBACK: "Не удалось одобрить розыгрыш",
  REJECT_RAFFLE_FALLBACK: "Не удалось отклонить розыгрыш",
  FETCH_ALL_ORDERS_FALLBACK: "Не удалось загрузить заказы",
  FETCH_USERS_SEARCH_FALLBACK: "Не удалось загрузить пользователей",
  FETCH_USER_PROFILE_FALLBACK: "Не удалось загрузить профиль пользователя",
  FETCH_USER_PRODUCTS_FALLBACK: "Не удалось загрузить товары продавца",
  FETCH_USER_PURCHASES_FALLBACK: "Не удалось загрузить покупки",
  VOTE_SUBMIT_FALLBACK: "Не удалось отправить оценку",
  FETCH_MY_VOTE_FALLBACK: "Не удалось загрузить вашу оценку",
  CREATE_PRODUCT_PENDING_HINT:
    "Товар создан и ожидает проверки модератором. После одобрения он появится в каталоге.",
} as const;

export const IMAGE_UPLOAD_UI = {
  /** web `IMAGE_URL_FIELD_UI.UPLOAD_BUTTON` */
  UPLOAD_BUTTON: "Выбрать файл",
  UPLOAD_LOADING: "Загрузка…",
  UPLOAD_HINT:
    "JPEG, PNG или WebP, до 50 МБ — большие файлы сожмутся автоматически. Можно также вставить ссылку.",
  ERROR_TYPE: "Допустимы только JPEG, PNG и WebP",
  ERROR_SIZE: "Файл не больше 50 МБ",
  ERROR_GENERIC: "Не удалось загрузить файл",
  ERROR_AUTH: "Войдите в аккаунт, чтобы загрузить файл",
  PERMISSION_DENIED: "Нет доступа к галерее",
  ADD_PHOTO_TILE: "Фото",
  COVER_BADGE: "Обложка",
  REMOVE_PHOTO: "Удалить фото",
  TAP_TO_COVER_HINT: "Нажмите на фото, чтобы сделать его обложкой",
  PRODUCT_PHOTO_CROP_HINT:
    "В каталоге обложка показывается в квадрате — центр кадра попадёт в превью.",
} as const;

export const SCREEN_STATE_UI = {
  RETRY: "Повторить",
} as const;

export const EDIT_PROFILE_UI = {
  TITLE: "Редактирование профиля",
  HERO_INTRO: "Обновите оформление, контакты и данные профиля.",
  EDIT_BUTTON: "Редактировать профиль",
  SECTION_APPEARANCE: "Оформление",
  SECTION_ACCOUNT: "Аккаунт",
  SECTION_PERSONAL: "Личные данные",
  SECTION_BUSINESS_HOURS: "Часы работы",
  LABEL_BUSINESS_HOURS_ENABLED: "Показывать часы работы",
  LABEL_BUSINESS_HOURS_DAYS: "Рабочие дни",
  LABEL_BUSINESS_HOURS_OPEN: "Открытие",
  LABEL_BUSINESS_HOURS_CLOSE: "Закрытие",
  HINT_BUSINESS_HOURS:
    "Вне рабочего времени ваши товары видны, но покупка недоступна. Часовой пояс — по региону профиля.",
  SECTION_NOTIFICATIONS: "Уведомления",
  SECTION_ABOUT: "О себе",
  SECTION_SOCIAL: "Соцсети",
  LABEL_FULL_NAME: "Имя и фамилия",
  HINT_FULL_NAME:
    "Как вас видят другие пользователи. Можно указать имя, фамилию или название.",
  LABEL_EMAIL: "Email",
  LABEL_USERNAME: "Никнейм",
  USERNAME_HINT: "a–z, 0–9, . и _; точка не с краёв и не подряд (..); 3–30 символов",
  LABEL_PHONE: "Телефон",
  PHONE_VERIFY_BUTTON: "Подтвердить SMS",
  PHONE_VERIFY_SEND: "Получить код",
  PHONE_VERIFY_SEND_LOADING: "Отправка…",
  PHONE_VERIFY_CODE_LABEL: "Код из SMS",
  PHONE_VERIFY_CODE_PLACEHOLDER: "000000",
  PHONE_VERIFY_CONFIRM: "Подтвердить телефон",
  PHONE_VERIFY_SENT: "Код отправлен по SMS",
  PHONE_VERIFY_SUCCESS: "Телефон подтверждён",
  PHONE_VERIFY_ERROR: "Не удалось подтвердить телефон",
  PHONE_VERIFY_REQUEST_ERROR: "Не удалось отправить SMS",
  PHONE_VERIFY_CODE_REQUIRED: "Введите 6-значный код из SMS",
  PHONE_CHANGE_PENDING: "Подтвердите новый номер SMS-кодом перед сохранением профиля",
  PHONE_CLEAR_FORBIDDEN: "Очистка телефона недоступна. Смените номер через SMS-код",
  EMAIL_VERIFY_SEND: "Получить код на email",
  EMAIL_VERIFY_SEND_LOADING: "Отправка…",
  EMAIL_VERIFY_CODE_LABEL: "Код из письма",
  EMAIL_VERIFY_CODE_PLACEHOLDER: "000000",
  EMAIL_VERIFY_CONFIRM: "Подтвердить email",
  EMAIL_VERIFY_SENT: "Код отправлен на email",
  EMAIL_VERIFY_SUCCESS: "Email подтверждён",
  EMAIL_VERIFY_ERROR: "Не удалось подтвердить email",
  EMAIL_VERIFY_REQUEST_ERROR: "Не удалось отправить письмо",
  EMAIL_VERIFY_CODE_REQUIRED: "Введите 6-значный код из письма",
  EMAIL_CHANGE_PENDING:
    "Подтвердите новый email кодом из письма перед сохранением профиля",
  EMAIL_CLEAR_FORBIDDEN:
    "Очистка email недоступна. Смените адрес через код подтверждения",
  EMAIL_VERIFIED: "Email подтверждён",
  EMAIL_NOT_VERIFIED: "Email не подтверждён",
  SECTION_PASSWORD: "Смена пароля",
  LABEL_CURRENT_PASSWORD: "Текущий пароль",
  LABEL_NEW_PASSWORD: "Новый пароль",
  LABEL_NEW_PASSWORD_CONFIRM: "Повторите новый пароль",
  PASSWORD_MIN_LENGTH: 6,
  PASSWORD_CURRENT_REQUIRED: "Введите текущий пароль",
  PASSWORD_TOO_SHORT: "Пароль должен быть не менее 6 символов",
  PASSWORD_MISMATCH: "Пароли не совпадают",
  PASSWORD_CHANGE_SUBMIT: "Сменить пароль",
  PASSWORD_CHANGE_LOADING: "Сохранение…",
  PASSWORD_CHANGE_SUCCESS: "Пароль успешно изменён",
  PASSWORD_CHANGE_ERROR: "Не удалось сменить пароль",
  LABEL_REGION: "Регион просмотра",
  HINT_REGION:
    "Товары, баннеры и розыгрыши на главной показываются для этого региона. Адрес доставки — отдельно.",
  ERROR_REGION_REQUIRED: "Выберите регион",
  LABEL_AVATAR: "Аватар",
  /** web `EDIT_PROFILE_MODAL_UI.UPLOAD_BUTTON` */
  UPLOAD_BUTTON: "Выбрать фото",
  UPLOAD_LOADING: "Загрузка…",
  LABEL_BIRTH_DATE: "Дата рождения",
  PLACEHOLDER_BIRTH_DATE: "ДД.ММ.ГГГГ",
  LABEL_GENDER: "Пол",
  LABEL_NOTIFICATIONS: "Уведомления по email",
  LABEL_NOTES: "О себе",
  PLACEHOLDER_HTTPS: "https://…",
  CLEAR_FIELD: "Очистить",
  CLEAR_SOCIAL_LINK: (label: string) => `Очистить ссылку ${label}`,
  CHARS_USED: (used: number, max: number) => `${used} / ${max}`,
  LABEL_BACKGROUND: "Фон профиля",
  BG_MODE_PRESET: "Цвет",
  BG_MODE_IMAGE: "Фото",
  BG_PRESET_LEGEND: "Выберите цвет фона",
  BG_UPLOAD_BUTTON: "Загрузить фото фона",
  BG_REMOVE_IMAGE: "Убрать фото",
  CANCEL: "Отмена",
  SUBMIT: "Сохранить",
  SUBMIT_LOADING: "Сохранение…",
  SAVED: "Профиль сохранён",
  SAVE_ERROR: "Не удалось сохранить",
  NOTHING_TO_SAVE: "Нет изменений для сохранения",
  AUTH_REQUIRED: "Войдите, чтобы редактировать профиль",
} as const;

/** Регион просмотра / продажи */
export const REGION_UI = {
  LABEL: "Регион",
  VIEWER_LABEL: "Регион",
  VIEWER_ARIA: "Регион просмотра каталога",
  PLACEHOLDER: "Выберите регион",
  SHEET_TITLE: "Регион",
  SHEET_CLOSE: "Закрыть",
  SEARCH_PLACEHOLDER: "Поиск региона…",
  SEARCH_EMPTY: "Ничего не найдено",
} as const;

/**
 * Самоудаление аккаунта. Раскрытие состава данных обязательно по требованиям
 * App Store 5.1.1(v) и Google Play — список синхронен с
 * server/services/user/runProfileDeleteCascade.js.
 */
export const DELETE_ACCOUNT_UI = {
  SECTION: "Удаление аккаунта",
  INTRO: "Удаление аккаунта необратимо. Восстановить его будет невозможно.",
  REMOVED_TITLE: "Будет удалено безвозвратно:",
  REMOVED_ITEMS: [
    "профиль и личные данные",
    "ваши товары и их просмотры",
    "оценки, отзывы и рейтинг",
    "вопросы, сторис и заявки на подтверждение данных",
    "подписки, избранное, корзина и список блокировок",
    "рекламные кампании",
  ],
  KEPT_TITLE: "Будет сохранено:",
  KEPT_ITEMS: [
    "история заказов и договоры рассрочки — этого требуют бухгалтерская и налоговая отчётность",
  ],
  /** web `DELETE_ACCOUNT_UI.NAV_BUTTON` — пункт в сайдбаре/меню профиля. */
  NAV_BUTTON: "Удалить аккаунт",
  BUTTON: "Удалить аккаунт",
  CONFIRM_QUESTION: "Точно удалить аккаунт? Действие необратимо.",
  CONFIRM_YES: "Да, удалить",
  CONFIRM_CANCEL: "Отмена",
  DELETE_CONFIRM_TITLE: "Удалить аккаунт?",
  DELETE_CONFIRM_HINT: (token: string) =>
    `Безвозвратно удалим профиль и личные данные, ваши товары, оценки и отзывы, подписки, избранное и корзину. История заказов и договоры рассрочки сохранятся — этого требует бухгалтерская и налоговая отчётность. Восстановить аккаунт будет невозможно. Введите «${token}» для подтверждения.`,
  DELETE_CONFIRM_PLACEHOLDER: "Подтверждение",
  DELETE_SUBMIT: "Удалить аккаунт",
  DELETE_CANCEL: "Отмена",
  DELETE_LOADING: "Удаление…",
  UNKNOWN_USER: "Не удалось определить пользователя",
  FALLBACK_ERROR: "Не удалось удалить аккаунт",
} as const;

export const ADDRESS_STRUCTURED_UI = {
  SECTION_LABEL: "Адрес",
  LABEL_CITY: "Город",
  LABEL_DISTRICT: "Район",
  LABEL_STREET: "Улица",
  LABEL_HOUSE: "Дом",
  LABEL_FLAT: "Квартира",
  PLACEHOLDER_CITY: "Москва",
  PLACEHOLDER_DISTRICT: "Необязательно",
  PLACEHOLDER_STREET: "ул. Примерная",
  PLACEHOLDER_HOUSE: "12",
  PLACEHOLDER_FLAT: "Необязательно",
} as const;

export const ADMIN_EDIT_USER_UI = {
  TITLE: "Редактирование пользователя",
  SECTION_ADMIN: "Администрирование",
  LABEL_ROLE: "Роль",
  LABEL_DISCOUNT: "Скидка, %",
  LABEL_LOYALTY_POINTS: "Баллы лояльности",
  PREMIUM_CARD_TITLE: "Премиум",
  PREMIUM_TOGGLE_LABEL: "Премиум включён",
  PREMIUM_STATUS_ACTIVE: (dateText: string) => `Активен до ${dateText}`,
  PREMIUM_STATUS_OFF: "Выключен",
  PREMIUM_EXTEND_HINT:
    "Срок добавляется к текущей дате окончания, если премиум уже активен.",
  PREMIUM_PRESET_MONTHS: (months: number) => `${months} мес.`,
  PREMIUM_CUSTOM_DATE_LABEL: "Своя дата окончания (YYYY-MM-DDTHH:mm)",
  DISABLE_PREMIUM_CONFIRM: (userName: string) => `Отключить премиум у «${userName}»?`,
  LABEL_ACCOUNT_ACTIVE: "Учётка активна",
  LABEL_BLOCKED: "Заблокирован",
  LABEL_USER_DATA_CONFIRMED: "Данные подтверждены",
  EDIT_BUTTON: "Редактировать",
} as const;

export const ADD_TO_CART_UI = {
  ADD: "В корзину",
  OUT_OF_STOCK: "Нет в наличии",
  BLOCKED: "Вы заблокированы",
  SELLER_CLOSED: "У нас закрыто",
  SELLER_CLOSED_OVERLAY_FALLBACK: "Закрыто",
  GO_TO_CART: "Перейти в корзину",
  /** Карточка на узком экране (≤420). */
  GO_TO_CART_SHORT: "В корзину",
  LOGIN_TO_ADD: "Войти, чтобы купить",
  OWN_PRODUCT: "Свой товар",
  ADD_FAILED: "Не удалось добавить в корзину",
  DECREASE_ARIA: "Уменьшить количество",
  INCREASE_ARIA: "Увеличить количество",
  QUANTITY_ARIA: "Количество в корзине",
} as const;

export const CART_PAGE_UI = {
  TITLE: "Корзина",
  EMPTY: "Корзина пуста.",
  LOADING: "Загрузка корзины…",
  PRODUCTS_LOAD_ERROR: "Не удалось загрузить товары в корзине",
  TOTAL_LABEL: "Итого",
  PAYABLE_LABEL: "К оплате",
  PRICE_LABEL: "Цена",
  DISCOUNT_LABEL: "Скидка",
  PROMO_DISCOUNT_LABEL: "Промокод",
  WHOLESALE_DISCOUNT_LABEL: "Оптовая скидка",
  DELIVERY_FEE_LABEL: "Доставка",
  DELIVERY_FEE_VALUE: "Индивидуальная плата при получении",
  /** Сумму курьеру Gitorg назначает покупатель — паритет web `CART_DELIVERY_FEE_UI`. */
  COURIER_FEE_LABEL: "Курьеру за доставку",
  COURIER_FEE_HINT: "Чем выше сумма, тем быстрее найдётся курьер.",
  COURIER_FEE_DECREASE: "Уменьшить на 25 ₽",
  COURIER_FEE_INCREASE: "Увеличить на 25 ₽",
  COURIER_FEE_MIN_RUB: 100,
  COURIER_FEE_STEP_RUB: 25,
  COURIER_FEE_PRESETS_RUB: [100, 150, 200, 300] as const,
  COURIER_FEE_PRESETS_ARIA: "Быстро выбрать сумму курьеру",
  WHOLESALE_LINE_BADGE: "Опт",
  /** Бейдж строки корзины с товаром-призом из игр продавца. */
  PRIZE_LINE_BADGE: "🎁 Приз",
  /** Подсказка под строкой: часть единиц бесплатна как приз. */
  PRIZE_LINE_HINT: (freeUnits: number) =>
    `${freeUnits} шт бесплатно — приз из игры продавца`,
  DISCOUNT_AMOUNT: (formatted: string) => `−${formatted}`,
  PURCHASABLE_TOTAL_LABEL: "К оформлению",
  FULL_TOTAL_HINT: "Итого в корзине",
  ITEMS_UNIT_FORMS: ["товар", "товара", "товаров"] as const,
  ITEMS_COUNT: (count: number) =>
    `${count} ${pluralizeRu(count, CART_PAGE_UI.ITEMS_UNIT_FORMS)}`,
  REMOVE_LINE_ARIA: "Удалить из корзины",
  SELECT_LINE_ARIA: "Выбрать товар для оформления",
  SELECT_ALL: "Выбрать все",
  SELECTED_COUNT: (selected: number, total: number) =>
    `Выбрано ${selected} из ${total}`,
  CLEAR_ALL: "Очистить корзину",
  GO_TO_CATALOG: "Перейти в каталог",
  AUTH_REQUIRED: "Войдите, чтобы оформить заказ.",
  AUTH_LOGIN: "Войти",
  PRODUCT_DELETED_OR_HIDDEN: "Товар недоступен",
  LINE_OWN_PRODUCT: "Ваш товар",
  CHECKOUT_BLOCKED_NO_PURCHASABLE: "Нет позиций для оформления",
  CHECKOUT_BLOCKED_NOTHING_SELECTED: "Выберите товары для оформления",
  CHECKOUT_BLOCKED_ALL_UNAVAILABLE: "Все товары недоступны",
  CHECKOUT_BLOCKED_OWN_PRODUCTS_ONLY: "Нельзя оформить заказ на свои товары",
  CHECKOUT_BLOCKED_MISSING_PICKUP:
    "У товаров нет адреса самовывоза — оформить заказ нельзя",
  SECTION_PICKUP: "Самовывоз",
  SECTION_DELIVERY: "Доставка",
  SECTION_FULFILLMENT_HINT: "Оформляется отдельным заказом",
  SECTION_SELLER_FALLBACK: "Продавец",
  /** Товары одного продавца везут разные службы — одним заказом с доставкой нельзя. */
  MIXED_CARRIERS_NOTE: "Товары едут разными службами — оформите по отдельности",
  /** Подпись у строки товара без доставки, когда у продавца службы разные. */
  LINE_PICKUP_ONLY: "Только самовывоз",
  /** Цена доставки в строке продавца — ещё до оформления. */
  DELIVERY_HINT_FREE: "Доставка бесплатно",
  DELIVERY_HINT_FROM: (formatted: string) => `Доставка от ${formatted}`,
  DELIVERY_HINT_BY_TARIFF: "Доставка по тарифу продавца",
  DELIVERY_HINT_LOBO: "Доставка ЛОБО, оплата курьеру",
  SELLER_ROW_OPEN: "Перейти",
  /** Подпись группы товаров за баллы: отдельный заказ у того же продавца. */
  POINTS_GROUP_SUFFIX: "за баллы",
  POINTS_PAYABLE_LABEL: "Баллами",
  POINTS_PAYMENT_NOTE:
    "Баллы спишутся со счёта при оформлении и перейдут продавцу после получения товара. Если заказ отменят — вернутся. Доставку, если она платная, оплачивают рублями при получении.",
  BACK_TO_SELLERS: "К продавцам",
  STOCK_REMAINING: (left: number) => `Осталось ${left} шт`,
  STOCK_QUANTITY_LIMITED: "Количество ограничено",
  /** Кнопка в итоге корзины продавца (паритет web `CHECKOUT_SELLER`). */
  CHECKOUT_SELLER: "Оформить",
  CHECKOUT_SHEET_CLOSE: "Закрыть",
  CHECKOUT_LEGAL_HINT_PREFIX: "Нажимая на кнопку, вы соглашаетесь с ",
  CHECKOUT_LEGAL_PRIVACY_LINK: "Условиями обработки персональных данных",
  CHECKOUT_LEGAL_HINT_MIDDLE: ", а также с ",
  CHECKOUT_LEGAL_OFFER_LINK: "Условиями продажи",
} as const;

/** Выигранные аукционные лоты в корзине */
export const CART_AUCTION_UI = {
  SECTION_TITLE: "Выигранные лоты",
  SECTION_HINT: "Каждый лот оформляется отдельным заказом",
  BADGE: "Аукцион",
  PRICE_LABEL: "Принятая цена",
  DEADLINE_LABEL: "Оплатить до",
  CHECKOUT: "Оформить",
  REMOVE: "Убрать",
  REMOVE_PENDING: "Убираем…",
  REMOVE_CONFIRM_TITLE: "Убрать лот из корзины?",
  REMOVE_CONFIRM_MESSAGE:
    "Ставка будет отменена, продавец сможет принять предложение другого покупателя.",
  REMOVE_CONFIRM_CANCEL: "Отмена",
  REMOVE_CONFIRM_OK: "Убрать",
  ORDER_PLACED: "Заказ по принятой цене оформлен",
  ERROR_GENERIC: "Не удалось выполнить действие",
} as const;

export const FORMAT_BOOLEAN_RU = {
  YES: "Да",
  NO: "Нет",
} as const;

export const PRODUCT_UI = {
  NO_IMAGE: "Нет фото",
  UNAVAILABLE: "Нет в наличии",
  OPEN_ARIA: (name?: string) => `Открыть ${name ?? "товар"}`,
  DESCRIPTION_TITLE: "Описание",
  SELLER_TITLE: "Продавец",
  NO_DESCRIPTION: "Описание не указано",
  UNKNOWN_SELLER: "Продавец",
  TAB_DETAILS: "О товаре",
  TAB_REVIEWS: "Отзывы",
  TAB_AUCTION: "Аукцион",
  TAB_INSTALLMENT: "Рассрочка",
  STATS_SECTION: "Показатели",
  AUCTION_EMPTY: "Аукцион не проводится",
  AUCTION_ENDED: "Аукцион завершён",
  INSTALLMENT_EMPTY: "Рассрочка недоступна",
  INSTALLMENT_ACTIVE: "Доступна рассрочка",
} as const;

export const SCREEN_BACK_UI = {
  BACK_ARIA: "Назад",
} as const;

export const PRODUCT_DETAILS_MODAL_UI = {
  BACK_ARIA: "Назад",
  GALLERY_THUMBS_ARIA: "Дополнительные фотографии товара",
  OPEN_GALLERY_FULLSCREEN: "Просмотреть все фото в полном экране",
  SLIDER_REGION_ARIA: "Слайдер фотографий товара",
  DETAILS_SECTION_ARIA: "Описание и служебная информация о товаре",
  SALE_CITY_ALL: "Во всех городах",
  ADDRESS_EMPTY: "Адрес не указан",
  CHARACTERISTICS_TITLE: "Характеристики",
  CHARACTERISTICS_SECTION_ARIA: "Характеристики товара",
  DESCRIPTION_SECTION_ARIA: "Описание товара",
  RETURNS_TITLE: "Возврат",
  RETURNS_SECTION_ARIA: "Условия возврата",
  RETURNS_PLACEHOLDER: "Сведения о возврате появятся позже.",
  RETURNS_NONE: "Возврат не предусмотрен.",
  DELIVERY_TITLE: "Получение",
  DELIVERY_SECTION_ARIA: "Самовывоз и доставка",
  // У объявлений без корзины вкладка «Получение» говорит о месте встречи.
  DEAL_TAB_TITLE: { viewing: "Осмотр", service: "Адрес" } as Record<string, string>,
  DEAL_SECTION_ARIA: {
    viewing: "Место осмотра",
    service: "Адрес исполнителя",
  } as Record<string, string>,
  DELIVERY_IN_DEVELOPMENT: "В разработке",
  PROTOTYPE_SLOTS_ARIA: "Дополнительный раздел",
  PROTOTYPE_SLOT_1: "Блок 1",
  PROTOTYPE_SLOT_2: "Блок 2",
  LISTING_ORIGIN_UNSPECIFIED: "Не указано",
  LISTING_ORIGIN_SLOT_ARIA: "Статус товара",
  PRICE_MARKET_STATUS_SLOT_ARIA: "Статус цены",
  PRICE_MARKET_STATUS_ABOVE: "Цена выше рыночной",
  PRICE_MARKET_STATUS_AT: "Цена по рыночной стоимости",
  PRICE_MARKET_STATUS_BELOW: "Цена ниже рыночной",
  PRICE_MARKET_STATUS_UNKNOWN: "Статус цены не определен",
  ORIGINAL_BADGE: "Оригинал",
  ORIGINAL_BADGE_ARIA: "Оригинальный товар",
  AFFILIATE_BADGE: (percent: number) => `Партнёрам ${percent}%`,
  SHARE_PRODUCT: "Поделиться товаром",
  SHARE_LINK_ARIA: "Ссылка",
  SHARE_PRODUCT_TITLE: "Поделиться товаром",
  SHARE_PRODUCT_SUBTITLE: "Отправить ссылку на товар",
  SHARE_PRODUCT_COPIED_TITLE: "Ссылка скопирована",
  SHARE_PRODUCT_COPIED_SUBTITLE: "Отправьте её кому угодно",
  AFFILIATE_SHARE: "Поделиться и заработать",
  AFFILIATE_SHARE_TITLE: "Партнёрская ссылка",
  AFFILIATE_SHARE_SUBTITLE: (percent: number) => `Заработать ${percent}% с покупки`,
  AFFILIATE_SHARE_LOGIN: "Войдите, чтобы делиться",
  AFFILIATE_SHARE_LOGIN_TITLE: "",
  AFFILIATE_SHARE_LOGIN_SUBTITLE: "Заработай от продажи",
  AFFILIATE_SHARE_COPIED: "Ссылка скопирована",
  AFFILIATE_SHARE_FAILED: "Не удалось скопировать ссылку",
  AFFILIATE_PERCENT_HINT:
    "Процент может измениться до покупки. Выплата — после подтверждения заказа.",
  COPY_ID_ARIA: "Скопировать ID",
  COPY_ID_DONE_ARIA: "ID скопирован",
  COPY_ID_FAILED: "Не удалось скопировать ID",
} as const;

export const PRODUCT_SIMILAR_UI = {
  TAB: "Похожие",
  LOADING: "Загрузка похожих товаров…",
  EMPTY: "Нет похожих товаров в этой категории.",
  FETCH_FALLBACK: "Не удалось загрузить похожие товары",
} as const;

/** Вкладка «Сравнение» — похожие предложения рядом с товаром */
export const PRODUCT_COMPARE_UI = {
  TAB: "Сравнение",
  TITLE: "Сравнение",
  SECTION_ARIA: "Сравнение с похожими товарами",
  LOADING: "Подбираем товары для сравнения…",
  EMPTY: "Нет данных для сравнения",
  FETCH_FALLBACK: "Не удалось загрузить сравнение",
  RETRY: "Повторить",
  DETAILS_TEASER_TITLE: "Сравнить товар",
  DETAILS_TEASER_SUBTITLE: "С похожими предложениями",
  DETAILS_TEASER_ARIA: "Открыть вкладку сравнения",
} as const;

export const PRODUCT_SALE_UI = {
  DETAILS_TEASER_TITLE: "Распродажа",
  DETAILS_TEASER_REMAINING: (count: number) => `Осталось ${count} шт.`,
  DETAILS_TEASER_GO: "Купить сейчас",
  DETAILS_TEASER_ARIA: "Открыть товары продавца",
} as const;

export const PRODUCT_CARD_UI = {
  DISCOUNT_BADGE: (percent: number) => `-${percent}%`,
  DISCOUNT_BADGE_DETAIL: (percent: number) => `-${percent}%`,
  STATUS_BADGES_ARIA: "Статусы товара",
  NO_STATUS_BADGE: "нет бейджа",
  PROMOTED_BADGE: "Буст",
  PROMOTION_TOP_BADGE: "Топ",
  PROMOTION_BANNER_BADGE: "Баннер",
  AUCTION_BADGE: "Аукцион",
  INSTALLMENT_BADGE: "Рассрочка",
  WHOLESALE_BADGE: "Опт",
  RAFFLE_BADGE: "Розыгрыш",
  AFFILIATE_BADGE: (percent: number) => `Партнёрам ${percent}%`,
  NO_CATEGORY_BADGE: "Нет категории",
  HIDDEN_FROM_CATALOG_BADGE: "Скрыт от покупателей",
  OUT_OF_STOCK_OVERLAY: "Нет в наличии",
  OUT_OF_STOCK_OVERLAY_COMING_SOON: "Скоро поступление",
  SELLER_CLOSED_OVERLAY_FALLBACK: "Закрыто",
  OUT_OF_STOCK_TOGGLE_PENDING: "Сохраняем…",
  LOYALTY_POINTS_CONFIRMED: (points: number) => `+${points} баллов`,
  LOYALTY_POINTS_UNCONFIRMED: (points: number) => `+${points} баллов`,
  LOYALTY_POINTS_GUEST: (points: number) => `+${points} баллов`,
  LOYALTY_POINTS_DETAIL: (points: number) => `+${points} Б`,
  SELLER_PROFILE_ARIA: (sellerName: string) => `Профиль продавца: ${sellerName}`,
  RATING_LINE: (rating: number, count: number) => `★ ${rating.toFixed(1)} (${count})`,
  PROMOTION_BUTTON: "Продвижение",
  EDIT_PRODUCT: "Изменить",
  COPY_PRODUCT: "Скопировать",
  COPY_PRODUCT_ARIA: "Копировать товар",
  MORE_ACTIONS_ARIA: "Дополнительные действия",
  DELETE_PRODUCT_MENU: "Удалить",
  FOOTER_ACTIONS_ARIA: "Действия с товаром",
  PREVIEW_FIELDS_ARIA: "Краткая информация о товаре",
  PROMOTED_TIER_UNTIL: (tierLabel: string, until: string) =>
    `Продвижение «${tierLabel}» до ${until}`,
  LOYALTY_POINTS_OVERCOMMITTED_BADGE: "Бонус выше доступного остатка баллов",
  GALLERY_REGION_ARIA: "Галерея фото товара",
  GALLERY_COUNTER_ARIA: (current: number, total: number) =>
    `Фото ${current} из ${total}`,
  DOUBLE_TAP_WISHLIST_HINT: "Двойное нажатие добавит товар в избранное",
  GALLERY_PREV: "Предыдущее фото",
  GALLERY_NEXT: "Следующее фото",
  IMAGE_LIGHTBOX_OPEN_LABEL: "Показать изображение в полном размере",
  IMAGE_LIGHTBOX_CLOSE: "Закрыть просмотр изображения",
  IMAGE_LIGHTBOX_DIALOG_LABEL: "Изображение товара",
  IMAGE_LIGHTBOX_DIALOG_LABEL_GALLERY: "Фотографии товара",
  AVAILABILITY_TOGGLE_PENDING: "Обновление…",
  AUCTION_TOGGLE_PENDING: "Обновление…",
  RAFFLE_PARTICIPATION_PENDING: "Сохраняем…",
  DELETE_PRODUCT: "Удалить товар",
  DELETE_PRODUCT_PENDING: "Удаление…",
  DELETE_CONFIRM_QUESTION: "Вы уверены, что хотите удалить этот товар?",
  DELETE_CONFIRM_YES: "Да, удалить",
  DELETE_CONFIRM_CANCEL: "Отмена",
  OPEN_SALES_LOCKED_HINT:
    "Удаление недоступно: по товару есть незавершённые продажи или активные заказы.",
} as const;

export const PRODUCT_INSTAGRAM_POST_UI = {
  OPEN_BUTTON_ARIA: "Открыть пост в Instagram",
} as const;

/** Аренда (бейдж / feature-card деталей) */
export const PRODUCT_RENTAL_UI = {
  DETAILS_BADGE: "Аренда",
  DETAILS_TEASER_TITLE: "Аренда",
  DETAILS_TEASER_PRICE_DAY: (priceLabel: string) => `${priceLabel} / сутки`,
  DETAILS_TEASER_PRICE_HOUR: (priceLabel: string) => `${priceLabel} / час`,
  DETAILS_TEASER_ARIA: "Подробнее об аренде",
} as const;

/** Горящая скидка — временная скидка продавца с обратным отсчётом */
export const PRODUCT_FLASH_SALE_UI = {
  MANAGE_TITLE: "Горящая скидка",
  MANAGE_HINT: "Временная скидка с обратным отсчётом для покупателей",
  MANAGE_HINT_AUCTION_BLOCKED: " (отключите аукцион)",
  MANAGE_HINT_MANUAL_DISCOUNT_BLOCKED: " (уберите ручную скидку)",
  TOGGLE_PENDING: "Сохраняем…",
  MODAL_TITLE: "Горящая скидка",
  MODAL_CLOSE: "Закрыть",
  MODAL_HINT:
    "Укажите цену со скидкой и длительность. По истечении времени скидка отключится автоматически.",
  MODAL_BASE_PRICE_LABEL: "Обычная цена",
  MODAL_SALE_PRICE_LABEL: "Цена со скидкой, ₽",
  MODAL_DURATION_VALUE_LABEL: "Длительность",
  MODAL_DURATION_UNIT_LABEL: "Единица",
  MODAL_DURATION_UNIT_MINUTES: "Минуты",
  MODAL_DURATION_UNIT_HOURS: "Часы",
  MODAL_DURATION_UNIT_DAYS: "Дни",
  MODAL_SAVE: "Включить",
  MODAL_SAVE_UPDATE: "Обновить",
  MODAL_ERROR_REQUIRED: "Укажите цену и длительность",
  MODAL_ERROR_PRICE: "Цена со скидкой должна быть меньше обычной",
  MODAL_ERROR_MAX_DISCOUNT: "Скидка не более 90%",
  DETAILS_BADGE: "🔥 Горящая скидка",
  DETAILS_TITLE: "Горящая скидка",
  CATALOG_BADGE: (discountPercent: unknown): string => {
    const percent = Math.floor(Number(discountPercent));
    if (Number.isFinite(percent) && percent >= 1) {
      return `🔥 Горящая −${percent}%`;
    }
    return "🔥 Горящая скидка";
  },
  DETAILS_COUNTDOWN_LABEL: "До конца акции",
  DETAILS_COUNTDOWN_EXPIRED: "Акция завершена",
  CART_PRICE_CHANGED_WARNING:
    "Цена изменилась — пересчитано по текущей стоимости товара",
} as const;

/** Промокоды продавца на товар */
export const PRODUCT_PROMO_CODE_UI = {
  DETAILS_BADGE: "Промокод",
  DETAILS_TEASER_TITLE: "Промокод",
  DETAILS_TEASER_SUBTITLE: "",
  DETAILS_TEASER_ARIA: "Открыть ввод промокода",
  SHEET_TITLE: "Промокод",
  SHEET_LEAD: "Введите код продавца. Скидка применится к этому товару.",
  CODE_LABEL: "Промокод",
  CODE_PLACEHOLDER: "например SUMMER20",
  ACTIVATE: "Активировать",
  ACTIVATE_PENDING: "Проверяем…",
  LOGIN_REQUIRED: "Войдите, чтобы активировать промокод",
  ALREADY_APPLIED: "На этот товар уже применён промокод",
  APPLIED_LABEL: "Промокод активен",
  APPLIED_PERCENT: (percent: number) => `−${percent}%`,
  APPLIED: (percent: number) => `Промокод активен: −${percent}%`,
  MODAL_TITLE: "Промокоды товара",
  MODAL_LEAD:
    "До 10 активных кодов. Скидка только в процентах. Лимит активаций — от 1 до 1000.",
  CARD_TITLE: (n: number) => `Промокод ${n}`,
  ADD: "Добавить промокод",
  SAVE: "Сохранить",
  SAVE_PENDING: "Сохранение…",
  CLOSE: "Закрыть",
  FIELD_CODE: "Код",
  FIELD_PERCENT: "Скидка, %",
  FIELD_MAX: "Макс. активаций",
  FIELD_USED: "Использовано",
  FIELD_ENABLED: "Активен",
  REMOVE: "Удалить",
  EMPTY: "Пока нет промокодов",
  MAX_ACTIVE: "Уже 10 активных промокодов",
  CART_PROMO_LABEL: "Промокод",
  CART_PROMO_PERCENT: (percent: number) => `−${percent}%`,
  FETCH_FALLBACK: "Не удалось загрузить промокоды",
  SAVE_FALLBACK: "Не удалось сохранить промокоды",
  ACTIVATE_FALLBACK: "Не удалось активировать промокод",
} as const;

/** Оптовая цена (карточка / детали) */
export const PRODUCT_WHOLESALE_UI = {
  DETAILS_OFFER_KICKER: "Оптовая цена",
  DETAILS_OFFER_UNIT: "/ шт.",
  DETAILS_OFFER_FROM_QTY: (minQty: number) => `от ${minQty} шт.`,
  DETAILS_OFFER_SUBTITLE: (minQty: number, priceLabel: string, percent: number) =>
    `от ${minQty} шт. ${priceLabel} (−${percent}%)`,
  DETAILS_OFFER_SAVINGS: (savingsLabel: string) => `экономия ${savingsLabel} с единицы`,
  DETAILS_OFFER_DISCOUNT: (percent: number) => `−${percent}%`,
  DETAILS_OFFER_GO: "Купить оптом",
  DETAILS_OFFER_GO_ARIA: "Добавить в корзину по оптовой цене",
  DETAILS_OFFER_ARIA: "Доступна оптовая цена",
} as const;

/** «Бесплатно от N» (детали / корзина). Счётчик — завершённые заказы, не штуки. */
const buyNFreeOrdersWord = (n: number): string => {
  const abs = Math.abs(Math.floor(Number(n) || 0)) % 100;
  const n1 = abs % 10;
  if (abs > 10 && abs < 20) return "заказов";
  if (n1 > 1 && n1 < 5) return "заказа";
  if (n1 === 1) return "заказ";
  return "заказов";
};

export const PRODUCT_BUY_N_FREE_UI = {
  DETAILS_KICKER: "Акция продавца",
  DETAILS_TITLE: (n: number) => `${n} ${buyNFreeOrdersWord(n)} → 1 бесплатно`,
  DETAILS_GUEST: (n: number) =>
    `Соберите ${n} ${buyNFreeOrdersWord(n)} с этим товаром — следующая 1 шт. будет за 0 ₽`,
  DETAILS_PROGRESS: (bought: number, n: number) =>
    `${bought} из ${n} ${buyNFreeOrdersWord(n)}`,
  DETAILS_REMAINING: (left: number) => {
    if (left === 1) return "Остался 1 заказ";
    return `Осталось ${left} ${buyNFreeOrdersWord(left)}`;
  },
  DETAILS_READY: "Подарок готов — добавьте в корзину",
  DETAILS_READY_BADGE: "0 ₽",
  DETAILS_PENDING_CLAIM: "Подарок уже в заказе",
  DETAILS_STAMP_DONE: "Готово",
  DETAILS_STAMP_NEXT: "Сейчас",
  DETAILS_STAMP_GIFT: "Подарок",
  DETAILS_ARIA: "Акция «Бесплатно от N»",
  DETAILS_LOGIN: "Войти",
  DETAILS_INFO_ARIA: "Как работает акция",
  DETAILS_EXPLAIN_TITLE: "Как работает акция",
  DETAILS_EXPLAIN: (n: number) =>
    `Сделайте ${n} ${buyNFreeOrdersWord(n)} с этим товаром — следующая 1 шт. будет за 0 ₽. Считаются завершённые заказы, а не количество штук. Прогресс сохраняется в вашем аккаунте.`,
  CART_FREE_UNIT: "1 шт. бесплатно",
  CART_LINE_HINT: (paidQty: number, unitLabel: string) =>
    paidQty > 0 ? `${paidQty} шт. × ${unitLabel} + 1 бесплатно` : "1 шт. бесплатно",
} as const;

export const USER_PREMIUM_UI = {
  CHECK_ARIA: "Премиум-пользователь",
  CHECK_TITLE: "Премиум",
} as const;

export const USER_DATA_CONFIRMED_UI = {
  BADGE_ARIA: "Данные подтверждены",
  BADGE_TITLE: "Данные подтверждены",
} as const;

export const PRODUCT_PROMOTION_UI = {
  MODAL_TITLE: "Продвижение товара",
  MODAL_SUBTITLE: (productName: string) => `Товар: ${productName || "Без названия"}`,
  PRODUCT_LABEL: "Товар",
  TIER_LABEL: "Уровень продвижения",
  TIER_RATE_HINT: (percent: string) => `${percent}% от цены товара`,
  DURATION_LABEL: "Срок",
  DURATION_PRICE_RUB: (amountRub: number) => `${amountRub} руб.`,
  SUMMARY_TIER: "Уровень",
  SUMMARY_DURATION: "Срок действия",
  TOTAL_LABEL: "К оплате",
  TOTAL_RUB: (amountRub: number) => `${amountRub} руб.`,
  TOTAL_POINTS: (amountPoints: number) => `${amountPoints} баллов`,
  STREAK_DISCOUNT_BADGE: (percent: number) => `Скидка за возвращение −${percent}%`,
  STREAK_LIST_PRICE: (listAmount: number, unit: string) =>
    `Без скидки: ${listAmount} ${unit}`,
  PAY_WITH_POINTS_LABEL: "Оплатить баллами",
  PAY_WITH_POINTS_HINT: "Списать с баланса баллов вместо оплаты по СБП",
  POINTS_BALANCE: (balance: number) => `Доступно: ${balance} баллов`,
  INSUFFICIENT_POINTS: (required: number, available: number) =>
    `Не хватает баллов. Нужно ${required}, у вас ${available}.`,
  TOP_UP_POINTS: "Пополнить баллы",
  TARIFF_DURATION: (durationHours: number) => `${durationHours} ч.`,
  SUBMIT_RUB: "Оплатить",
  SUBMIT_POINTS: "Оплатить баллами",
  SUBMIT_PENDING: "Отправка…",
  CLOSE: "Закрыть",
  CANCEL: "Отмена",
  SUCCESS_DEFAULT: "Продвижение активировано",
  SUCCESS_POINTS: "Продвижение запущено — баллы списаны с баланса.",
  LOADING_TARIFFS: "Загрузка тарифов…",
  TAB_PROMOTION: "Продвижение",
  TAB_MANAGE: "Управление",
  TABS_ARIA: "Разделы модалки продвижения",
} as const;

export const PRODUCT_SELLER_PREVIEW_UI = {
  SECTION_LABEL: "Продавец",
  OPEN_PROFILE_ARIA: "Открыть профиль продавца",
  SELLER_STOREFRONT_BUTTON: "Витрина продавца",
  SELLER_STOREFRONT_HINT: "Все товары и полки продавца",
  SELLER_STOREFRONT_ARIA: "Открыть витрину продавца",
  LISTED_PRODUCTS_LABEL: "Товары",
  PROFILE_CTA: "Смотреть профиль",
  PREMIUM_LABEL: "Премиум",
} as const;

export const PRODUCT_REVIEW_UI = {
  TITLE: "Отзывы",
  TAB_REVIEWS: "Отзывы",
  TAB_REVIEWS_WITH_COUNT: (count: number) => `Отзывы (${count})`,
  LOADING: "Загрузка отзывов…",
  EMPTY: "Отзывов пока нет",
  NO_REVIEWS: "Отзывов пока нет",
  /** Следующая страница отзывов — паритет web. */
  LOAD_MORE: "Показать ещё",
  RATING_LINE: "★ {rating} · {count}",
  /** Компактный бейдж в meta-strip карточки (число отзывов без слова). */
  RATING_BADGE: "★ {rating} · {count}",
  FETCH_FALLBACK: "Не удалось загрузить отзывы",
  SUMMARY_LINE: (rating: number, count: number) =>
    count > 0 ? `Средняя оценка ${rating.toFixed(1)} · ${count} отзывов` : "Нет оценок",
  LEAVE_REVIEW: "Оставить отзыв",
  LABEL_RATING: "Оценка",
  LABEL_TEXT: "Текст отзыва (необязательно)",
  TEXT_PLACEHOLDER: "Что понравилось или не понравилось — по желанию",
  SUBMIT: "Опубликовать отзыв",
  SUBMIT_LOADING: "Публикуем…",
  LOGIN_TO_REVIEW: "Войдите, чтобы оставить отзыв",
  CONFIRMED_DATA_REQUIRED:
    "Отзыв доступен только пользователям с подтверждёнными данными",
  NOT_DELIVERED: "Отзыв можно оставить после получения товара",
  YOUR_REVIEW: "Ваш отзыв",
  SECTION_TITLE: "Отзывы",
} as const;

export const PRODUCT_QA_UI = {
  TAB: "Вопросы и ответы",
  TAB_WITH_COUNT: (count: number) => `Вопросы и ответы (${count})`,
  SECTION_TITLE: "Вопросы и ответы",
  ASK_TITLE: "Задать вопрос продавцу",
  ASK_PLACEHOLDER: "Ваш вопрос о товаре",
  ASK_SUBMIT: "Отправить вопрос",
  ANSWER_PLACEHOLDER: "Ваш ответ покупателю",
  ANSWER_SUBMIT: "Ответить",
  ANSWER_EDIT: "Изменить ответ",
  ANSWER_SAVE: "Сохранить ответ",
  ANSWER_CANCEL: "Отмена",
  SELLER_ANSWER_LABEL: "Ответ продавца",
  PENDING_BADGE: "Ждёт ответа",
  PENDING_HINT: "Вопрос виден только вам и продавцу, пока продавец не ответит",
  ANSWER_ACTION: "Ответить",
  HIDE_ACTION: "Скрыть",
  DELETE_ACTION: "Удалить",
  DELETE_CONFIRM: "Удалить вопрос?",
  EMPTY_STATE: "Вопросов пока нет. Будьте первым!",
  EMPTY_STATE_SELLER: "Вопросов по товару пока нет",
  LIMIT_REACHED: "Достигнут лимит вопросов по этому товару",
  LOGIN_TO_ASK: "Войдите, чтобы задать вопрос",
  LOADING: "Загрузка…",
  LOAD_MORE: "Показать ещё",
  SLOTS_LEFT: (used: number, max: number) => `${used} / ${max}`,
  TEXT_CHARS_USED: (current: number, max: number) => `${current} / ${max}`,
  DETAILS_TEASER_TITLE: "Написать продавцу",
  DETAILS_TEASER_SUBTITLE: "",
  DETAILS_TEASER_ARIA: "Открыть вкладку вопросов и ответов",
  FETCH_SUMMARY_FALLBACK: "Не удалось загрузить вопросы",
  FETCH_QUESTIONS_FALLBACK: "Не удалось загрузить вопросы",
  ASK_FALLBACK: "Не удалось отправить вопрос",
  ANSWER_FALLBACK: "Не удалось отправить ответ",
  DELETE_FALLBACK: "Не удалось удалить вопрос",
  HIDE_FALLBACK: "Не удалось скрыть вопрос",
} as const;

export const PRODUCT_PRICE_OFFER_UI = {
  TAB_DETAILS: "О товаре",
  TAB_AUCTION: "Аукцион",
  AUCTION_SHORTCUT: "В аукцион",
  DETAILS_TEASER_TITLE: "Аукцион",
  DETAILS_TEASER_BEST_OFFER: (priceLabel: string) => `Топ ставка: ${priceLabel}`,
  DETAILS_TEASER_NO_OFFERS: "Топ ставка:",
  DETAILS_TEASER_GO: "Предложить цену",
  DETAILS_TEASER_ARIA: "Открыть вкладку аукциона",
  SECTION_TOP_TITLE: "Топ ставок",
  SECTION_FORM_TITLE: "Ваша цена",
  LABEL_PRICE: "Ваша цена, ₽",
  INPUT_PLACEHOLDER: "Предложите свою цену",
  EMPTY_TOP: "Ставок пока нет",
  ERROR_PRICE_MAX: "Цена не может превышать 999 999 999 ₽",
  SUBMIT: "Предложить цену",
  UPDATE: "Изменить цену",
  CANCEL: "Отменить предложение",
  SUBMIT_LOADING: "Отправка…",
  STATUS_PENDING: "Ожидает решения продавца",
  STATUS_ACCEPTED: "Ставка принята — товар в корзине",
  STATUS_ORDERED: "Заказ по принятой цене оформлен",
  STATUS_REJECTED: "Отклонено",
  CONFIRMED_DATA_REQUIRED: "Доступно только пользователям с подтверждёнными данными",
  LOGIN_TO_BID: "Войдите, чтобы предложить цену",
  ACTION_ACCEPT: "Принять",
  ACTION_REJECT: "Отклонить",
  ACTION_PENDING: "Сохраняем…",
  ACCEPTED_BADGE: "Ожидает оплаты",
  GO_TO_CART: "Перейти в корзину",
  /** Вкладка «Аукцион» своего товара — паритет web `ProductPriceOfferSellerTab`. */
  SELLER_EMPTY: "Предложений пока нет",
  SELLER_LOADING: "Загрузка…",
  ARCHIVE_SECTION_TITLE: "История ставок",
  ARCHIVE_EMPTY: "Архив пуст",
} as const;

export const AUCTION_PAGE_UI = {
  TITLE: "Аукцион",
  COUNT_BIDS: (count: number) => `${count} моих ставок`,
  COUNT_OFFERS: (count: number) => `${count} входящих`,
  BID_PRICE_LABEL: "Ставка",
  PAY_DEADLINE_LABEL: "Оплатить до",
  EDIT_PRICE_LABEL: "Новая цена, ₽",
  /** Подпись под ценой в карточке своей ставки */
  PRICE_CAPTION_MINE: "ваша ставка",
  /** Подпись под ценой в карточке входящей ставки */
  PRICE_CAPTION_INCOMING: "ставка",
  STATUS_BUYER_PENDING: "Ждём ответа продавца",
  STATUS_SELLER_PENDING: "Ждёт вашего решения",
  EDIT_BID: "Изменить ставку",
  CANCEL_BID: "Отменить",
  SAVE_BID: "Сохранить",
  CLOSE_EDITOR: "Не менять",
  LOADING: "Загрузка аукциона…",
  ERROR_GENERIC: "Не удалось выполнить действие",
  BUYER_SECTION_TITLE: "Мои ставки",
  SELLER_SECTION_TITLE: "Ставки покупателей",
  BUYER_EMPTY: "У вас пока нет активных ставок",
  SELLER_EMPTY: "Входящих ставок пока нет",
  BOTH_EMPTY: "Активных ставок пока нет",
  COUNT_FILTERED: (shown: number, total: number) => `${shown} из ${total}`,
  COUNT_ITEMS: (count: number) => `${count} записей`,
  VIEW_FILTER_LABEL: "Раздел",
  VIEW_FILTER_BUYER: "Мои ставки",
  VIEW_FILTER_SELLER: "Ставки покупателей",
  OVERVIEW_BUYER_BIDS: "Мои ставки",
  OVERVIEW_INCOMING: "Входящие",
  OVERVIEW_ATTENTION: "Нужно действие",
  REFRESH: "Обновить",
  ATTENTION_FILTER_HINT: "Показаны ставки, где нужно ваше действие",
  COLLAPSED_BUYER_PAY: (price: string) => `В корзине: ${price}`,
  COLLAPSED_BUYER_PENDING: "Ожидает ответа продавца",
  COLLAPSED_SELLER_REVIEW: (price: string) => `Подтвердите ставку ${price}`,
  EXPAND_TOGGLE: (expanded: boolean) => (expanded ? "Свернуть" : "Развернуть"),
  EMPTY_BY_FILTER: "По выбранному фильтру ставок нет.",
  LOGIN_HINT: "Войдите, чтобы видеть аукцион.",
  LOGIN_BUTTON: "Войти",
} as const;

export const USER_STORY_UI = {
  ADD_LABEL: "Ваша история",
  LOADING: "Загрузка…",
  MEDIA_LOADING: "Загружаем медиа…",
  CREATE_TITLE: "Новый сторис",
  CAPTION_LABEL: "Текст (необязательно)",
  CAPTION_PLACEHOLDER: "До 150 символов…",
  PICK_PHOTO: "Фото",
  PICK_VIDEO: "Видео",
  PUBLISH: "Опубликовать",
  PUBLISHING: "Публикуем…",
  DELETE: "Удалить",
  DELETING: "Удаляем…",
  REPORT: "Пожаловаться",
  CLOSE: "Закрыть",
  VIEWS_COUNT_LABEL: (count: number) => `Просмотров: ${count}`,
  ERROR_GENERIC: "Не удалось выполнить действие",
  ERROR_IMAGE: "Не удалось обработать фото",
  ERROR_CAPTION: "Текст: не больше 150 символов",
  ERROR_MEDIA_REQUIRED: "Выберите фото или видео",
  ERROR_VIDEO_SIZE: "Видео: не больше 100 МБ",
  ERROR_VIDEO_TYPE: "Видео: только MP4, WebM или MOV",
  ERROR_VIDEO_ASPECT: "Видео: только вертикальный формат 9:16",
  ERROR_VIDEO_READ: "Не удалось прочитать видео",
  VIDEO_DURATION_HINT:
    "Максимум 30 секунд: более длинный ролик автоматически обрежется при загрузке. Исходный файл — до 100 МБ.",
  STORY_REPORT_TITLE: "Жалоба на сторис",
  STORY_REPORT_SUBMIT: "Отправить жалобу",
  STORY_REPORT_PENDING: "Отправляем…",
  STORY_REPORT_TEXT_LABEL: "Опишите проблему",
  STORY_REPORT_TEXT_PLACEHOLDER: "Текст жалобы…",
  STORY_REPORT_EMPTY: "Укажите текст жалобы",
  STORY_REPORTS_COUNT_LABEL: (count: number) => `Жалоб: ${count}`,
  STORY_REPORTS_OPEN_AUTHOR: "Автор",
  STORY_REPORTS_ACTION_DISMISS: "Отклонить жалобы",
  STORY_REPORTS_ACTION_HIDE: "Скрыть сторис",
  STORY_REPORTS_ACTION_PENDING: "Сохраняем…",
  STORY_REPORTS_STAFF_NOTE_LABEL: "Комментарий staff",
  STORY_REPORTS_STAFF_NOTE_PLACEHOLDER: "Обязательный комментарий…",
  MEDIA_LOAD_ERROR: "Не удалось загрузить медиафайл",
  PREV_STORY: "Предыдущий",
  NEXT_STORY: "Следующий",
} as const;

export const MOBILE_BOTTOM_NAV_UI = {
  NAV_ARIA: "Основная навигация",
  TAB_HOME: "Главная",
  TAB_HOME_ARIA: "На главный экран",
  TAB_CATALOG: "Категории",
  TAB_CATALOG_ARIA: "Каталог категорий",
  TAB_PLACE_PRODUCT: "Разместить товар",
  TAB_PLACE_PRODUCT_ARIA: "Разместить товар",
  TAB_PLACE_PRODUCT_LOGIN_ARIA: "Войдите, чтобы разместить товар",
  TAB_CART: "Корзина",
  TAB_CART_ARIA: "Корзина",
  TAB_PROFILE: "Профиль",
  TAB_PROFILE_ARIA: "Профиль",
} as const;

/** Паритет client `copy/promo-return-streak.js`. */
export const PROMO_RETURN_STREAK_DOCK_UI = {
  TITLE: "Скидка за возвращение",
  EYEBROW: "День",
  DAY: (day: number, maxDay: number) => `День ${day} из ${maxDay}`,
  DAY_BOLD: (day: number, maxDay: number) => `${day} / ${maxDay}`,
  DAY_TICK: (day: number) => `Д${day}`,
  DISCOUNT: (percent: number) => `−${percent}%`,
  TOMORROW: (percent: number) => `Завтра −${percent}%`,
  CLAIM: "Забрать",
  CLAIM_ARIA: "Забрать скидку за возвращение",
  CLAIM_PENDING: "…",
  CLAIMED: "Скидка активна сегодня",
  CLAIMED_SHORT: "Активна",
  USED: "Использована",
  USED_HINT: "Завтра снова день 1",
  HINT: "Продвижение, баннер, каталог, розыгрыш",
  DESCRIPTION:
    "Заходите каждый день, забирайте скидку и тратьте на продвижение, баннер, каталог или розыгрыш.",
  ERROR_FALLBACK: "Не удалось забрать скидку",
} as const;

export const HEADER_USERS_BUTTON_UI = {
  TOGGLE_ARIA: "Действия аккаунта",
  MENU_ARIA: "Действия аккаунта",
  MENU_CLOSE_ARIA: "Закрыть меню",
  MENU_ITEM_USERS_ARIA: "Пользователи",
  MENU_ITEM_TERMS_ARIA: "Пользовательское соглашение",
  MENU_ITEM_FAQ_ARIA: "Частые вопросы",
  MENU_ITEM_NOTIFICATIONS_ARIA: "Уведомления",
  MENU_ITEM_PLACEHOLDER_ARIA: (index: number) => `Пункт ${index} (скоро)`,
} as const;

export const CURATED_PRODUCT_COMPACT_CARD_UI = {
  NO_IMAGE: "Нет фото",
  OPEN_ARIA: (name?: string) => `Открыть товар ${name ?? ""}`.trim(),
} as const;

/** Паритет client `CURATED_LIST_CAROUSEL_UI` — кнопка «Все» + sheet. */
export const CURATED_LIST_CAROUSEL_UI = {
  VIEW_ALL: "Все",
  VIEW_ALL_ARIA: (listTitle: string) => `Все из подборки «${listTitle}»`,
  SHEET_CLOSE_ARIA: "Закрыть подборку",
  SHEET_ARIA: "Подборка",
} as const;

export const HOME_FEED_UI = {
  CURATED_SECTION_ARIA: "Подборки товаров",
  CURATED_CATEGORIES_SECTION_ARIA: "Подборки категорий",
  RAFFLES_SECTION_TITLE: "Розыгрыш",
  RAFFLES_SECTION_ARIA: "Розыгрыши",
  SHOW_RAFFLES: "Открыть розыгрыш",
  HIDE_RAFFLES: "Скрыть розыгрыш",
  STORIES_SECTION_ARIA: "Сторисы",
} as const;

export const RAFFLE_FEATURED_UI = {
  BADGE: "Розыгрыш",
  OPEN_PRODUCTS: "Товары розыгрыша",
} as const;

export const SITE_HEADER_BANNER_UI = {
  CAROUSEL_ARIA: "Баннеры на главной",
  AUTOPLAY_MS: 5000,
  AD_BADGE: "Реклама",
} as const;

export const RAFFLE_FEATURED_CAROUSEL_UI = {
  PREV: "Предыдущий розыгрыш",
  NEXT: "Следующий розыгрыш",
  SLIDE_ARIA: (index: number, total: number) => `Слайд ${index} из ${total}`,
  AUTOPLAY_MS: 6000,
} as const;

export const RAFFLE_FEATURED_BANNER_UI = {
  BADGE: "Розыгрыш",
  DETAILS_TEASER_TITLE: "Розыгрыш",
  DETAILS_TEASER_SUBTITLE: "Забери главный приз",
  DETAILS_TEASER_ARIA: "Открыть розыгрыш",
  PROGRESS: (progress: number, target: number) => `${progress} / ${target} продаж`,
  REMAINING: (left: number) => `Осталось ${left}`,
  STAT_GOAL: "Цель",
  STAT_SOLD: "Продано",
  STAT_PARTICIPANTS: "Участники",
  STAT_SOLD_VALUE: (sold: number, target: number) => `${sold} из ${target}`,
  COMPLETED: "Завершён",
  WINNER_TITLE: "Победитель розыгрыша",
  WINNER_FALLBACK_NAME: "Пользователь",
  WINNER_OPEN_PROFILE_ARIA: (userName: string) => `Открыть профиль ${userName}`,
  OPEN_PRODUCTS: "Товары розыгрыша",
  OPEN_INSTAGRAM: "Итоги в Instagram",
  DESCRIPTION_LINK: "Описание",
  DESCRIPTION_MODAL_TITLE: "Описание",
  DESCRIPTION_OPEN_ARIA: "Открыть полное описание розыгрыша",
  INFO_TOGGLE_OPEN_ARIA: "Показать название и описание розыгрыша",
  INFO_TOGGLE_CLOSE_ARIA: "Скрыть название и описание розыгрыша",
  CLOSE: "Закрыть",
} as const;

export const RAFFLE_PRIZE_MEDIA_UI = {
  SOUND_TOGGLE_ARIA: (muted: boolean) =>
    muted ? "Включить звук видео розыгрыша" : "Выключить звук видео розыгрыша",
} as const;

export const RAFFLE_MANAGE_UI = {
  GROUP_LABEL: "Управление розыгрышем",
  MENU_CLOSE_ARIA: "Закрыть меню управления розыгрышем",
  EDIT: "Изменить",
  DELETE: "Удалить",
  PAUSE: "Снять с витрины",
  DELETE_CONFIRM_OWNER:
    "Удалить розыгрыш? Участие товаров будет снято, восстановить нельзя.",
  DELETE_CONFIRM_STAFF: "Удалить розыгрыш без возможности восстановления?",
  LIVE_SECTION_TITLE: "Розыгрыш на главной",
} as const;

export const RAFFLE_PRODUCTS_PAGE_UI = {
  TITLE: "Товары розыгрыша",
  EYEBROW: "Розыгрыш",
  LOADING: "Загрузка…",
  EMPTY: "Нет товаров в этом розыгрыше.",
  FETCH_FALLBACK: "Не удалось загрузить товары розыгрыша",
  ORGANIZERS_ARIA: "Организаторы розыгрышей",
  ORGANIZER_FALLBACK: "Организатор",
  OPEN_ORGANIZER_RAFFLE_ARIA: (name: string) => `Розыгрыш организатора: ${name}`,
  PARTICIPANTS_OPEN_ARIA: (count: number) =>
    `Участники розыгрыша: ${count}. Открыть список`,
} as const;

/** Окно «Участники» на странице розыгрыша — паритет web. */
export const RAFFLE_PARTICIPANTS_SHEET_UI = {
  TITLE: "Участники",
  CLOSE: "Закрыть",
  HINT: "Покупка засчитывается, когда покупатель подтвердил получение",
  LOADING: "Загружаем участников",
  EMPTY: "Пока никто не участвует — станьте первым.",
  RETRY: "Повторить",
  ITEM_FORMS: ["товар", "товара", "товаров"] as const,
  OPEN_PROFILE_ARIA: (userName: string) => `Открыть профиль: ${userName}`,
  SHOWN_OF_TOTAL: (shown: number, total: number) =>
    `Показаны первые ${shown} из ${total}`,
} as const;

export const INSTALLMENT_UI = {
  PAGE_TITLE: "Рассрочка",
  VIEW_FILTER_LABEL: "Раздел рассрочки",
  VIEW_FILTER_PURCHASES: "Покупки",
  VIEW_FILTER_SALES: "Продажи",
  TAB: "Рассрочка",
  SHORTCUT: "В рассрочку",
  BADGE: "Рассрочка",
  DETAILS_TEASER_TITLE: "Рассрочка",
  DETAILS_TEASER_FROM_MONTHLY: (monthlyLabel: string) => `от ${monthlyLabel}`,
  DETAILS_TEASER_GO: "Оформить сейчас",
  DETAILS_TEASER_ARIA: "Открыть вкладку рассрочки",
  CONTRACT_PLAN: "План",
  BUYER_HINT: "Оформление рассрочки доступно пользователям с подтверждёнными данными.",
  BUYER_REQUIRES_CONFIRMED:
    "Рассрочка доступна только пользователям с подтверждёнными данными.",
  PLANS_LABEL: "План рассрочки",
  FIRST_PAYMENT_LATER: "первый платёж позже",
  QUANTITY_LABEL: "Количество",
  QUANTITY_AVAILABLE: (max: number) => `Доступно: ${max}`,
  QUANTITY_DECREASE: "Меньше",
  QUANTITY_INCREASE: "Больше",
  PLAN_PER_MONTH: (formatted: string) => `${formatted}/мес`,
  PLAN_MONTHS: (months: number) => `${months} мес`,
  QUANTITY_EXCEEDS_STOCK: (max: number) => `В наличии только ${max} шт.`,
  MONTHLY_LABEL: "Ежемесячно",
  BUYER_PRODUCT_PRICE_LABEL: "Цена товара",
  BUYER_MARKUP_LABEL: "Переплата",
  TOTAL_LABEL: "Итого по договору",
  PAYMENT_METHOD_LABEL: "Способ оплаты",
  SUBMIT: "Оформить рассрочку",
  SUBMITTING: "Оформляем…",
  SELECT_PLAN: "Выберите план рассрочки",
  CONTRACT_SUCCESS: "Рассрочка оформлена. Следите за графиком платежей.",
  ERROR_GENERIC: "Не удалось выполнить действие",
  PASSPORT_SHARE_CONSENT_TITLE: "Согласие на передачу паспортных данных",
  PASSPORT_SHARE_CONSENT_PARAGRAPHS: [
    "Нажимая «Разрешить и оформить», вы даёте отдельное согласие оператору сервиса Gitorg на передачу продавцу выбранного товара ваших паспортных данных, ранее предоставленных при подтверждении аккаунта: фамилия, имя, отчество (при наличии), дата рождения, серия и номер паспорта, сведения о выдаче (кем выдан, дата выдачи, код подразделения), а также фотография с паспортом в руках.",
    "Цель передачи — идентификация покупателя и рассмотрение (исполнение) заявки на покупку товара в рассрочку по этой сделке. Получатель — продавец указанного товара (третье лицо). Передача выполняется однократно в составе заявки на покупку.",
    "Согласие даётся добровольно. Без него оформить покупку в рассрочку нельзя. Отказ («Отмена») не ограничивает иные покупки без рассрочки.",
    "Вы вправе отозвать согласие, обратившись к оператору по контактам из Политики конфиденциальности. Отзыв не отменяет законность передачи, уже совершённой до отзыва. Дальнейшую обработку полученных данных продавец осуществляет самостоятельно в соответствии с законодательством РФ.",
    "Подтверждая действие, вы также подтверждаете, что ознакомлены с Политикой конфиденциальности сервиса.",
  ],
  PASSPORT_SHARE_CONSENT_CANCEL: "Отмена",
  PASSPORT_SHARE_CONSENT_CONFIRM: "Разрешить и оформить",
  PASSPORT_SHARE_SECTION: "Паспорт покупателя",
  PASSPORT_SHARE_SELFIE_SECTION: "Фото с паспортом в руках",
  PASSPORT_SHARE_SELFIE_OPEN: "Открыть фото в полном размере",
  PASSPORT_SHARE_SELFIE_MISSING: "Фото не приложено",
  PASSPORT_SHARE_SELFIE_LOAD_ERROR: "Не удалось загрузить фото",
  MODERATION_PENDING: "Программа на модерации",
  MODERATION_REJECTED: "Программа отклонена",
  MODERATION_APPROVED: "Рассрочка активна",
  SELLER_TAB_HINT: "Настройте планы в «Изменить товар» → «Продать в рассрочку».",
  SELLER_PROFILE_ARIA: (sellerName: string) => `Профиль продавца: ${sellerName}`,
  CONTRACT_PRODUCT: "Товар",
  BUYER_PROFILE_ARIA: (buyerName: string) => `Профиль покупателя: ${buyerName}`,
  DISPUTES_PAGE_TITLE: "Споры по рассрочке",
  DISPUTES_PAGE_LOADING: "Загрузка споров…",
  DISPUTES_PAGE_EMPTY: "Нет открытых споров.",
  COUNT_DISPUTES: (count: number) => `${count} споров`,
  DISPUTE_CONTRACT_LABEL: "Контракт",
  DISPUTE_REASON_LABEL: "Причина",
  DISPUTE_REASON: "Причина",
  DISPUTE_RESOLVE_NOTE: "Комментарий staff",
  DISPUTE_PARTIAL_AMOUNT: "Сумма возврата, ₽",
  DISPUTE_ACTION_CLOSE: "Закрыть договор",
  DISPUTE_ACTION_CANCEL: "Отменить договор",
  DISPUTE_ACTION_ADJUST: "Сдвинуть график",
  DISPUTE_ACTION_REFUND: "Частичный возврат",
  SELLER_LABEL: "Продавец",
  BUYER_LABEL: "Покупатель",
  CONTRACT_STATUS: "Статус",
  CONTRACT_PAID: "Оплачено",
  CONTRACT_REMAINING: "Осталось",
  PAYMENTS_HEADING: "График платежей",
  MARK_PAID: "Я оплатил",
  CONFIRM_PAYMENT: "Подтвердить оплату",
  REJECT_PAYMENT: "Отклонить оплату",
  REJECT_EARLY_PAYOFF: "Отклонить досрочное погашение",
  EARLY_PAYOFF: "Досрочное погашение",
  CANCEL_EARLY_PAYOFF: "Отклонить досрочное погашение",
  CONFIRM_EARLY_PAYOFF: "Подтвердить досрочное погашение",
  OPEN_DISPUTE: "Открыть спор",
  DISPUTE_REASON_PLACEHOLDER: "Причина спора…",
  ACTION_PENDING: "Сохраняем…",
  OVERDUE_BADGE: "Просрочка",
  CONTRACT_DAYS_LEFT: (days: number) => `Дней до конца: ${days}`,
  PAYMENTS_FOCUS_HEADING: "Сейчас",
  PAYMENTS_UPCOMING_SUMMARY: (count: number) => `Запланировано · ${count}`,
  PAYMENTS_HISTORY_SUMMARY: (count: number) => `Оплачено · ${count}`,
  PAYMENT_DUE: "Срок",
  PAYMENTS_PAGE_TITLE: "Покупки - Рассрочка",
  COUNT_CONTRACTS: (count: number) => `${count} договоров`,
  CONTRACT_STATUS_FILTER_LABEL: "Статус",
  PAYMENTS_PAGE_LOADING: "Загрузка рассрочек…",
  PAYMENTS_PAGE_EMPTY: "У вас пока нет рассрочек.",
  PAYMENTS_PAGE_EMPTY_BY_FILTER: "По выбранному статусу рассрочек нет.",
  COUNT_FILTERED: (shown: number, total: number) => `${shown} из ${total}`,
  PAYMENTS_OVERVIEW_ACTIVE: "Активные",
  PAYMENTS_OVERVIEW_ATTENTION: "Нужно действие",
  PAYMENTS_OVERVIEW_REMAINING: "Осталось всего",
  PAYMENTS_EXPAND_ALL: "Развернуть все",
  PAYMENTS_COLLAPSE_ALL: "Свернуть все",
  PAYMENTS_REFRESH: "Обновить",
  PAYMENTS_NEXT_DUE: (amount: string, date: string) =>
    `След. платёж: ${amount} · ${date}`,
  PAYMENTS_ATTENTION_FILTER_HINT: "Показаны договоры, где нужно ваше действие",
  PAYMENTS_EXPAND_TOGGLE: (expanded: boolean) => (expanded ? "Свернуть" : "Развернуть"),
  SALES_PAGE_TITLE: "Продажи - Рассрочка",
  SALES_PAGE_LOADING: "Загрузка продаж…",
  SALES_PAGE_EMPTY: "Продаж в рассрочку пока нет.",
  SALES_PAGE_EMPTY_BY_FILTER: "По выбранному статусу продаж нет.",
  SALES_OVERVIEW_REMAINING: "К получению",
  SALES_ATTENTION_FILTER_HINT: "Показаны продажи, где нужно подтвердить оплату",
  SALES_NEXT_ACTION_EARLY_PAYOFF: "Досрочное погашение — ждёт подтверждения",
  CONTRACT_STATUS_FILTER_ALL: "Все",
  CONTRACT_STATUS_FILTER_IN_PROGRESS: "Активные",
  CONTRACT_STATUS_FILTER_COMPLETED: "Завершённые",
  CONTRACT_STATUS_FILTER_DEFAULTED: "Просрочена",
  CONTRACT_STATUS_FILTER_CANCELLED: "Отменённые",
  LOGIN_HINT: "Войдите, чтобы видеть рассрочки.",
  LOGIN_BUTTON: "Войти",
  PROGRAM_MODAL_REJECTED_HINT:
    "Программа была отклонена ранее. Исправьте планы и сохраните снова — рассрочка сразу станет доступна покупателям.",
  PROGRAM_MODAL_APPROVED_HINT:
    "Рассрочка активна — покупатели могут оформить её на этот товар.",
  PROGRAM_MODAL_TITLE: "Рассрочка на товар",
  PROGRAM_MODAL_PLAN_NUMBER: (n: number) => `План ${n}`,
  PROGRAM_MODAL_PLAN_TITLE: "Название плана",
  PROGRAM_MODAL_PLAN_TITLE_PLACEHOLDER: "Например: Стандарт",
  PROGRAM_MODAL_ERROR_NO_PLANS: "Добавьте хотя бы один план рассрочки",
  PROGRAM_MODAL_ERROR_PLAN_TITLE: (planNumber: number) =>
    `План ${planNumber}: укажите название`,
  PROGRAM_MODAL_ERROR_PLAN_TITLE_MAX: (planNumber: number, maxLength: number) =>
    `План ${planNumber}: название не длиннее ${maxLength} символов`,
  PROGRAM_MODAL_ERROR_PLAN_MONTHS: (planNumber: number, min: number, max: number) =>
    `План ${planNumber}: срок ${min}–${max} мес.`,
  PROGRAM_MODAL_ERROR_PLAN_MONTHLY: (planNumber: number, minRub: number) =>
    `План ${planNumber}: платёж от ${minRub} ₽`,
  PROGRAM_MODAL_MONTHS: "Месяцев",
  PROGRAM_MODAL_MARKUP_PERCENT: "Надбавка, %",
  PROGRAM_MODAL_MONTHLY: "Платёж, ₽",
  PROGRAM_MODAL_PLAN_ORIGINAL_PRICE: (formatted: string) => `Цена товара: ${formatted}`,
  PROGRAM_MODAL_PLAN_MARKUP: (rubFormatted: string, percent: number) =>
    `Надбавка: +${rubFormatted} (+${percent}%)`,
  PROGRAM_MODAL_PLAN_TOTAL: (formatted: string) => `Итого ${formatted}`,
  PROGRAM_MODAL_FIRST_NOW: "Первый платёж сразу",
  PROGRAM_MODAL_ADD_PLAN: "Добавить план",
  PROGRAM_MODAL_REMOVE_PLAN: "Удалить",
  PROGRAM_MODAL_SAVE: "Сохранить",
  PROGRAM_MODAL_SAVING: "Сохраняем…",
  PROGRAM_MODAL_MAX_PLANS: (max: number) => `Не больше ${max} планов`,
  PROGRAM_MODAL_SUCCESS: "Программа сохранена и активна",
  PROGRAM_MODAL_CLOSE: "Закрыть",
  CONTRACT_STATUS_LABEL: {
    pending_first_payment: "Ожидает первый платёж",
    active: "Активна",
    completed: "Завершена",
    defaulted: "Просрочена",
    cancelled: "Отменена",
  } as Record<string, string>,
  PAYMENT_STATUS_LABEL: {
    scheduled: "Запланирован",
    due: "К оплате",
    overdue: "Просрочен",
    pending_confirmation: "Ожидает подтверждения",
    paid: "Оплачен",
  } as Record<string, string>,
} as const;

export const CHECKOUT_FORM_UI = {
  HEADING: "Оформление заказа",
  SHIPPING_PROVIDER_CDEK: "СДЭК",
  SHIPPING_PROVIDER_YANDEX: "Яндекс Доставка",
  YANDEX_UNAVAILABLE: "Яндекс Доставка сейчас не отвечает",
  YANDEX_POINT_REQUIRED:
    "Выберите пункт выдачи Яндекса и укажите получателя с телефоном",
  YANDEX_CARD_ONLY: "С Яндекс Доставкой оплата только картой в пункте выдачи",
  YANDEX_POINT_LABEL: "Пункт выдачи Яндекса",
  YANDEX_RECIPIENT_PHONE: "Телефон получателя — на него Яндекс пришлёт код получения",
  YANDEX_NO_POINTS:
    "В этом городе нет пунктов Яндекса с оплатой картой — выберите другую службу",
  YANDEX_PRICE: (formatted: string, days: number | null) =>
    days ? `${formatted} · ${days} дн.` : formatted,
  YANDEX_PRICING: "Считаем доставку…",
  YANDEX_CARD_ONLY_HINT:
    "Товар и доставку вы оплатите картой в пункте выдачи Яндекса, когда заберёте заказ",
  /** «Экспресс» — курьер Яндекса до двери (паритет web `YANDEX_EXPRESS_*`). */
  SHIPPING_PROVIDER_YANDEX_EXPRESS: "Яндекс Экспресс",
  YANDEX_EXPRESS_REQUIRED:
    "Для курьера Яндекса укажите адрес с точкой на карте и получателя с телефоном",
  YANDEX_EXPRESS_CARD_HINT:
    "Курьер Яндекса привезёт заказ сегодня. Товар и доставку оплатите курьеру картой",
  YANDEX_EXPRESS_CARD_ONLY: "С курьером Яндекса оплата только картой при получении",
  YANDEX_EXPRESS_NEED_GEO:
    "Выберите адрес из подсказок или отметьте точку на карте — курьер едет по координатам",
  YANDEX_EXPRESS_PRICING: "Считаем курьера…",
  YANDEX_EXPRESS_UNAVAILABLE:
    "Курьер Яндекса по этому адресу не едет — выберите другую службу",
  YANDEX_EXPRESS_PRICE: (formatted: string, minutes: number | null) =>
    minutes ? `${formatted} · курьер ~${minutes} мин в пути` : formatted,
  /** Примерная цена внешней службы (ЛОБО) — паритет web `CheckoutShippingEstimate`. */
  SHIPPING_PROVIDER_LOBO: "ЛОБО",
  /** Курьеры площадки на товаре — паритет web badge/courier. */
  SHIPPING_PROVIDER_GITORG: "Курьеры Gitorg",
  /** Паритет web `SHIPPING_PROVIDER_COURIER` — карточка выбора. */
  SHIPPING_PROVIDER_COURIER: "Курьеры Gitorg",
  GITORG_COURIER_CARD_ONLY_HINT: "С курьером площадки — оплата картой при получении",
  /** Цена службы в итоге: у ЛОБО примерная (web `CARRIER_DELIVERY_APPROX`). */
  CARRIER_DELIVERY_APPROX: (formatted: string) => `≈ ${formatted}`,
  SHIPPING_ESTIMATE_UNAVAILABLE:
    "Стоимость доставки посчитаем позже — её назовёт курьер.",
  SHIPPING_ESTIMATE_OUT_OF_ZONE:
    "Служба доставки не возит по этому адресу. Выберите самовывоз или другой адрес.",
  SHIPPING_PROVIDER_BADGE_CAPTION: "Доставку выполняет",
  SHIPPING_PROVIDER_BADGE_CAPTION_PLURAL: "Доставку выполняют",
  SHIPPING_PROVIDER_BADGE_SELLER: "Продавец",
  SHIPPING_PROVIDER_BADGE_COURIER: "Курьеры Gitorg",
  SHIPPING_PROVIDER_SINGLE_COURIER: "Доставку выполняют курьеры Gitorg",
  SHIPPING_PROVIDER_SINGLE_SELLER: "Доставку выполняет продавец",
  CDEK_UNAVAILABLE: "СДЭК сейчас не отвечает",
  CDEK_POINT_REQUIRED: "Выберите пункт выдачи СДЭК и укажите получателя с телефоном",
  CDEK_CITY_LABEL: "Город получения",
  CDEK_CITY_PLACEHOLDER: "Например, Москва",
  CDEK_FIND_POINTS: "Найти пункты",
  CDEK_LOADING: "Ищем пункты выдачи…",
  CDEK_NO_POINTS: "В этом городе пунктов СДЭК не нашлось — проверьте название",
  CDEK_POINT_LABEL: "Пункт выдачи",
  CDEK_POINT_PLACEHOLDER: "Выберите пункт",
  CDEK_POINT_SEARCH_PLACEHOLDER: "Улица или номер дома",
  CDEK_POINTS_MORE: (shown: number, total: number) =>
    `Показаны ${shown} из ${total} — уточните адрес в поиске`,
  CDEK_POINTS_NOT_MATCHED: "По такому адресу пунктов нет — измените запрос",
  CDEK_TARIFF_LABEL: "Тариф",
  CDEK_RECIPIENT_NAME: "Получатель (ФИО)",
  CDEK_RECIPIENT_PHONE: "Телефон получателя — СДЭК позвонит, когда посылка придёт",
  CDEK_RECIPIENT_PHONE_PLACEHOLDER: "+7 9XX XXX-XX-XX",
  CDEK_PAY_ON_PICKUP:
    "Доставку оплачиваете СДЭК при получении в пункте. В сумму заказа она не входит.",
  CDEK_APPROXIMATE: "Цена примерная: у части товаров не указаны вес и габариты.",
  SELLER_DELIVERY_LEGEND: "Доставка продавцом",
  SELLER_DELIVERY_FREE: "Бесплатно",
  SELLER_DELIVERY_FROM: (price: string) => `от ${price}`,
  SELLER_DELIVERY_NEED_ADDRESS:
    "Точная сумма появится, когда выберете адрес: она зависит от расстояния по дорогам",
  SELLER_DELIVERY_CALCULATING: "Считаем расстояние по дорогам…",
  SELLER_DELIVERY_FREE_FROM: (price: string) => `Бесплатно от ${price}`,
  SELLER_DELIVERY_DISTANCE: (km: number) => `${km} км по дорогам`,
  SELLER_DELIVERY_DISTANCE_ESTIMATE: (km: number) =>
    `≈ ${km} км по дорогам — маршрут сейчас не построился, расстояние оценено по карте`,
  SELLER_DELIVERY_MAP_ATTRIBUTION: "Маршрут по данным © участники OpenStreetMap",
  SELLER_DELIVERY_QUOTE_FALLBACK: "Не удалось посчитать доставку",
  TOTAL_GOODS: "Товары",
  TOTAL_DELIVERY: "Доставка",
  TOTAL_TO_PAY: "Итого",
  LABEL_FULFILLMENT: "Способ получения",
  LABEL_SAVED_ADDRESSES: "Сохранённые адреса",
  SAVED_ADDRESS_OTHER: "Указать другой на карте",
  FULFILLMENT_PICKUP: "Самовывоз",
  FULFILLMENT_DELIVERY: "Доставка",
  FULFILLMENT_DELIVERY_SOON: "Скоро",
  FULFILLMENT_DELIVERY_UNAVAILABLE: "Доставка недоступна для выбранных товаров",
  FULFILLMENT_PICKUP_UNAVAILABLE: "Самовывоз недоступен для выбранных товаров",
  PICKUP_ADDRESS_LABEL: "Откуда забрать заказ",
  PICKUP_MULTI_HINT: "Несколько точек — каждый товар по своему адресу",
  CHECKOUT_PICK_LOCATION: "Выберите точку",
  LABEL_DELIVERY_ADDRESS: "Адрес доставки",
  PLACEHOLDER_DELIVERY_ADDRESS: "Город, улица, дом",
  LABEL_FLAT: "Комментарий",
  PLACEHOLDER_FLAT: "подъезд, этаж, кв",
  LABEL_PAYMENT_METHOD: "Способ оплаты",
  LABEL_PAYMENT_METHOD_DELIVERY: "Оплата доставки",
  PAYMENT_METHOD_CARD_SOON: "Скоро",
  PAYMENT_METHOD_NOT_ACCEPTED: "Продавец не принимает",
  LABEL_SHIPPING_PROVIDER: "Служба доставки",
  SHIPPING_PROVIDER_SELLER: "Доставка продавцом",
  SHIPPING_PROVIDER_SOON: "Скоро",
  LABEL_SHIPPING_SERVICE: "Тип доставки",
  SHIPPING_SERVICE_COURIER: "Курьер",
  SHIPPING_SERVICE_PICKUP_POINT: "Пункт выдачи",
  SHIPPING_PROVIDER_HINT:
    "Сейчас товар доставляет продавец. СДЭК, Яндекс Доставка и Почта России появятся позже.",
  SUBMIT_IDLE: "Оформить заказ",
  SUBMIT_LOADING: "Оформляем…",
  SUCCESS: "Заказ успешно оформлен",
  ERROR_GENERIC: "Не удалось оформить заказ",
  ERROR_PICKUP_REQUIRED: "У товара нет адреса самовывоза — оформить заказ нельзя",
} as const;

export const PRODUCT_PICKUP_UI = {
  SAVED_ADDRESSES_LABEL: "Ваши адреса",
  /** Товар едет к покупателю: адрес — место, откуда его заберут. */
  SHIPPING_FROM_LABEL: "Адрес отправки",
  SHIPPING_FROM_HINT: (carrier: string) =>
    `Отсюда курьер службы ${carrier} заберёт товар. Выберите адрес ниже или добавьте новый.`,
  SHIPPING_FROM_HINT_SELLER:
    "Отсюда вы повезёте товар покупателю. Выберите адрес ниже или добавьте новый.",
  SHIPPING_FROM_HINT_COURIER:
    "Отсюда курьер Gitorg заберёт товар. Выберите адрес ниже или добавьте новый.",
  SHIPPING_FROM_HINT_PICKUP: "Этот же адрес покупатель увидит как точку самовывоза.",
  SHIPPING_FROM_UNKNOWN: (address: string) =>
    `Проверьте адрес отправки: «${address}» не совпадает ни с одним адресом из ваших. Курьер приедет именно туда.`,
  SAVED_ADDRESS_OTHER: "Указать другой на карте",
  ADD_LOCATION: "Добавить точку на карте",
  REMOVE_LOCATION: "Убрать точку",
  ERROR_ADDRESS_NOT_ADDED:
    "Адрес в поле не добавлен в точки — нажмите «Добавить точку на карте» или очистите поле",
  PICKUP_MULTI_HINT: "Отметьте адреса, откуда покупатель сможет забрать товар",
  LOCATION_DEFAULT: "По умолчанию",
  SET_DEFAULT_LOCATION: "Сделать основной",
  LOCATIONS_LIST_LABEL: "Выбранные точки",
  DEFAULT_LOCATION_HINT: "Основная точка — адрес товара в карточке и в заказе",
  LOCATION_RESOLVING: "Определяем координаты…",
  /** Показываем, только когда подсказки координат так и не дали. */
  LOCATION_NEEDS_COORDS: "Уточните адрес на карте, чтобы использовать его как точку",
  LOCATIONS_MAX: (max: number) => `Не больше ${max} точек самовывоза`,
  FULFILLMENT_LEGEND: "Выберите способ получения",
  FULFILLMENT_PICKUP: "Самовывоз",
  FULFILLMENT_DELIVERY: "Доставка продавцом",
  CARRIERS_LEGEND: "Выберите способ доставки",
  SOON_BADGE: " · скоро",
  METHODS_REQUIRED_HINT: "Можно выбрать несколько. Хотя бы один способ обязателен.",
  METHODS_BOTH_HINT:
    "Покупатель выберет самовывоз или доставку. Адрес ниже — точка самовывоза / отправления.",
  PICKUP_HINT: "Укажите адрес и отметьте точку на карте (или выберите из подсказок).",
  DELIVERY_CARRIERS_HINT:
    "Покупатель укажет адрес доставки. Службы СДЭК / Яндекс / Почта — позже; пока доставляете сами.",
  ADDRESS_LABEL: "Адрес продажи",
  ADDRESS_LABEL_WAREHOUSE: "Адрес точки отправления",
  MAP_ARIA: "Карта точки самовывоза",
  DETAILS_TITLE: "Самовывоз",
  DETAILS_ROUTE: "Маршрут",
  DETAILS_OPEN_MAP: "Открыть на карте",
  DETAILS_NO_ADDRESS: "Адрес самовывоза не указан",
  DETAILS_LOCATION_DEFAULT: "По умолчанию",
  DETAILS_DELIVERY_HINT: "Адрес укажете при оформлении заказа",
  /** Перевозчик в панели «Получение» — паритет web `PRODUCT_PICKUP_UI`. */
  FULFILLMENT_DELIVERY_ANY: "Доставка",
  FULFILLMENT_COURIER: "Курьеры Gitorg",
  CDEK_NEEDS_KEYS: " · подключите ключи в «Доставка и оплата»",
  DETAILS_LOBO_HINT:
    "Курьер до двери по Чеченской Республике. Доставку оплатите курьеру наличными — цену покажем при оформлении",
  // Объявления без корзины: адрес — место встречи, а не точка выдачи.
  DEAL_DETAILS_TITLE: {
    viewing: "Место осмотра",
    service: "Адрес исполнителя",
  } as Record<string, string>,
  DEAL_DETAILS_NO_ADDRESS: {
    viewing: "Место осмотра не указано",
    service: "Адрес исполнителя не указан",
  } as Record<string, string>,
  DEAL_SERVICE_LOCATION_HINTS: {
    at_client: "Исполнитель приедет к вам",
    at_provider: "Приходите по адресу исполнителя",
    online: "Удалённо, по видеосвязи или в переписке",
  } as Record<string, string>,
} as const;

export const ADDRESS_DELIVERY_UI = {
  LABEL_LINE: "Адрес (город, улица, дом)",
  PLACEHOLDER_LINE: "Начните вводить и выберите из списка",
  HINT_LINE: "Выберите вариант из подсказок DaData",
  LABEL_FLAT: "Квартира / офис",
  SUGGESTIONS_LOADING: "Загрузка подсказок…",
  SUGGEST_ERROR: "Подсказки недоступны",
  NO_SUGGESTIONS: "Ничего не найдено",
  CLEAR_LINE_ARIA: "Очистить адрес",
  SERVICE_UNAVAILABLE:
    "Подсказки адреса временно недоступны — можно ввести адрес вручную или указать на карте",
  SERVICE_RETRY: "Повторить",
  MAP_ARIA: "Карта: укажите точку адреса",
  MAP_PICK_HINT: "Или укажите точку на карте",
  MAP_OPEN: "Указать на карте",
  MAP_DONE: "Готово",
  MAP_GEOLOCATE_LOADING: "Определяем адрес…",
  MAP_GEOLOCATE_NO_HOUSE:
    "Дом по точке не найден — адрес подставлен, уточните из списка при необходимости",
  MAP_GEOLOCATE_EMPTY:
    "Не удалось определить адрес — сдвиньте точку или введите вручную",
  MAP_GEOLOCATE_ERROR: "Не удалось определить адрес по карте",
} as const;

export const USER_SAVED_ADDRESSES_UI = {
  SECTION_LABEL: "Сохранённые адреса",
  LABEL_DEFAULT: "По умолчанию",
  LABEL_NAME: "Метка",
  PLACEHOLDER_NAME: "Дом, работа…",
  ADD: "Добавить адрес",
  EDIT: "Изменить",
  REMOVE: "Удалить",
  SAVE: "Сохранить адрес",
  CANCEL: "Отмена",
  EMPTY: "Адреса не добавлены",
  ERROR_MAX_COUNT: (max: number) => `Не больше ${max} адресов`,
  ERROR_DEFAULT_REQUIRED: "Укажите адрес по умолчанию",
  ERROR_DUPLICATE: "Такой адрес уже добавлен",
  ERROR_LABEL_MAX: (max: number) => `Метка не длиннее ${max} символов`,
  REMOVE_CONFIRM: "Удалить этот адрес?",
  ERROR_DRAFT_OPEN: "Сохраните или отмените редактирование адреса",
  MOBILE_DEFAULT_EDIT_HINT: "Ниже можно изменить адрес по умолчанию для доставки",
  FORMAT_LINE: (line: string, flat: string) => {
    const trimmedFlat = String(flat ?? "").trim();
    return trimmedFlat ? `${line}, кв ${trimmedFlat}` : line;
  },
} as const;

/** Паритет web `PRODUCT_SEARCH_INPUT_UI`. */
export const PRODUCT_SEARCH_INPUT_UI = {
  PLACEHOLDER: "Поиск товара по названию…",
  ARIA_LABEL: "Поиск товаров",
  CLEAR_ARIA: "Очистить поле поиска",
  PENDING_ARIA: "Идёт поиск",
} as const;

export const COMMERCE_CARD_UI = {
  EXPAND: "раскрыть",
  COLLAPSE: "свернуть",
  EXPAND_TOGGLE_LABEL: (expanded: boolean) => (expanded ? "свернуть" : "раскрыть"),
  EXPAND_TOGGLE_ARIA: (expanded: boolean) => (expanded ? "Свернуть" : "Раскрыть"),
} as const;

export const PAYMENT_UI = {
  CONFIG_FALLBACK: "Не удалось узнать доступные способы оплаты",
  CREATE_FALLBACK: "Не удалось открыть оплату",
  OPEN_URL_ERROR: "Не удалось открыть страницу оплаты. Попробуйте ещё раз.",
} as const;

export const ORDER_CARD_UI = {
  ITEMS_HEADING: "Позиции",
  ADDRESS_LABEL: "Адрес доставки",
  /** У отправления с самовывозом — точка выдачи, не адрес покупателя. */
  PICKUP_ADDRESS_LABEL: "Забрать по адресу",
  TRACKING_LABEL: "Трек-номер",
  CDEK_STATUS_LABEL: "СДЭК",
  CDEK_PICK_UP_BY_LABEL: "Забрать до",
  PAYMENT_LABEL: "Оплата",
  PAYMENT_POINTS: "Баллами",
  PAYMENT_POINTS_WITH_DELIVERY: (deliveryMethodLabel: string) =>
    `Баллами, доставка — ${deliveryMethodLabel.toLowerCase()}`,
  CREATED_LABEL: "Создан",
  ORDER_NUMBER_LABEL: "Номер заказа",
  ORDER_NUMBER: (number: string) => `№ ${number}`,
  BUYER_LABEL: "Покупатель",
  SELLER_LABEL: "Продавец",
  ITEM_STATUS_LABEL: "Статус позиции",
  ITEM_DELIVERED_AT_LABEL: "Доставлен",
  ITEM_CONFIRMED_AT_LABEL: "Подтверждён",
  DETAILS_FOLD_SUMMARY: "Подробности заказа",
  SHIPMENT_HEADING: "Получение",
  SHIPMENT_PICKUP: "Самовывоз",
  SHIPMENT_DELIVERY: "Доставка",
  /** web `ORDER_CARD_UI.ACTION_CONFIRM` — в shipment-row. */
  ACTION_CONFIRM: "Подтвердить",
  ACTION_CANCEL: "Отменить",
  ACTION_CANCEL_ORDER: "Отменить заказ",
  ACTION_SHIPPED: "Отгрузить",
  ACTION_DELIVERED: "Доставлен",
  ACTION_HANDED_TO_BUYER: "Выдал покупателю",
  /** Возврат после отгрузки — паритет web `ORDER_CARD_UI`. */
  ACTION_RETURN: "Вернулся",
  ACTION_RETURN_CONFIRM:
    "Оформить возврат? Товар вернётся в остаток, покупатель получит уведомление.",
  ACTION_REFUSE: "Отказаться",
  ACTION_REFUSE_CONFIRM:
    "Отказаться от товара? Заказ закроется, продавец получит уведомление. Отменить это будет нельзя.",
  ITEM_RETURNED_AT_LABEL: "Возвращён",
  ITEM_RETURNED_BY_BUYER: "покупатель отказался",
  ITEM_RETURNED_BY_SELLER: "оформил продавец",
  AWAITING_ACCEPT: "Ждём подтверждения продавца",
  AWAITING_ACCEPT_BUYER_HINT:
    "Продавец проверяет, что товар есть. Оплата откроется после подтверждения.",
  AWAITING_ACCEPT_SELLER_HINT:
    "Подтвердите заказ, если товар есть — покупатель сможет оплатить. Если товара нет, отмените заказ: деньги ещё не списаны.",
  AWAITING_PREPAYMENT: "Ожидает оплаты",
  AWAITING_PREPAYMENT_BUYER_HINT:
    "Продавец подтвердил заказ. Оплатите — и он начнёт собирать.",
  AWAITING_PREPAYMENT_SELLER_HINT:
    "Заказ подтверждён, ждём оплату от покупателя. Собирать и отгружать его пока рано.",
  PREPAYMENT_DUE: (until: string) => `Оплатите до ${until} — иначе заказ отменится`,
  PAY_NOW: "Оплатить",
  PAY_NOW_AMOUNT: (formatted: string) => `Оплатить ${formatted} по СБП`,
  PAY_NOW_PENDING: "Открываем оплату…",
  SHIPMENT_FEE_LABEL: "Курьеру за доставку",
  SHIPMENT_FEE_RAISE: "+25 ₽",
  SHIPMENT_FEE_HINT:
    "Заказ долго никто не берёт? Поднимите сумму — снизить её потом нельзя.",
  SHIPMENT_COURIER: "Курьер",
  SHIPMENT_COURIER_CALL: "Позвонить курьеру",
  SHIPMENT_COURIER_CAR: (make: unknown, color: unknown, plate: unknown) =>
    [make, color, plate].filter(Boolean).join(", "),
  SHIPMENT_COURIER_RATING: (rating: number) => `★ ${rating}`,
  SHIPMENT_PAYMENT_CONFIRM: "Оплата получена",
  SHIPMENT_PAY_TO: (requisites: string) => `Перевести продавцу: ${requisites}`,
  SHIPMENT_PAY_TO_HINT: "Курьер отдаст заказ, когда продавец подтвердит перевод.",
  SHIPMENT_PAYMENT_RECEIVED_BY_SELLER: "Продавец подтвердил, что перевод дошёл",
  SHIPMENT_PAYMENT_RECEIVED_HINT: "Больше переводить ничего не нужно.",
  SHIPMENT_BUYER_CODE: (code: string) => `Код для курьера: ${code}`,
  SHIPMENT_BUYER_CODE_HINT:
    "Назовите его курьеру при получении — заказ закроется автоматически.",
  COURIER_CONFIRM_VIA_CODE_HINT:
    "Заказ закроет курьер, когда введёт ваш код. Кнопка «Подтвердить» здесь не нужна.",
  SHIPMENT_ISSUE_CODE: "Выдать код курьеру",
  SHIPMENT_REPLACE_COURIER: "Сменить курьера",
  SHIPMENT_REPLACE_CONFIRM:
    "Сменить курьера? Заказ вернётся в общий список, а этот курьер больше не сможет его взять.",
  SHIPMENT_CODE_SHOWN: (code: string) => `Назовите курьеру: ${code}`,
  AWAITING_COURIER: "Ищем курьера",
  AWAITING_COURIER_BUYER_HINT:
    "Ищем курьера. Можно поднять оплату за доставку — так заказ быстрее возьмут.",
  AWAITING_COURIER_SELLER_HINT: "Ждём, пока курьер примет заказ в «Свободные заказы».",
  ACTION_PENDING: "Сохраняем…",
  CANCEL_CONFIRM: "Отменить заказ покупателя?",
  BUYER_CANCEL_CONFIRM: "Отменить заказ?",
  SELLER_CANCEL_CONFIRM: "Отменить заказ покупателя?",
  // Кнопка у строки убирает одну позицию, кнопка отправления — весь заказ.
  // Один и тот же вопрос на обеих делал их неразличимыми.
  ITEM_CANCEL_CONFIRM: "Убрать эту позицию из заказа?",
  ITEM_CANCELLED_BADGE: "Отмена",
  DELETED_PRODUCT_NAME: "Товар удалён",
  LOYALTY_POINTS_LINE: (points: number) =>
    `+${points} баллов за шт. (подтверждённому покупателю)`,
  AFFILIATE_LINE_ARIA: "Партнёрская атрибуция",
} as const;

export const PRODUCT_REPORT_UI = {
  REPORT_BUTTON: "Пожаловаться",
  MODAL_TITLE: "Пожаловаться на товар",
  LABEL_TEXT: "Опишите причину",
  PLACEHOLDER: "Текст жалобы…",
  SUBMIT: "Отправить",
  SUBMIT_LOADING: "Отправка…",
  CANCEL: "Отмена",
  ALREADY_REPORTED: "Жалоба уже отправлена",
  SUCCESS: "Жалоба принята",
  LOGIN_REQUIRED: "Войдите, чтобы пожаловаться",
  CHARS_USED: (current: number, max: number) => `${current} / ${max} символов`,
} as const;

export { PRODUCT_REPORT_TEXT_MAX_CHARS } from "@molha/api-contract";

export const MY_ORDERS_PAGE_UI = {
  TITLE: "Мои покупки",
  COUNT: (count: number) => `${count} заказов`,
  COUNT_FILTERED: (shown: number, total: number) => `${shown} из ${total}`,
  COUNT_ITEMS: (count: number) => `${count} заказов`,
  STATUS_FILTER_LABEL: "Фильтр по статусу",
  STATUS_FILTER_ALL: "Все статусы",
  /** Группы фильтра — вместо 14 кнопок-статусов (паритет web). */
  STATUS_GROUP_ALL: "Все",
  STATUS_GROUP_ATTENTION: "Нужно действие",
  STATUS_GROUP_IN_PROGRESS: "В работе",
  STATUS_GROUP_DONE: "Завершённые",
  STATUS_GROUP_CLOSED: "Отменённые",
  STATUS_MORE: "Ещё статусы",
  STATUS_LESS: "Свернуть",
  OVERVIEW_IN_PROGRESS: "В работе",
  OVERVIEW_ATTENTION: "Нужно действие",
  OVERVIEW_TOTAL: "Сумма покупок",
  REFRESH: "Обновить",
  ATTENTION_FILTER_HINT: "Показаны заказы, где нужно ваше действие",
  COLLAPSED_CONFIRM: "Подтвердите получение",
  COLLAPSED_PENDING: "Ожидает отправки",
  COLLAPSED_SHIPPED: "Заказ в пути",
  EXPAND_TOGGLE: (expanded: boolean) => (expanded ? "Свернуть" : "Развернуть"),
  LOADING: "Загрузка покупок…",
  PRODUCT_DETAILS_LOADING: "Открываем карточку товара…",
  EMPTY: "У вас пока нет покупок.",
  EMPTY_BY_FILTER: "По выбранному статусу покупок нет.",
  EMPTY_GO_CATALOG: "Перейти в каталог",
  AUTH_REQUIRED: "Войдите, чтобы видеть покупки",
  LOYALTY_POINTS_EARNED: (points: number) => `+${points} баллов лояльности`,
  DETAIL_TITLE: "Заказ",
  DETAIL_LOADING: "Загрузка заказа…",
  DETAIL_NOT_FOUND: "Заказ не найден или недоступен",
  DETAIL_BACK_TO_LIST: "К покупкам",
  OPEN_ORDER_DETAIL_ARIA: "Открыть заказ",
} as const;

export const EMAIL_VERIFICATION_UI = {
  /** Баннер только в «Уведомлениях», пока email не подтверждён. */
  BANNER: "Подтвердите email, чтобы оформлять заказы",
  OPEN_BUTTON: "Подтвердить email",
  MODAL_TITLE: "Подтверждение email",
  MODAL_TEXT: (email: string) => `Введите 6-значный код, отправленный на ${email}`,
  LABEL_CODE: "Код из письма",
  CODE_PLACEHOLDER: "000000",
  CODE_REQUIRED: "Введите 6-значный код",
  CONFIRM_BUTTON: "Подтвердить",
  CONFIRM_LOADING: "Проверка…",
  CONFIRM_ERROR: "Не удалось подтвердить email",
  RESEND_BUTTON: "Отправить код повторно",
  RESEND_LOADING: "Отправка…",
  RESENT: "Письмо отправлено",
  RESEND_ERROR: "Не удалось отправить письмо",
  VERIFIED_SUCCESS: "Email подтверждён",
  CLOSE: "Закрыть",
} as const;

export const FAQ_UI = {
  TITLE: "Частые вопросы",
  UPDATED_PREFIX: "Обновлено:",
  CONTACT_PREFIX: "Не нашли ответ? Напишите:",
  QUESTION_ARIA: (question: string) => `Вопрос: ${question}`,
  LINK_OPEN: "Видеоинструкция",
  LINK_ARIA: (href: string) => `Видеоинструкция: ${href}`,
  ADMIN_LINK_LABEL: "Ссылка для этого вопроса",
  ADMIN_LINK_HINT: "Только администратор. Покупатели увидят кнопку под ответом.",
  ADMIN_LINK_PLACEHOLDER: "https://… или /legal/terms",
  ADMIN_LINK_SAVE: "Сохранить ссылку",
  ADMIN_LINK_CLEAR: "Убрать",
  ADMIN_LINK_SAVING: "Сохраняем…",
  ADMIN_LINK_SAVED: "Ссылка сохранена",
  ADMIN_LINK_CLEARED: "Ссылка удалена",
  LINKS_LOAD_ERROR: "Не удалось загрузить ссылки к вопросам",
} as const;

export const LEGAL_UI = {
  PRIVACY_TITLE: "Политика конфиденциальности",
  PRIVACY_LINK: "Политика конфиденциальности",
  PRIVACY_TAB: "Конфиденциальность",
  TERMS_TITLE: "Пользовательское соглашение",
  TERMS_LINK: "Пользовательское соглашение",
  TERMS_TAB: "Соглашение",
  LISTING_TITLE: "Правила размещения товаров",
  LISTING_TAB: "Размещение",
  OFFER_TITLE: "Публичная оферта",
  OFFER_TAB: "Оферта",
  RANKING_TITLE: "Как формируется выдача",
  RANKING_TAB: "Выдача",
  UPDATED_PREFIX: "Обновлено:",
  CONTACT_PREFIX: "Контакты:",
  OPEN_WEB: "Открыть на сайте",
} as const;

export const AUTH_UI = {
  LOGIN_TITLE: "Вход",
  LOGIN_SUBTITLE: "Войдите, чтобы продолжить покупки",
  EMAIL_AUTH_DISABLED_NOTICE: "Почта временно недоступна — используйте телефон.",
  REGISTER_TITLE: "Регистрация",
  REGISTER_SUBTITLE: "Создайте аккаунт за пару минут",
  CHANNEL_EMAIL: "Email",
  CHANNEL_PHONE: "Телефон",
  CHANNEL_TOGGLE_ARIA: "Способ входа",
  FORGOT_CHANNEL_ARIA: "Способ восстановления",
  REGISTER_CHANNEL_ARIA: "Способ регистрации",
  PHONE_METHOD_TOGGLE_ARIA: "Способ по телефону",
  PHONE_METHOD_PASSWORD: "Пароль",
  PHONE_METHOD_SMS: "Код из SMS",
  EMAIL_LABEL: "Email",
  EMAIL_PLACEHOLDER: "you@example.com",
  PHONE_LABEL: "Телефон",
  PHONE_PLACEHOLDER: "8 (912) 345-67-89",
  PASSWORD_LABEL: "Пароль",
  PASSWORD_PLACEHOLDER: "••••••••",
  PASSWORD_CONFIRM_LABEL: "Повторите пароль",
  PASSWORD_CONFIRM_PLACEHOLDER: "••••••••",
  SHOW_PASSWORD_ARIA: "Показать пароль",
  HIDE_PASSWORD_ARIA: "Скрыть пароль",
  USER_NAME_LABEL: "Имя пользователя",
  USER_NAME_PLACEHOLDER: "user.name",
  LOGIN_BUTTON: "Войти",
  LOGIN_SUBMIT_LOADING: "Входим…",
  LOGIN_SEND_CODE: "Получить код",
  LOGIN_SEND_CODE_LOADING: "Отправка…",
  LOGIN_CODE_SENT: "Код отправлен по SMS",
  LOGIN_CODE_LABEL: "Код из SMS",
  LOGIN_CODE_PLACEHOLDER: "000000",
  LOGIN_CODE_LENGTH: 6,
  LOGIN_ERROR_PHONE_REQUIRED: "Укажите номер телефона",
  LOGIN_ERROR_CODE_REQUIRED: "Введите 6-значный код из SMS",
  REGISTER_BUTTON: "Зарегистрироваться",
  LOGOUT_BUTTON: "Выйти",
  GO_TO_REGISTER: "Создать аккаунт",
  GO_TO_LOGIN: "Уже есть аккаунт? Войти",
  BACK_BUTTON: "Назад",
  GUEST_STATUS: "Вы не вошли в аккаунт",
  REGISTER_TERMS_CONSENT_PREFIX: "Я принимаю ",
  REGISTER_TERMS_LINK: "Пользовательское соглашение",
  REGISTER_TERMS_CONSENT_AND: " и ",
  REGISTER_LISTING_LINK: "Правила размещения товаров",
  REGISTER_PRIVACY_CONSENT_PREFIX: "Я даю ",
  REGISTER_PRIVACY_CONSENT_LINK: "согласие на обработку персональных данных",
  REGISTER_PRIVACY_CONSENT_SUFFIX: " в соответствии с ",
  REGISTER_PRIVACY_LINK: "Политикой конфиденциальности",
  REGISTER_CONSENT_REQUIRED: "Подтвердите согласие с документами для регистрации",
  REGISTER_CODE_TITLE: "Подтвердите почту",
  REGISTER_CODE_TITLE_PHONE: "Подтвердите телефон",
  REGISTER_CODE_SUBTITLE: (email: string) =>
    `Мы отправили 6-значный код на ${email}. Аккаунт будет создан только после подтверждения почты.`,
  REGISTER_CODE_SUBTITLE_PHONE: (phone: string) =>
    `Мы отправили 6-значный код на ${phone}. Аккаунт будет создан только после подтверждения SMS.`,
  REGISTER_CODE_LABEL: "Код из письма",
  REGISTER_CODE_LABEL_SMS: "Код из SMS",
  REGISTER_CODE_PLACEHOLDER: "000000",
  REGISTER_CODE_REQUIRED: "Введите 6-значный код из письма",
  REGISTER_CODE_REQUIRED_SMS: "Введите 6-значный код из SMS",
  REGISTER_CODE_CONFIRM_BUTTON: "Подтвердить почту",
  REGISTER_CODE_CONFIRM_BUTTON_SMS: "Подтвердить телефон",
  REGISTER_CODE_RESEND_BUTTON: "Отправить код повторно",
  REGISTER_CODE_RESENT_SMS: "Код отправлен по SMS.",
  REGISTER_CODE_BACK_BUTTON: "Изменить данные регистрации",
  GUEST_PROFILE_ACTION_BUTTON: "Перейти",
  PROFILE_TITLE: "Профиль",
  SESSION_CHECK: "Проверка сессии…",
  SESSION_ERROR: "Ошибка сессии",
  FORGOT_PASSWORD_LINK: "Забыли пароль?",
  FORGOT_TITLE: "Восстановление пароля",
  FORGOT_SUBTITLE: "Укажите подтверждённый email или телефон — пришлём код",
  FORGOT_SUBTITLE_PHONE: "Укажите подтверждённый телефон — пришлём код",
  FORGOT_CONFIRM_SUBTITLE: "Введите код и новый пароль",
  FORGOT_DONE_SUBTITLE: "Можно войти с новым паролем",
  FORGOT_DONE_MESSAGE: "Пароль изменён. Войдите с новым паролем.",
  FORGOT_SEND_BUTTON: "Получить код",
  FORGOT_SEND_LOADING: "Отправка…",
  FORGOT_SEND_ERROR: "Не удалось отправить код",
  FORGOT_CODE_SENT: "Если аккаунт с этим контактом существует, код отправлен",
  FORGOT_CODE_LABEL_EMAIL: "Код из письма",
  FORGOT_CODE_LABEL_SMS: "Код из SMS",
  FORGOT_CODE_PLACEHOLDER: "000000",
  FORGOT_CODE_LENGTH: 6,
  FORGOT_NEW_PASSWORD_LABEL: "Новый пароль",
  FORGOT_NEW_PASSWORD_CONFIRM_LABEL: "Повторите новый пароль",
  FORGOT_CONFIRM_BUTTON: "Сменить пароль",
  FORGOT_CONFIRM_LOADING: "Сохранение…",
  FORGOT_CONFIRM_ERROR: "Не удалось сбросить пароль",
  FORGOT_RESEND_BUTTON: "Отправить код повторно",
  FORGOT_RESEND_LOADING: "Отправка…",
  FORGOT_ERROR_EMAIL_REQUIRED: "Укажите email",
  FORGOT_ERROR_CODE_REQUIRED: "Введите 6-значный код",
  FORGOT_ERROR_PASSWORD_TOO_SHORT: "Пароль должен быть не менее 6 символов",
  FORGOT_ERROR_PASSWORD_MISMATCH: "Пароли не совпадают",
} as const;

export const MY_PROFILE_PAGE_UI = {
  TAB_TITLE: "Мой профиль",
  TAB_OVERVIEW: "Обзор",
  NAV_SECTION_TRADE: "Торговля",
  NAV_SECTION_ACCOUNT: "Аккаунт",
  NAV_SECTION_SERVICES: "Сервисы",
  NAV_SECTION_STAFF: "Модерация",
  NAV_SECTION_MANAGEMENT: "Управление",
  TAB_CREATE_RAFFLE: "Создать розыгрыш",
  TAB_MY_PRODUCTS: "Мои товары",
  TAB_MY_SALES: "Мои продажи",
  TAB_MY_ORDERS: "Мои покупки",
  TAB_DEAL_REQUESTS: "Заявки",
  TAB_SAFE_DEAL: "Безопасная сделка",
  TAB_DELIVERY_PAYMENT: "Доставка и оплата",
  TAB_ONEC_INTEGRATION: "1С Интеграция",
  TAB_COURIER: "Стать курьером",
  TAB_COURIER_OVERVIEW: "Свободные заказы",
  TAB_AUCTION: "Аукцион",
  TAB_ADMIN_ORDERS: "Все заказы",
  TAB_SEARCH_SYNONYMS_ADMIN: "Синонимы поиска",
  TAB_POPULAR_PRODUCTS_ADMIN: "Популярные товары",
  TAB_CATEGORY_TREE_ADMIN: "Категории",
  TAB_APP_INTRO_ADMIN: "Intro-ролик",
  TAB_SITE_HEADER_BANNER_ADMIN: "Картинки",
  TAB_PRODUCT_MANAGE_TOGGLE_DISPLAY_ADMIN: "Кнопки управления",
  TAB_PRODUCT_MODERATION: "На модерации",
  TAB_INTRO_AD_MODERATION: "Intro-реклама",
  TAB_SELLER_PERSONAL_CATEGORY_MODERATION: "Личные категории",
  TAB_PRODUCT_REPORTS: "Жалобы",
  TAB_PRODUCT_PROMOTIONS: "Продвижение",
  TAB_RAFFLES: "Розыгрыши",
  TAB_DATA_CONFIRMATION: "Подтверждение",
  TAB_INSTALLMENT: "Рассрочка",
  TAB_INSTALLMENT_PAYMENTS: "Покупки - Рассрочка",
  TAB_INSTALLMENT_SALES: "Продажи - Рассрочка",
  TAB_INSTALLMENT_DISPUTES: "Споры",
  TAB_SUBSCRIPTIONS: "Подписки",
  TAB_WISHLIST: "Мои желания",
  TAB_BLOCKED_USERS: "Заблокированные",
  TAB_PREMIUM: "Премиум",
  TAB_LOYALTY_POINTS: "Баллы",
  TAB_PARTNER_PROGRAM: "Партнёрская программа",
  TAB_AFFILIATE_LISTINGS: "Заработок с объявлений",
  TAB_ADVERTISING: "Реклама",
  EDIT_PROFILE: "Изменить профиль",
  MY_STOREFRONT: "Моя витрина",
  LOGOUT: "Выйти",
  LOGOUT_CONFIRM: "Вы точно хотите выйти?",
  LOGOUT_YES: "Да, выйти",
  LOGOUT_CANCEL: "Отменить",
  MOBILE_NAV_TOGGLE_ARIA: "Открыть меню разделов профиля",
  MOBILE_NAV_CLOSE_ARIA: "Закрыть меню разделов",
  MOBILE_NAV_CURRENT_SECTION: "Раздел",
  NAV_ARIA: "Разделы профиля",
  TAB_BADGE: (count: number) => (count > 99 ? "99+" : String(count)),
} as const;

export const USER_PROFILE_COPY = {
  YES: "Да",
  NO: "Нет",
  RATING_NONE: "—",
  RATING_VOTES_PREFIX: "голосов",
  SHOW_PHONE_NUMBER: "Показать номер",
  SHOW_PHONE_NUMBER_PENDING: "Загрузка…",
  SHOW_PHONE_NUMBER_ERROR: "Не удалось показать номер",
  SHOW_EMAIL: "Показать почту",
  SHOW_EMAIL_ERROR: "Не удалось показать почту",
  LABELS: {
    userName: "Никнейм",
    userFullName: "Имя и фамилия",
    email: "Email",
    userBirthDate: "Дата рождения",
    userGender: "Пол",
    userAddress: "Адрес",
    userPhoneNumber: "Телефон",
    isUserDataConfirmed: "Пользователь подтверждён",
    userRole: "Роль",
    notificationsEnabled: "Уведомления",
    isPremiumUser: "Премиум",
    notesAboutUser: "О себе",
    socialTelegramUrl: "Telegram",
    socialInstagramUrl: "Instagram",
    socialVkUrl: "VK",
    socialYoutubeUrl: "YouTube",
    socialWhatsappUrl: "WhatsApp",
    socialWebsiteUrl: "Сайт",
    userLoyaltyPoints: "Баллы лояльности",
    userRatingByVotes: "Рейтинг по голосам",
    followersCount: "Подписчики",
    followingCount: "Подписки",
    totalSalesCount: "Продаж",
    totalSalesAmount: "Продаж на сумму",
    totalPurchasesAmount: "Покупок на сумму",
    wishlistCount: "Желания",
    userBusinessHours: "Часы работы",
    userVehicleMake: "Марка и модель",
    userVehicleColor: "Цвет авто",
    userVehiclePlate: "Госномер",
    createdAt: "Создан",
  },
} as const;

export const USER_SEARCH_UI = {
  API_PAGE_LIMIT: 100,
} as const;

/** Sheet «Кто оценил» на своём профиле — паритет web `USER_RATING_VOTES_SHEET_UI`. */
export const USER_RATING_VOTES_SHEET_UI = {
  TITLE: "Кто оценил",
  CLOSE: "Закрыть",
  SUMMARY: (average: number, votes: number) =>
    `Средняя оценка ${average.toFixed(1)} · голосов ${votes}`,
  LOADING: "Загружаем голоса",
  EMPTY: "Пока нет голосов.",
  RETRY: "Повторить",
  LOAD_MORE: "Ещё",
  DELETED_USER: "Удалённый пользователь",
  OPEN_PROFILE_ARIA: (userName: string) => `Открыть профиль: ${userName}`,
  SCORE_ARIA: (score: number) => `Оценка ${score} из 10`,
} as const;

export const USER_SEARCH_INPUT_UI = {
  PLACEHOLDER: "Поиск по нику, телефону или email…",
  ARIA_LABEL: "Поиск пользователей",
  CLEAR_ARIA: "Очистить поле поиска",
  PENDING_ARIA: "Идёт поиск",
} as const;

export const USERS_PAGE_UI = {
  TITLE: "Пользователи",
  OPEN_BUTTON: "Пользователи",
  LOADING: "Загрузка пользователей…",
  EMPTY: "Пользователей пока нет.",
  EMPTY_BY_QUERY: "Никого не нашли по этому запросу.",
  SEARCH_TOO_SHORT: "Введите не менее 3 символов для поиска.",
  FETCH_FALLBACK: "Не удалось загрузить пользователей",
  LOGIN_HINT: "Войдите, чтобы смотреть пользователей.",
  LOGIN_BUTTON: "Войти",
} as const;

export const USERS_PODIUM_UI = {
  TITLE: "Лидеры",
  PLACE_1: "1 место",
  PLACE_2: "2 место",
  PLACE_3: "3 место",
} as const;

export const USERS_MONTHLY_LOYALTY_LOADBAR_UI = {
  TITLE: "Баллы необходимые достигнуть",
  PROGRESS_ARIA: (pointsLabel: string, goalLabel: string) =>
    `Начислено покупателям ${pointsLabel} из ${goalLabel} баллов за месяц`,
  COUNTER: (pointsLabel: string, goalLabel: string) => `${pointsLabel} / ${goalLabel}`,
} as const;

export const USERS_LOYALTY_RAFFLE_ADMIN_UI = {
  TAB_MODERATION: "Модерация",
  TAB_USERS_RAFFLE: "Среди пользователей",
  TITLE: "Розыгрыш среди пользователей",
  DESCRIPTION_LABEL: "Описание",
  DESCRIPTION_PLACEHOLDER: "Текст под прогресс-баром на странице пользователей",
  GOAL_LABEL: "Цель баллов",
  SAVE: "Сохранить",
  SAVING: "Сохраняем…",
  SAVED: "Сохранено",
  LOADING: "Загрузка…",
} as const;

export const USER_LIST_ROW_UI = {
  BADGE_BLOCKED: "Блок",
  MISSING_NAME: "—",
  RATING_LABEL: "Рейтинг",
  RATING_TITLE: "Средняя оценка · число голосов",
  RATING_SCORE_LABEL: "Оценка",
  USER_DATA_CONFIRMED_LABEL: "Пользователь подтверждён",
  TOTAL_SALES_COUNT_LABEL: "Продаж",
  FOLLOWERS_LABEL: "Подписчики",
  LOYALTY_POINTS_LABEL: "Баллы",
  DONATIONS_LABEL: "Донаты",
} as const;

export const USER_DETAILS_PAGE_UI = {
  TITLE: "Профиль",
  LOADING: "Загрузка профиля…",
  FETCH_FALLBACK: "Не удалось загрузить профиль",
  SELF_REDIRECT_HINT: "Это ваш профиль",
  OPEN_OVERVIEW: "Мой обзор",
  BACK_ARIA: "Назад",
  SELLER_STOREFRONT: "Витрина продавца",
} as const;

export const USER_PROFILE_PRODUCTS_UI = {
  HEADING: "Список товаров",
  VIEW_ALL: "Все товары",
  GO: "Перейти",
  LOADING: "Загрузка товаров…",
  EMPTY: "Товаров нет",
  SHOW_MORE: "Показать ещё",
  SHOW_LESS: "Показать меньше",
  LOADING_MORE: "Загрузка…",
  UNAVAILABLE: "Товар недоступен или удален",
} as const;

export const USER_PROFILE_PURCHASES_UI = {
  HEADING: "Список покупок",
  LOADING: "Загрузка покупок…",
  EMPTY: "Покупок нет",
  UNAVAILABLE: "Товар недоступен или удален",
} as const;

export const SELLER_PRODUCTS_PAGE_UI = {
  TITLE: "Товары продавца",
  BACK_ARIA: "Назад",
  LOADING: "Загрузка…",
  FETCH_PROFILE_FALLBACK: "Не удалось загрузить профиль продавца",
  EMPTY: "У продавца пока нет товаров в каталоге.",
  SHARE_LINK_ARIA: "Ссылка",
  SHARE_LINK_COPIED_ARIA: "Ссылка скопирована",
  SHELF_FILTER_ARIA: "Полки продавца",
  SHELF_FILTER_ALL: "Все",
  STATS_ARIA: "Статистика продавца",
  STATS_VOTE_RATING: "Оценка",
  /** @param userName seller display name */
  TITLE_FOR: (userName: string) => `Товары ${userName}`,
} as const;

export const SELLER_SHELF_UI = {
  TITLE: "Полки",
  HINT: "Группируйте товары для фильтров на витрине. До 20 полок. Товары — через «⋯» на карточке.",
  CREATE_PLACEHOLDER: "Название полки",
  CREATE: "Создать",
  CREATE_PENDING: "Создаём…",
  RENAME: "Переименовать",
  RENAME_LABEL: "Название полки",
  RENAME_NAME_ARIA: "Изменить название полки",
  RENAME_TAP_HINT: "Изменить",
  RENAME_PENDING: "Сохраняем…",
  SAVE_NAME: "Сохранить",
  CANCEL_RENAME: "Отмена",
  NAME_TOO_LONG: (max: number) => `Максимум ${max} символов`,
  ASSIGN: "Товары",
  ASSIGN_MODAL_TITLE: "Полка",
  ASSIGN_TITLE: (name: string) => `Полка «${name}»`,
  ASSIGN_SAVE: "Сохранить",
  ASSIGN_CANCEL: "Отменить",
  ASSIGN_PENDING: "Сохраняем…",
  ASSIGN_EMPTY: "Нет товаров для назначения.",
  ASSIGN_PRODUCT_MENU: "В полку…",
  ASSIGN_PRODUCT_MENU_ARIA: "Добавить товар в полку",
  ASSIGN_PRODUCT_MODAL_TITLE: "Выберите полку",
  ASSIGN_PRODUCT_CURRENT: "Текущая",
  ASSIGN_PRODUCT_PENDING: "Сохраняем…",
  ASSIGN_PRODUCT_ERROR: "Не удалось добавить товар на полку",
  ASSIGN_PRODUCT_SUCCESS: (name: string) =>
    name ? `Товар добавлен в полку «${name}»` : "Товар добавлен в полку",
  DELETE: "Удалить",
  DELETE_PENDING: "Удаляем…",
  DELETE_CONFIRM: "Удалить полку? Товары останутся без полки.",
  MOVE_LEFT_ARIA: "Левее",
  MOVE_RIGHT_ARIA: "Правее",
  LOADING: "Загрузка полок…",
  LOAD_ERROR: "Не удалось загрузить полки",
  PRODUCT_COUNT: (count: number) => `${count}`,
  EMPTY: "Полок пока нет — создайте первую.",
  LIMIT_REACHED: "Достигнут лимит 20 полок",
  EXPAND_TOGGLE: (expanded: boolean) => (expanded ? "Свернуть" : "Развернуть"),
  SHELF_UNIT_FORMS: ["полка", "полки", "полок"] as const,
  COLLAPSED_COUNT: (count: number) =>
    `${count} ${pluralizeRu(count, SELLER_SHELF_UI.SHELF_UNIT_FORMS)}`,
} as const;

export const USER_VOTE_RATING_UI = {
  COLLAPSE_SUMMARY: "Оценить пользователя",
  TITLE: "Оценка",
  OUT_OF_MAX: "из 10",
  VOTES_FORMS: ["оценка", "оценки", "оценок"] as const,
  RANGE_LABEL: "Ваш голос",
  SCALE_LOW: "Плохо",
  SCALE_HIGH: "Отлично",
  SUBMIT: "Отправить оценку",
  SUBMIT_LOADING: "Отправка…",
  ALREADY_RATED_TITLE: "Спасибо за оценку",
  YOUR_SCORE: (score: number) => `Ваша оценка: ${score}`,
  LOGIN_HINT: "Войдите, чтобы поставить оценку.",
  LOGIN_BUTTON: "Войти",
  SELF_HINT: "Нельзя оценить свой профиль.",
  ME_LOADING: "Загрузка…",
  MY_VOTE_RESOLVING: "Проверяем вашу оценку…",
  SUCCESS: "Оценка сохранена",
  SUCCESS_CHECKMARK: "✓",
  SUCCESS_FLASH_MS: 2800,
} as const;

export const RAFFLE_SELLER_PANEL_UI = {
  TITLE: "Ваш розыгрыш",
  EMPTY: "Активного розыгрыша нет.",
  STATUS_PENDING: "На модерации",
  STATUS_ACTIVE: "На главной",
  STATUS_PAUSED: "Снят с витрины",
  STATUS_COMPLETED: "Завершён",
  STATUS_REJECTED: "Отклонён",
  EDIT: "Изменить",
  DELETE: "Удалить",
  PAUSE: "Снять с витрины",
  DELETE_CONFIRM: "Удалить розыгрыш? Участие товаров будет снято, восстановить нельзя.",
  ARCHIVE_TITLE: "Архив",
  REJECTION_PREFIX: "Причина:",
} as const;

export const HUB_SECTION_UI = {
  SCREEN_TITLE: "Раздел",
  PLACEHOLDER_TITLE: "Раздел в разработке",
  PLACEHOLDER_HINT: "Экран будет добавлен в следующей фазе Mobile Parity.",
  FORBIDDEN_TITLE: "Нет доступа",
  FORBIDDEN_HINT: "У вашего аккаунта нет прав на этот раздел.",
  BACK_TO_PROFILE: "К профилю",
  REQUIRES_AUTH: "Войдите в аккаунт, чтобы открыть раздел.",
  OPENING_WEB: "Открываем веб-версию…",
} as const;

export const APP_INTRO_UI = {
  SKIP: "Пропустить",
  ENABLE_SOUND: "Включить звук",
  DISABLE_SOUND: "Выключить звук",
  FALLBACK_TITLE: "Gitorg",
  FALLBACK_HINT: "Добро пожаловать",
  REPLAY_LINK: "Посмотреть intro",
  VIDEO_ARIA: "Intro-ролик",
  AD_BADGE: "Реклама",
} as const;

export const NOTIFICATIONS_PAGE_UI = {
  TITLE: "Уведомления",
  COUNT: (count: number) => `${count} уведомлений`,
  LOADING: "Загрузка уведомлений…",
  EMPTY: "Нет новых уведомлений.",
  AUTH_REQUIRED: "Войдите, чтобы видеть уведомления",
  CLEAR: "Очистить",
  CLEAR_PENDING: "Очищаем…",
  CLEAR_ARIA: "Отметить все уведомления прочитанными",
  OPEN_BUTTON: "Уведомления",
} as const;

export const WISHLIST_PAGE_UI = {
  LOADING: "Загрузка списка…",
  EMPTY: "Список пуст. Добавляйте товары из каталога.",
  FETCH_FALLBACK: "Не удалось загрузить список желаний",
  LOGIN_HINT: "Войдите, чтобы видеть «Мои желания».",
  LOGIN_BUTTON: "Войти",
  REMOVE_ARIA: (title: string) => `Убрать «${title}» из желаний`,
  HERO_CAPTION: "Мои желания",
  HERO_UNIT_FORMS: ["товар", "товара", "товаров"],
  HERO_INFO: "Сохранённые товары из каталога — возвращайтесь к ним в любой момент.",
} as const;

export const WISHLIST_TOGGLE_UI = {
  ADD_ARIA: "Добавить в желания",
  REMOVE_ARIA: "Убрать из желаний",
} as const;

export const SUBSCRIPTIONS_PAGE_UI = {
  LOADING: "Загрузка…",
  EMPTY: "Вы ни на кого не подписаны. Найдите продавцов в разделе «Пользователи».",
  EMPTY_FOLLOWERS: "Пока никто на вас не подписан.",
  FETCH_FALLBACK: "Не удалось загрузить подписки",
  FETCH_FOLLOWERS_FALLBACK: "Не удалось загрузить подписчиков",
  RETRY: "Повторить",
  LOGIN_HINT: "Войдите, чтобы видеть список подписок.",
  LOGIN_BUTTON: "Войти",
  TAB_FOLLOWING: "Подписки",
  TAB_FOLLOWERS: "Подписчики",
  TABS_ARIA: "Подписки и подписчики",
  HERO_CAPTION: "Подписки",
  HERO_CAPTION_FOLLOWERS: "Подписчики",
  HERO_UNIT_FORMS: ["продавец", "продавца", "продавцов"],
  HERO_UNIT_FORMS_FOLLOWERS: ["подписчик", "подписчика", "подписчиков"],
  HERO_INFO:
    "Продавцы, за которыми вы следите. Их товары — в фильтре «Подписки» на главной.",
  HERO_INFO_FOLLOWERS: "Пользователи, которые подписались на вас.",
} as const;

export const USER_FOLLOW_BUTTON_UI = {
  FOLLOW: "Подписаться",
  UNFOLLOW: "Отписаться",
  LOADING: "…",
  ERROR: "Не удалось изменить подписку",
} as const;

export const USER_BLOCK_BUTTON_UI = {
  LABEL: "Заблокировать",
  BLOCK: "Заблокировать",
  UNBLOCK: "Разблокировать",
  LOADING: "…",
  ERROR: "Не удалось изменить блокировку",
} as const;

export const CATALOG_BROWSER_UI = {
  TITLE: "Обзор каталога",
  OPEN_BUTTON: "Обзор каталога",
  FEED_TILES_SECTION: "Подборки",
  CATEGORIES_SECTION: "Категории",
  LOADING: "Загрузка…",
  ERROR: "Не удалось загрузить каталог",
  EMPTY: "Подборки и категории пока недоступны.",
  EMPTY_GO_HOME: "К ленте товаров",
  LOGIN_FOR_FOLLOWING: "Войдите, чтобы смотреть товары продавцов из подписок",
  LOGIN_FOR_NEAR: "Войдите, чтобы смотреть товары рядом",
  NEAR_ADDRESS_REQUIRED: "Укажите адрес в профиле, чтобы смотреть товары рядом",
  NEAR_ADDRESS_OPEN_PROFILE: "Указать адрес",
  NEAR_REGION_SECTION: "В вашем регионе",
} as const;

export const PRODUCT_CATEGORY_DISPLAY_UI = {
  GRID_ARIA: "Категории товаров",
  FEED_GRID_ARIA: "Разделы каталога",
  FEED_SECTION_TITLE: "Подборки",
  CATEGORIES_SECTION_TITLE: "Категории",
  LOADING: "Загрузка категорий…",
  EDIT_TITLE: (label: string) => `Категория: ${label}`,
  EDIT_ARIA: (label: string) => `Редактировать категорию «${label}»`,
  CLOSE_ARIA: "Закрыть",
  LABEL_FIELD: "Название",
  LABEL_PLACEHOLDER: (defaultLabel: string) => defaultLabel,
  LABEL_HINT: "Пустое поле — стандартное название из списка.",
  IMAGE_FIELD: "Картинка",
  IMAGE_HINT: "JPEG, PNG или WebP. Пустое поле — стандартная иконка.",
  SAVE_BUTTON: "Сохранить",
  SAVING: "Сохранение…",
  SAVE_FALLBACK: "Не удалось сохранить категорию",
  RESET_BUTTON: "Сбросить к дефолту",
  FEED_EDIT_TITLE: (label: string) => `Подборка: ${label}`,
  FEED_EDIT_ARIA: (label: string) => `Редактировать подборку «${label}»`,
  FEED_LABEL_HINT: "Пустое поле — стандартное название из списка.",
  FEED_SAVE_FALLBACK: "Не удалось сохранить подборку",
  SUBCATEGORY_VIEW_ALL: "Посмотреть всё",
  SUBCATEGORY_PICKER_ARIA: "Подкатегории",
  SUBCATEGORY_BACK: "Назад",
  SUBCATEGORY_BACK_ARIA: "Назад к предыдущему уровню категорий",
  SUBCATEGORY_NODE_EDIT_ARIA: (label: string) =>
    `Редактировать подкатегорию «${label}»`,
} as const;

export const MY_PRODUCTS_PAGE_UI = {
  LOADING: "Загрузка товаров…",
  EMPTY: "У вас пока нет товаров в каталоге.",
  EMPTY_BY_FILTER: "По выбранному фильтру товаров нет.",
  EMPTY_BY_QUERY: "По вашему запросу ничего не найдено.",
  FETCH_FALLBACK: "Не удалось загрузить ваши товары",
  LOGIN_HINT: "Войдите, чтобы видеть свои товары.",
  LOGIN_BUTTON: "Войти",
  CREATE_BUTTON: "Разместить товар",
  SORT_LABEL: "Сортировка",
  /** Паритет web HOME_PAGE_UI — aria группы чипов. */
  MODERATION_STATUS_FILTER_LABEL: "Фильтр",
  MORE_MENU_ARIA: "Ещё: счётчик товаров и скрытие",
  QUOTA_LABEL: "Товаров",
  TRUSTED_NOTICE: "Ваши товары публикуются без проверки",
  /** @param {number} count */
  COUNT: (count: number) => `${count} товаров`,
} as const;

/** Паритет web `SELLER_STORE_PAUSE_UI`. */
export const SELLER_STORE_PAUSE_UI = {
  PAUSE_BUTTON: "Скрыть все товары",
  RESUME_BUTTON: "Показать товары",
  PAUSE_PENDING: "Скрываем…",
  RESUME_PENDING: "Возвращаем…",
  PAUSE_CONFIRM: (count: number) =>
    `Скрыть все товары от покупателей (сейчас видно: ${count})? Они пропадут из ленты и поиска, новые заказы приходить не будут. Уже оформленные заказы останутся в работе. Вернуть товары можно в любой момент.`,
  RESUME_CONFIRM: (count: number) =>
    `Вернуть товары на витрину (${count})? Покупатели снова смогут их заказывать.`,
  PAUSED_TITLE: "Магазин на паузе",
  PAUSED_TEXT: (count: number) =>
    `Покупатели не видят ваши товары и не могут их заказать. Скрыто паузой: ${count}.`,
  ERROR_FALLBACK: "Не удалось изменить видимость товаров. Попробуйте ещё раз.",
  SELLER_PAGE_NOTICE: "Продавец временно не принимает заказы",
} as const;

/** Паритет web `MY_PRODUCTS_SEARCH_UI`. */
export const MY_PRODUCTS_SEARCH_UI = {
  PLACEHOLDER: "Поиск по названию…",
  ARIA_LABEL: "Поиск моих товаров по названию",
  CLEAR_ARIA: "Очистить поле поиска",
  PENDING_ARIA: "Идёт поиск",
  SUBMIT: "Найти",
} as const;

/** Тумблер админа: публикация товаров продавца без модерации. */
export const ADMIN_PRODUCT_MODERATION_TRUST_UI = {
  TITLE: "Публикация без проверки",
  STATUS_ON: "Включена: товары попадают в каталог сразу",
  STATUS_OFF: "Выключена: товары проходят модерацию",
  HINT: "Для проверенных продавцов с большим каталогом. Уже опубликованные товары при отключении остаются в каталоге.",
  TOGGLE_LABEL: "Публиковать без проверки",
  CONFIRM_GRANT: "Публиковать товары этого продавца без проверки?",
  CONFIRM_REVOKE: "Вернуть товары этого продавца на проверку?",
  CONFIRM_ACTION: "Подтвердить",
  CANCEL: "Отмена",
} as const;

export const SELLER_PRODUCTS_LIMIT_MODAL_UI = {
  TITLE: "Лимит товаров",
  BODY_REGULAR: (limit: number, premiumLimit: number) =>
    `Достигнут лимит размещения товаров (${limit}). Увеличить лимит до ${premiumLimit} можно, оформив премиум.`,
  BODY_REGULAR_IOS: (limit: number) =>
    `Достигнут лимит размещения товаров (${limit}). Текущий лимит аккаунта: ${limit}.`,
  BODY_PREMIUM: (limit: number) =>
    `Достигнут максимальный лимит премиум (${limit} товаров). Чтобы разместить новый товар, удалите один из существующих.`,
  BODY_PERSONAL: (limit: number) =>
    `Достигнут лимит товаров: ${limit}. Чтобы разместить новый, удалите один из существующих или напишите в поддержку.`,
  CLOSE: "Понятно",
} as const;

/** Подсказка при попытке действия, требующего премиум или подтверждённый аккаунт. */
export const ACCOUNT_REQUIREMENT_MODAL_UI = {
  ARIA_DIALOG: "Требуется доступ",
  /** @param actionLabel действие, которое пытался выполнить пользователь */
  INTRO: (actionLabel?: string) =>
    actionLabel
      ? `Чтобы ${actionLabel}, нужен ещё один шаг.`
      : "Для этого действия нужен ещё один шаг.",
  BENEFITS_TITLE: "Что вы получите:",
  CLOSE: "Позже",
  premium: {
    TITLE: "Нужен премиум",
    DESCRIPTION:
      "Действие доступно пользователям с активным премиумом. Его можно оформить за баллы лояльности — срок 1 месяц.",
    BENEFITS: [
      `До ${SELLER_PRODUCTS_LIMIT_PREMIUM} товаров в каталоге`,
      "Золотая обводка и галочка у имени",
      "Сторис и фон профиля",
    ],
    CTA: "Оформить премиум",
    DESCRIPTION_IOS: "Действие доступно пользователям с активным премиумом.",
    CTA_IOS: "Статус премиума",
  },
  "data-confirmation": {
    TITLE: "Нужен подтверждённый аккаунт",
    DESCRIPTION:
      "Действие доступно после подтверждения данных. Приложите фото с паспортом — модератор проверит заявку.",
    BENEFITS: [
      "Отзывы после подтверждённой покупки",
      "Ставки на аукционе",
      "Покупка и продажа в рассрочку",
      "Баллы лояльности за покупки",
      "Значок подтверждённого аккаунта",
    ],
    CTA: "Подтвердить данные",
  },
} as const;

export const MY_SALES_PAGE_UI = {
  TITLE: "Мои продажи",
  COUNT: (count: number) => `${count} заказов`,
  COUNT_FILTERED: (shown: number, total: number) => `${shown} из ${total}`,
  COUNT_ITEMS: (count: number) => `${count} заказов`,
  TOTAL_SALES_COUNT: (count: number) => `Продаж: ${count}`,
  OVERVIEW_IN_PROGRESS: "В работе",
  OVERVIEW_ATTENTION: "Нужно действие",
  OVERVIEW_TOTAL: "Сумма продаж",
  REFRESH: "Обновить",
  ATTENTION_FILTER_HINT: "Показаны продажи, где нужно отметить отправку или доставку",
  COLLAPSED_SHIP: "Отметьте отправку",
  COLLAPSED_DELIVER: "Отметьте доставку",
  LOADING: "Загрузка продаж…",
  EMPTY: "У вас пока нет продаж.",
  EMPTY_BY_FILTER: "По выбранному статусу продаж нет.",
  EMPTY_BY_SEARCH: "По вашему запросу покупатель не найден.",
  FETCH_FALLBACK: "Не удалось загрузить продажи",
  LOGIN_HINT: "Войдите, чтобы видеть продажи.",
  LOGIN_BUTTON: "Войти",
  STATUS_FILTER_LABEL: "Фильтр по статусу",
  STATUS_FILTER_ALL: "Все статусы",
  /** Группы фильтра — вместо 14 кнопок-статусов (паритет web). */
  STATUS_GROUP_ALL: "Все",
  STATUS_GROUP_ATTENTION: "Нужно действие",
  STATUS_GROUP_IN_PROGRESS: "В работе",
  STATUS_GROUP_DONE: "Завершённые",
  STATUS_GROUP_CLOSED: "Отменённые",
  STATUS_MORE: "Ещё статусы",
  STATUS_LESS: "Свернуть",
  SEARCH_LABEL: "Поиск покупателя",
  SEARCH_PLACEHOLDER: "Поиск покупателя…",
  SEARCH_DEBOUNCE_MS: 350,
} as const;

export const CREATE_PRODUCT_UI = {
  TITLE: "Новый товар",
  EDIT_TITLE: "Редактирование товара",
  LABEL_NAME: "Название",
  LABEL_DESCRIPTION: "Описание",
  DESCRIPTION_H1: "H1",
  DESCRIPTION_H1_HINT: "Заголовок: строка или выделение → # текст",
  LABEL_LISTING_ORIGIN: "Статус товара",
  LISTING_ORIGIN_OWN: "Продаю свое",
  LISTING_ORIGIN_RESALE: "Приобретен на продажу",
  LISTING_ORIGIN_MANUFACTURER: "Являюсь производителем",
  ERROR_LISTING_ORIGIN: "Выберите статус товара",
  ORIGINALITY_STATEMENT: "Подтверждаю, что товар подлинный (оригинал), а не подделка",
  ORIGINALITY_YES: "Да",
  ORIGINALITY_NO: "Нет",
  ERROR_ORIGINALITY: "Выберите: оригинал или нет",
  LABEL_ORIGINALITY: "Оригинал",
  ORIGINALITY_TOGGLE_PENDING: "Сохраняем…",
  DRAFT_SAVE_EXIT: "Сохранить черновик и выйти",
  DRAFT_RESTORED_HINT:
    "Восстановили незаконченный товар — можно продолжить с того же места.",
  DRAFT_RESTORED_DISCARD: "Начать заново",
  WIZARD_STEP_ORIGINALITY_SUBTITLE:
    "Выберите, откуда товар: своё, куплено на перепродажу или вы производитель. Покупатели увидят это в карточке.",
  WIZARD_STEP_ORIGINALITY_MANAGE_SUBTITLE:
    "Подтвердите, что продаёте официальный товар",
  WIZARD_STEP_RETURNS_SUBTITLE: "Есть ли возврат и какие условия",
  WIZARD_STEP_OF: (current: number, total: number) => `Шаг ${current} из ${total}`,
  WIZARD_PROGRESS_ARIA: "Прогресс создания товара",
  WIZARD_MEDIA_INSTAGRAM_TITLE: "Ссылка из Instagram",
  WIZARD_MEDIA_INSTAGRAM_OPTIONAL_TAG: "(необязательно)",
  WIZARD_MEDIA_INSTAGRAM_LABEL: "Ссылка на пост Instagram",
  WIZARD_MEDIA_INSTAGRAM_PLACEHOLDER: "https://www.instagram.com/p/…",
  ERROR_INSTAGRAM_POST_URL: "Укажите ссылку на пост Instagram: /p/, /reel/ или /tv/",
  LABEL_PRICE: "Цена, ₽",
  LABEL_OLD_PRICE: "Старая цена, ₽",
  HINT_OLD_PRICE: "Старая цена покажет скидку, если она выше текущей.",
  ERROR_OLD_PRICE: "Старая цена должна быть больше текущей",
  DISCOUNT_PREVIEW: (percent: number) => `Скидка: −${percent}%`,
  LABEL_CHARACTERISTICS: "Характеристики",
  CHARACTERISTIC_KEY_PLACEHOLDER: "Свойство",
  CHARACTERISTIC_VALUE_PLACEHOLDER: "Значение",
  ADD_CHARACTERISTIC: "+ Добавить характеристику",
  REMOVE_CHARACTERISTIC: "Удалить характеристику",
  LABEL_CATEGORY: "Категория",
  LABEL_SALE_REGION: "Регион продажи",
  LABEL_PICKUP_ADDRESS: "Адрес продажи",
  HINT_SALE_REGION: "Товар будет виден покупателям этого региона",
  HINT_SALE_REGION_FROM_ADDRESS: "Определится из адреса продажи",
  ERROR_SALE_REGION_REQUIRED: "Укажите адрес продажи с известным регионом",
  CATEGORY_PLACEHOLDER: "Выберите конечную подкатегорию",
  CATEGORY_FIELD_PLACEHOLDER: "Выбрать категорию",
  CATEGORY_SHEET_TITLE: "Категория",
  CATEGORY_SHEET_CLOSE: "Закрыть",
  CATEGORY_SEARCH_PLACEHOLDER: "Поиск: например, смартфоны",
  CATEGORY_SEARCH_EMPTY:
    "Ничего не найдено. Попробуйте другое слово или выберите из списка",
  CATEGORY_SEARCH_LOADING: "Ищем…",
  CATEGORY_ROOT_CRUMB: "Все категории",
  CATEGORY_EMPTY_LEVEL: "Подкатегории не найдены",
  CATEGORY_EMPTY_TREE:
    "Категории пока не добавлены. Можно опубликовать товар без категории.",
  CATEGORY_LOADING: "Загрузка категорий…",
  CATEGORY_STEP_ROOT: "Раздел каталога",
  CATEGORY_SELECTED_PREFIX: "Выбрано:",
  CATEGORY_CHANGE: "Изменить категорию",
  CATEGORY_TRAIL_ARIA: "Путь по категориям",
  LABEL_AVAILABLE: "Товар в наличии",
  LABEL_STOCK: "Количество, шт.",
  /** Тумблер после количества: открывает сетку веса/габаритов для СДЭК. */
  LABEL_SHIPPING_DIMENSIONS_TOGGLE: "Указать габариты для СДЭК",
  SHIPPING_FIELD_WEIGHT: "Вес, г",
  SHIPPING_FIELD_LENGTH: "Длина, см",
  SHIPPING_FIELD_WIDTH: "Ширина, см",
  SHIPPING_FIELD_HEIGHT: "Высота, см",
  LABEL_LOYALTY_POINTS_PER_UNIT: "Баллов за 1 шт. покупателю",
  LABEL_AFFILIATE_ENABLED: "Партнёрская услуга",
  LABEL_AFFILIATE_PERCENT: "Процент партнёру за приведённого клиента",
  HINT_AFFILIATE:
    "Обычные пользователи смогут делиться ссылкой на объявление и получать % с покупки. % списывается со свободных баллов лояльности при подтверждении заказа. % может измениться до покупки.",
  HINT_AFFILIATE_BUDGET:
    "Держите достаточно свободных баллов — иначе покупатель не сможет подтвердить заказ с партнёрской выплатой.",
  ERROR_AFFILIATE_PERCENT: "При включённой партнёрке укажите процент от 1 до 50",
  HINT_LOYALTY_POINTS_PER_UNIT: (
    available: number,
    catalogCommitted: number,
    maxPerUnit: number,
  ) => {
    const base = `Списание при подтверждении покупки. Свободно: ${available}`;
    if (catalogCommitted > 0) {
      return `${base}; на других товарах уже ${catalogCommitted} за штуку — для этого не больше ${maxPerUnit}. 0 — не давать баллов.`;
    }
    return `${base}; для этого товара не больше ${maxPerUnit}. 0 — не давать баллов.`;
  },
  HINT_LOYALTY_POINTS_ZERO_BALANCE:
    "Недостаточно свободных баллов (учтены другие товары и заказы в работе). Пополните баллы или уменьшите бонус на других товарах.",
  ERROR_LOYALTY_POINTS_MAX: (max: number, catalogCommitted = 0) =>
    catalogCommitted > 0
      ? `Не больше ${max} (на других товарах уже закреплено ${catalogCommitted} за штуку)`
      : `Не больше ${max} (доступно на счёте)`,
  ERROR_LOYALTY_POINTS: "Укажите корректное число баллов (0 или больше)",
  LABEL_IMAGE: "Фото (обязательно)",
  SUBMIT: "Создать",
  SUBMIT_LOADING: "Создаём…",
  SAVE: "Сохранить",
  SAVE_LOADING: "Сохраняем…",
  SAVED: "Товар сохранён",
  DELETE: "Удалить товар",
  DELETE_CONFIRM: "Удалить товар из каталога?",
  DELETE_SUCCESS: "Товар удалён",
  CANCEL: "Отмена",
  SUCCESS: "Товар создан и отправлен на модерацию",
  ERROR_CATEGORY: "Выберите конечную подкатегорию",
  ERROR_STOCK: "Укажите количество от 1 до 9999",
  ERROR_NAME: "Название: от 3 до 100 символов",
  ERROR_DESCRIPTION: "Описание — минимум 10 символов",
  ERROR_PRICE: "Укажите цену",
  ERROR_PRICE_MAX: "Цена не может превышать 999 999 999 ₽",
  ERROR_IMAGE_REQUIRED: "Добавьте хотя бы одно фото товара",
  ERROR_PICKUP_COORDS: "Укажите точку на карте или выберите адрес из подсказки",
  CATEGORY_BACK: "Назад",
  CATEGORY_SELECT_LEAF: "Выбрать эту категорию",
  MANAGE_SECTION_TITLE: "Управление товаром",
  MANAGE_SECTION_ARIA: "Дополнительные действия с товаром",
  MANAGE_AUCTION_TITLE: "Аукцион",
  MANAGE_AUCTION_HINT: "Покупатели смогут предлагать свою цену",
  MANAGE_AUCTION_STATUS_ACTIVE: "(активен)",
  MANAGE_AUCTION_STATUS_INACTIVE: "(неактивен)",
  MANAGE_PROMO_CODES_TITLE: "Промокоды",
  MANAGE_PROMO_CODES_HINT: "Коды со скидкой для покупателей этого товара",
  MANAGE_PROMO_CODES_PENDING: "Обновление…",
  MANAGE_QA_TITLE: "Вопросы и ответы",
  MANAGE_QA_HINT: "Покупатели смогут задавать вопросы о товаре",
  QA_TOGGLE_PENDING: "Обновление…",
  MANAGE_RAFFLE_TITLE: "Участие в розыгрыше",
  MANAGE_RAFFLE_HINT: "Товар участвует в активном розыгрыше продавца",
  MANAGE_RAFFLE_STATUS_ACTIVE: "(участвует)",
  MANAGE_INSTALLMENT_TITLE: "Рассрочка",
  MANAGE_INSTALLMENT_HINT: "Покупатель оплачивает товар частями по графику",
  INSTALLMENT_TOGGLE_PENDING: "Обновляем рассрочку…",
  MANAGE_WHOLESALE_TITLE: "Оптовая цена",
  MANAGE_WHOLESALE_HINT: "Скидка при покупке от указанного количества",
  MANAGE_WHOLESALE_PENDING: "Сохраняем опт…",
  WHOLESALE_MODAL_TITLE: "Оптовая цена",
  WHOLESALE_MODAL_MIN_QTY_LABEL: "Количество от, шт.",
  WHOLESALE_MODAL_PRICE_LABEL: "Оптовая цена, ₽",
  WHOLESALE_MODAL_SAVE: "Сохранить",
  WHOLESALE_MODAL_PENDING: "Сохраняем…",
  WHOLESALE_MODAL_CLOSE: "Закрыть",
  WHOLESALE_MODAL_HINT:
    "Покупатель получит эту цену за единицу, если возьмёт не меньше указанного количества",
  WHOLESALE_MODAL_ERROR_REQUIRED: "Укажите количество и оптовую цену",
  WHOLESALE_MODAL_ERROR_MIN_QTY: "Минимум 2 шт.",
  WHOLESALE_MODAL_ERROR_PRICE: "Оптовая цена должна быть меньше обычной",
  WHOLESALE_TOGGLE_PENDING: "Обновляем опт…",
  MANAGE_RENTAL_TITLE: "Аренда / Прокат",
  MANAGE_RENTAL_HINT: "Покупатели увидят, что товар можно взять в аренду",
  MANAGE_RENTAL_PENDING: "Сохраняем аренду…",
  RENTAL_TOGGLE_PENDING: "Обновляем аренду…",
  RENTAL_MODAL_TITLE: "Аренда / Прокат",
  RENTAL_MODAL_HINT:
    "Укажите цену аренды и единицу. Дальше настройки добавим отдельно.",
  RENTAL_MODAL_PRICE_LABEL: "Цена аренды, ₽",
  RENTAL_MODAL_UNIT_LABEL: "Единица цены",
  RENTAL_MODAL_UNIT_DAY: "Сутки",
  RENTAL_MODAL_UNIT_DAY_HINT: "₽ / день",
  RENTAL_MODAL_UNIT_HOUR: "Час",
  RENTAL_MODAL_UNIT_HOUR_HINT: "₽ / час",
  RENTAL_MODAL_SAVE: "Сохранить",
  RENTAL_MODAL_PENDING: "Сохраняем…",
  RENTAL_MODAL_CLOSE: "Закрыть",
  RENTAL_MODAL_ERROR_REQUIRED: "Укажите цену аренды и единицу",
  MANAGE_AFFILIATE_TITLE: "Партнёрская услуга",
  MANAGE_AFFILIATE_HINT: "Пользователи делятся ссылкой и получают % с покупки",
  MANAGE_AFFILIATE_HINT_ON: (percent: number) =>
    `Сейчас ${percent}%. Пользователи делятся ссылкой и получают % с покупки`,
  AFFILIATE_TOGGLE_PENDING: "Обновляем партнёрку…",
  AFFILIATE_MODAL_TITLE: "Партнёрская услуга",
  AFFILIATE_MODAL_PERCENT_LABEL: "Процент партнёру, %",
  AFFILIATE_MODAL_PAYOUT_ARIA: "Способ выплаты партнёру",
  AFFILIATE_MODAL_PAYOUT_POINTS: "Баллы",
  AFFILIATE_MODAL_PAYOUT_RUB_DEBT: "Долг рублями",
  AFFILIATE_MODAL_SAVE: "Сохранить",
  AFFILIATE_MODAL_CLOSE: "Закрыть",
  AFFILIATE_MODAL_HINT:
    "Обычные пользователи делятся ссылкой на объявление и получают % с подтверждённой покупки. % списывается со свободных баллов лояльности продавца. % может измениться до покупки.",
  AFFILIATE_MODAL_BUDGET_HINT:
    "Держите на балансе достаточно свободных баллов — иначе покупатель не сможет подтвердить заказ с партнёрской выплатой.",
  AFFILIATE_MODAL_ERROR_REQUIRED: "Укажите процент от 1 до 50",
  AFFILIATE_MODAL_PENDING: "Сохраняем…",
  MANAGE_LOYALTY_TITLE: "Баллы покупателю",
  MANAGE_LOYALTY_HINT: "Сколько баллов получит покупатель за 1 шт. при подтверждении",
  MANAGE_LOYALTY_HINT_ON: (points: number) =>
    `Сейчас ${points} за шт. Списание при подтверждении покупки`,
  LOYALTY_TOGGLE_PENDING: "Обновляем баллы…",
  LOYALTY_MODAL_TITLE: "Баллы покупателю",
  LOYALTY_MODAL_POINTS_LABEL: "Баллов за 1 шт. покупателю",
  LOYALTY_MODAL_SAVE: "Сохранить",
  LOYALTY_MODAL_CLOSE: "Закрыть",
  LOYALTY_MODAL_PENDING: "Сохраняем…",
  LOYALTY_MODAL_ERROR_REQUIRED: "Укажите целое число ≥ 0",
  MANAGE_POINTS_SALE_TITLE: "Продажа за баллы",
  MANAGE_POINTS_SALE_HINT:
    "Покупатели оплатят товар баллами, баллы придут вам после получения товара",
  MANAGE_POINTS_SALE_HINT_ON: (priceText: string, limit: number | null) =>
    limit == null
      ? `Цена ${priceText}, без ограничения в одни руки`
      : `Цена ${priceText}, в одни руки до ${limit} шт.`,
  MANAGE_POINTS_SALE_LOCKED_NOTE:
    "Товар продаётся за баллы — акции, кешбэк, партнёрка и продвижение для него выключены",
  POINTS_SALE_MODAL_TITLE: "Продажа за баллы",
  POINTS_SALE_MODAL_PRICE_LABEL: "Цена в баллах",
  POINTS_SALE_MODAL_LIMIT_LABEL: "В одни руки, шт.",
  POINTS_SALE_MODAL_NO_LIMIT: "Без ограничения",
  POINTS_SALE_MODAL_HINT:
    "Пока продажа за баллы включена, товар покупают только баллами. Баллы держатся до получения и приходят вам за вычетом 2% комиссии — после подтверждения покупателем или через 7 дней после вручения. Акции, кешбэк и партнёрка для товара выключатся. Доставку покупатель оплачивает рублями при получении, как обычно.",
  POINTS_SALE_MODAL_SAVE: "Включить продажу за баллы",
  POINTS_SALE_MODAL_UPDATE: "Сохранить",
  POINTS_SALE_MODAL_DISABLE: "Выключить продажу за баллы",
  POINTS_SALE_MODAL_PENDING: "Сохраняем…",
  POINTS_SALE_MODAL_CLOSE: "Закрыть",
  POINTS_SALE_MODAL_ERROR_PRICE: "Укажите цену в баллах — целое число от 1",
  POINTS_SALE_MODAL_ERROR_LIMIT: "Лимит в одни руки — от 1 до 1000 шт.",
  MANAGE_BUY_N_FREE_TITLE: "Бесплатно от N",
  MANAGE_BUY_N_FREE_HINT:
    "После N завершённых заказов покупатель получит 1 шт. бесплатно",
  MANAGE_BUY_N_FREE_HINT_ON: (n: number) =>
    `Сейчас от ${n} заказов. Следующая 1 шт. бесплатно`,
  BUY_N_FREE_TOGGLE_PENDING: "Обновляем «Бесплатно от N»…",
  BUY_N_FREE_MODAL_TITLE: "Бесплатно от N",
  BUY_N_FREE_MODAL_HINT:
    "Укажите, через сколько завершённых заказов с этим товаром покупатель получит 1 шт. бесплатно. Считаются заказы, не количество штук.",
  BUY_N_FREE_MODAL_THRESHOLD_LABEL: "Заказов до бесплатной",
  BUY_N_FREE_MODAL_SAVE: "Сохранить",
  BUY_N_FREE_MODAL_CLOSE: "Закрыть",
  BUY_N_FREE_MODAL_ERROR_REQUIRED: "Укажите число от 2 до 10",
  BUY_N_FREE_MODAL_PENDING: "Сохраняем…",
  MANAGE_VISIBILITY_TITLE_VISIBLE: "Виден в каталоге",
  MANAGE_VISIBILITY_TITLE_HIDDEN: "Скрыт от покупателей",
  MANAGE_VISIBILITY_STATUS_VISIBLE: "(виден)",
  MANAGE_VISIBILITY_STATUS_HIDDEN: "(не виден)",
  MANAGE_VISIBILITY_HINT_VISIBLE: "Товар доступен для просмотра и покупки",
  MANAGE_VISIBILITY_HINT_HIDDEN: "Только вы видите товар в личном кабинете",
  MANAGE_OUT_OF_STOCK_TITLE: "Нет в наличии",
  MANAGE_OUT_OF_STOCK_HINT:
    "Товар временно отсутствует, карточка останется в каталоге, но будет серого цвета. Пользователи будут в курсе, что товар скоро появится в наличии",
  OUT_OF_STOCK_LABEL_MODAL_TITLE: "Надпись на карточке",
  OUT_OF_STOCK_LABEL_MODAL_HINT:
    "Выберите текст, который увидят покупатели на серой карточке",
  OUT_OF_STOCK_LABEL_OPTION_OUT_OF_STOCK: "Нет в наличии",
  OUT_OF_STOCK_LABEL_OPTION_COMING_SOON: "Скоро поступление",
  OUT_OF_STOCK_LABEL_MODAL_SAVE: "Сохранить",
  OUT_OF_STOCK_LABEL_MODAL_CLOSE: "Закрыть",
  OUT_OF_STOCK_LABEL_MODAL_PENDING: "Сохраняем…",
  MANAGE_DELETE_TITLE: "Удалить товар",
  MANAGE_DELETE_HINT: "Безвозвратно уберёт товар из каталога",
} as const;

export const ADVERTISING_PAGE_UI = {
  PAGE_TITLE: "Реклама",
  PAGE_LEAD:
    "Продвигайте магазин через intro-ролик, баннер в шапке, личную плитку в каталоге и розыгрыш. Оплата баллами лояльности.",
  HERO_CAPTION: "Реклама · баланс",
  /** @param {number} balance */
  BALANCE: (balance: number) => `${balance} баллов`,
  BALANCE_LABEL: "Баланс",
  TABS_ARIA: "Разделы рекламы",
  TAB_ADS: "Продвижение",
  TAB_GAMES: "Игры",
  LOADING: "Загрузка…",
  LOGIN_HINT: "Войдите, чтобы управлять рекламой.",
  LOGIN_BUTTON: "Войти",
  INTRO_SECTION: "Intro-ролик",
  PERSONAL_CATEGORY_SECTION: "Личная категория",
  NO_CAMPAIGN: "Активной заявки нет",
} as const;

/** Карточка настройки в разделе «Реклама» */
export const LUCKY_BOX_ADVERTISING_UI = {
  CARD_TITLE: "Коробки удачи",
  CARD_BADGE: "игра",
  LOADING: "Загрузка…",
  FETCH_FALLBACK: "Не удалось загрузить настройки «Коробок удачи»",
  SAVE_FALLBACK: "Не удалось сохранить настройки",
  SAVE_SUCCESS: "Настройки сохранены",
  DESCRIPTION:
    "Покупатель раз в день открывает до двух коробок на вашей витрине: вторая попытка даётся, если первая оказалась пустой. В призовых — скидка, которую вы задаёте ниже; в остальных — пусто. Скидка применяется автоматически при оформлении заказа.",
  ENABLED_LABEL: "Игра включена на витрине",
  PRIZES_COUNT_LABEL: "Количество призов",
  PRIZE_TITLE: (index: number) => `Приз ${index + 1}`,
  PRIZE_TOGGLE_ARIA: (index: number) => `Приз ${index + 1}: включить или выключить`,
  DISCOUNT_LABEL: "Скидка, %",
  DURATION_LABEL: "Действует, часов",
  DISCOUNT_HINT: "от 1 до 90",
  DURATION_HINT: "от 1 до 24",
  PRIZE_PRODUCT_LABEL: "ID товара-приза",
  PRIZE_PRODUCT_PLACEHOLDER: "например, 6af37f11c74c503a1b4267ef",
  PRIZE_PRODUCT_HINT:
    "если указан — призом будет этот товар (бесплатно), а не скидка; товар должен быть вашим",
  SAVE: "Сохранить",
  SAVING: "Сохраняем…",
  STATS: (plays: number, wins: number) =>
    `Открыто коробок: ${plays}, призов выиграно: ${wins}`,
  BUILDER_HINT:
    "Нажмите на коробку, чтобы сделать её призовой или пустой — так, как увидит покупатель.",
  BUILDER_PALETTE_LABEL: "Скидка в выбранной коробке:",
  BUILDER_SELECT_BOX: "Сначала выберите коробку выше",
  BUILDER_EMPTY_CHIP: "пусто",
  BUILDER_NOTE:
    "Скидка действует 24 часа. Срок действия и товар-приз — в расширенной настройке.",
  MODE_ADVANCED: "Расширенная настройка",
  MODE_BUILDER: "Вернуться к конструктору",
  BUILDER_BOX_PRIZE_ARIA: (index: number, discount: number) =>
    `Коробка ${index + 1}: призовая, скидка ${discount}%`,
  BUILDER_BOX_EMPTY_ARIA: (index: number) =>
    `Коробка ${index + 1}: пустая, нажмите, чтобы сделать призовой`,
  BUILDER_PRIZE_FACE_LABEL: "скидка",
  BUILDER_EMPTY_FACE_LABEL: "пусто",
} as const;

/** Карточка настройки в разделе «Реклама» */
export const FORTUNE_WHEEL_ADVERTISING_UI = {
  CARD_TITLE: "Колесо фортуны",
  CARD_BADGE: "игра",
  LOADING: "Загрузка…",
  FETCH_FALLBACK: "Не удалось загрузить настройки «Колеса фортуны»",
  SAVE_FALLBACK: "Не удалось сохранить настройки",
  SAVE_SUCCESS: "Настройки сохранены",
  DESCRIPTION:
    "Покупатель раз в день крутит колесо на вашей витрине и выигрывает скидку из выпавшей секции — или «пусто». Вы задаёте секции, шанс выпадения каждой и размер скидки. Скидка применяется автоматически при оформлении заказа.",
  ENABLED_LABEL: "Игра включена на витрине",
  SECTORS_COUNT_LABEL: "Количество секций",
  SECTOR_TITLE: (index: number) => `Секция ${index + 1}`,
  SECTOR_TOGGLE_ARIA: (index: number) => `Секция ${index + 1}: приз или «пусто»`,
  DISCOUNT_LABEL: "Скидка, %",
  DURATION_LABEL: "Действует, часов",
  CHANCE_LABEL: "Шанс, %",
  DISCOUNT_HINT: "от 1 до 90",
  DURATION_HINT: "от 1 до 24",
  CHANCE_HINT: "сумма шансов всех секций — ровно 100",
  PRIZE_PRODUCT_LABEL: "ID товара-приза",
  PRIZE_PRODUCT_PLACEHOLDER: "например, 6af37f11c74c503a1b4267ef",
  PRIZE_PRODUCT_HINT:
    "если указан — призом будет этот товар (бесплатно), а не скидка; товар должен быть вашим",
  CHANCE_TOTAL_OK: (total: number) => `Сумма шансов: ${total}% — всё сходится`,
  CHANCE_TOTAL_ERROR: (total: number) => `Сумма шансов: ${total}% — нужно ровно 100%`,
  SAVE: "Сохранить",
  SAVING: "Сохраняем…",
  STATS: (spins: number, wins: number) =>
    `Крутили колесо: ${spins}, призов выиграно: ${wins}`,
  BUILDER_HINT:
    "Нажмите на секцию колеса и выберите её приз — шансы пересчитаются сами.",
  BUILDER_PALETTE_LABEL: (index: number) => `Секция ${index + 1} — приз:`,
  BUILDER_SELECT_SECTOR: "Сначала выберите секцию на колесе",
  BUILDER_EMPTY_CHIP: "пусто",
  BUILDER_ADD_SECTOR: "+ Добавить секцию",
  BUILDER_REMOVE_SECTOR: "Удалить секцию",
  BUILDER_CHANCE_INFO: (percent: number) =>
    `Каждая секция выпадает с шансом ~${percent}% — сумма всегда 100%`,
  BUILDER_NOTE:
    "Скидка действует 24 часа. Свои шансы, сроки и товар-приз — в расширенной настройке.",
  MODE_ADVANCED: "Расширенная настройка",
  MODE_BUILDER: "Вернуться к конструктору",
} as const;

export const RAFFLE_ADVERTISING_PAGE_UI = {
  CARD_TITLE: "Розыгрыш",
  CARD_BADGE: "цель",
  LOADING: "Загрузка…",
  FETCH_FALLBACK: "Не удалось загрузить услугу «Розыгрыш»",
  UNLOCK_FALLBACK: "Не удалось оплатить создание розыгрыша",
  UNLOCK_SUCCESS: "Баллы зарезервированы. Заполните розыгрыш.",
  DESCRIPTION:
    "Создайте розыгрыш для своих товаров. После оплаты 3000 баллов откроется форма заявки. После модерации розыгрыш появится на витрине (до 200 активных одновременно). При отклонении баллы возвращаются.",
  /** @param {number} price */
  PRICE: (price: number) => `${price} баллов`,
  COST_LABEL: "Стоимость",
  MODERATION_LABEL: "Модерация",
  MODERATION_VALUE: "Обязательна",
  STATUS_PENDING: "На модерации.",
  STATUS_ACTIVE: "Розыгрыш активен.",
  STATUS_PAUSED: "Розыгрыш на паузе.",
  PAY_AND_CREATE: "Оплатить 3000 баллов",
  /** @param {number} price */
  PAY_AND_CREATE_WITH_PRICE: (price: number) => `Оплатить ${price} баллов`,
  CONTINUE_CREATE: "Заполнить розыгрыш",
  INSUFFICIENT_POINTS: "Недостаточно баллов для оплаты.",
  DATA_CONFIRMATION_REQUIRED: "Подтвердите данные профиля, чтобы создать розыгрыш.",
} as const;

export const VIDEO_URL_FIELD_UI = {
  UPLOAD_BUTTON: "Выбрать видео",
  UPLOAD_LOADING: "Загружаем…",
  ERROR_TYPE: "Допустимы только MP4, WebM, MOV и HEVC",
  ERROR_SIZE: (maxMb: number) => `Файл не больше ${maxMb} МБ`,
  ERROR_GENERIC: "Не удалось загрузить видео",
  ERROR_AUTH: "Войдите в аккаунт, чтобы загрузить файл",
  PERMISSION_DENIED: "Нет доступа к галерее",
} as const;

export const PRODUCT_PREVIEW_VIDEO_UPLOAD_UI = {
  LABEL: "Видео-превью",
  OPTIONAL_TAG: "(необязательно)",
  PICK_BUTTON: "Выбрать видео",
  REPLACE_BUTTON: "Заменить видео",
  CLEAR_BUTTON: "Убрать видео",
  UPLOAD_LOADING: "Загружаем…",
  DURATION_HINT:
    "До 3 секунд: более длинный ролик автоматически обрежется при загрузке. Нужно хотя бы одно фото товара.",
  ERROR_GENERIC: "Не удалось загрузить видео",
} as const;

export const INTRO_VIDEO_UPLOAD_UI = {
  PICK_BUTTON: "Выбрать видео",
  UPLOAD_LOADING: "Загружаем…",
  REPLACE_BUTTON: "Заменить",
  DURATION_HINT:
    "Максимум 10 секунд: более длинный ролик автоматически обрежется при загрузке. Исходный файл — до 100 МБ.",
  ERROR_TYPE: "Допустимы только MP4, WebM, MOV и HEVC",
  ERROR_GENERIC: "Не удалось загрузить видео",
} as const;

export const INTRO_AD_PAGE_UI = {
  CARD_TITLE: "Intro-ролик",
  TEMPORARILY_UNAVAILABLE: "Временно не работает",
  PAGE_ARIA: "Реклама в intro",
  LOGIN_HINT: "Войдите, чтобы оформить рекламу в intro.",
  LOGIN_BUTTON: "Войти",
  LOADING: "Загрузка…",
  FETCH_FALLBACK: "Не удалось загрузить раздел рекламы",
  SUBMIT_FALLBACK: "Не удалось отправить заявку",
  SUBMIT_SUCCESS: "Заявка отправлена на модерацию",
  CANCEL_FALLBACK: "Не удалось отменить заявку",
  CANCEL_SUCCESS: "Заявка отменена",
  /** @param {number} price */
  PRICE: (price: number) => `Стоимость: ${price} баллов`,
  DURATION: "Срок показа: 3 дня",
  DESCRIPTION:
    "Ваш intro-ролик заменит заставку сайта для новых посетителей и при просмотре intro. После модерации баллы списываются, показ ставится в очередь, если слот занят.",
  /** @param {number} balance */
  BALANCE: (balance: number) => `Доступно: ${balance} баллов`,
  STATUS_PENDING: "На модерации. Баллы зарезервированы.",
  STATUS_QUEUED: "Одобрено. Ожидает свободного слота.",
  STATUS_ACTIVE: "Показ активен.",
  SUBMIT: "Отправить на модерацию",
  CANCEL: "Отменить заявку",
  PREVIEW: "Предпросмотр",
  OPEN_FORM: "Оформить рекламу",
  VIDEO_DURATION_HINT:
    "Максимум 10 секунд: более длинный ролик автоматически обрежется при загрузке. Исходный файл — до 100 МБ.",
  LABEL_FALLBACK_TITLE: "Заголовок на экране",
  LABEL_FALLBACK_HINT: "Подзаголовок на экране",
  ERROR_FALLBACK_TITLE_REQUIRED: "Укажите заголовок на экране",
  ERROR_FALLBACK_TITLE_TOO_LONG: "Заголовок слишком длинный",
  ERROR_FALLBACK_HINT_REQUIRED: "Укажите подзаголовок на экране",
  ERROR_FALLBACK_HINT_TOO_LONG: "Подзаголовок слишком длинный",
  ERROR_VIDEO_REQUIRED: "Загрузите MP4-ролик",
} as const;

export const SITE_HEADER_BANNER_CAMPAIGN_PAGE_UI = {
  CARD_TITLE: "Баннер в шапке",
  LOADING: "Загрузка…",
  FETCH_FALLBACK: "Не удалось загрузить раздел баннера",
  SUBMIT_FALLBACK: "Не удалось отправить заявку",
  SUBMIT_SUCCESS: "Заявка отправлена на модерацию. Баллы зарезервированы.",
  CANCEL_FALLBACK: "Не удалось отменить заявку",
  CANCEL_SUCCESS: "Заявка отменена. Баллы возвращены.",
  DESCRIPTION:
    "Ваш баннер появится в карусели под шапкой на главной после модерации. Показ длится 7 дней. Одновременно доступно до 200 платных слотов.",
  STATUS_PENDING: "На модерации. Баллы зарезервированы.",
  STATUS_ACTIVE: "Показ активен.",
  SUBMIT: "Подтвердить",
  CANCEL: "Отменить заявку",
  PREVIEW: "Предпросмотр",
  OPEN_FORM: "Оформить баннер",
  LABEL_REGION: "Регион показа",
  HINT_REGION: "Баннер увидят покупатели только этого региона.",
  ERROR_REGION_REQUIRED: "Выберите регион показа",
} as const;

export const SITE_HEADER_BANNER_CAMPAIGN_MODERATION_PAGE_UI = {
  PENDING_TITLE: "Баннер в шапке — на модерации",
  MANAGED_TITLE: "Баннер в шапке — активные",
  FETCH_FALLBACK: "Не удалось загрузить очередь баннеров",
  MANAGED_FETCH_FALLBACK: "Не удалось загрузить активные баннеры",
  ADVERTISER_LABEL: "Рекламодатель",
  SUBMITTED_LABEL: "Отправлено",
  STATUS_LABEL: "Статус",
  STATUS_ACTIVE: "Показ активен",
  PREVIEW: "Предпросмотр",
  APPROVE: "Одобрить",
  REJECT: "Отклонить",
  STAFF_CANCEL: "Снять баннер",
  REJECT_REASON_LABEL: "Причина отклонения (необязательно)",
  REJECT_REASON_PLACEHOLDER: "Комментарий для рекламодателя…",
  ACTION_PENDING: "Сохраняем…",
  APPROVE_SUCCESS: "Заявка одобрена",
  APPROVE_FALLBACK: "Не удалось одобрить заявку",
  REJECT_SUCCESS: "Заявка отклонена",
  REJECT_FALLBACK: "Не удалось отклонить заявку",
  STAFF_CANCEL_SUCCESS: "Баннер снят",
  STAFF_CANCEL_FALLBACK: "Не удалось снять баннер",
} as const;

export const SELLER_PERSONAL_CATEGORY_PAGE_UI = {
  SECTION_TITLE: "Личная категория",
  SECTION_LEAD:
    "Отдельная плитка в каталоге с вашим названием и картинкой. Все одобренные товары попадают и в глобальную категорию, и в личную. После модерации баллы списываются. Одновременно на сайте до 200 активных личных категорий.",
  FETCH_FALLBACK: "Не удалось загрузить заявку на личную категорию",
  FETCH_TILES_FALLBACK: "Не удалось загрузить личные категории",
  FETCH_HOME_SHELVES_FALLBACK: "Не удалось загрузить витрины продавцов",
  TILES_SECTION_TITLE: "Личные категории продавцов",
  SUBMIT_FALLBACK: "Не удалось отправить заявку",
  SUBMIT_SUCCESS: "Заявка на личную категорию отправлена на модерацию",
  CANCEL_FALLBACK: "Не удалось отменить заявку",
  CANCEL_SUCCESS: "Заявка отменена",
  OPEN_FORM: "Купить личную категорию",
  SUBMIT: "Подтвердить",
  CANCEL: "Отменить заявку",
  LABEL_NAME: "Название категории",
  LABEL_IMAGE: "Картинка плитки",
  LABEL_REGION: "Регион показа",
  HINT_REGION: "Плитка появится в каталоге только у покупателей этого региона.",
  ERROR_NAME_REQUIRED: "Укажите название категории",
  ERROR_REGION_REQUIRED: "Выберите регион показа",
  LABEL_DURATION: "Срок",
  /** @param {number} balance */
  BALANCE: (balance: number) => `Доступно: ${balance} баллов`,
  /** @param {number} price */
  PRICE: (price: number) => `Стоимость: ${price} баллов`,
  STATUS_PENDING: "На модерации. Баллы зарезервированы.",
  STATUS_ACTIVE: "Личная категория активна в каталоге.",
  LOADING: "Загрузка…",
  /** @param {string | Date | null | undefined} activeUntil */
  STATUS_ACTIVE_UNTIL: (activeUntil: string | Date | null | undefined) => {
    if (!activeUntil) {
      return "";
    }
    const dateLabel = new Date(activeUntil).toLocaleDateString("ru-RU", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    return `Активна до ${dateLabel}`;
  },
} as const;

export const CREATE_RAFFLE_PAGE_UI = {
  LOGIN_HINT: "Войдите, чтобы создать розыгрыш.",
  LOGIN_BUTTON: "Войти",
  CONFIRMED_DATA_REQUIRED: "Нужны подтверждённые данные.",
  UNLOCK_REQUIRED: "Сначала оплатите создание розыгрыша в разделе «Реклама».",
  GO_TO_ADVERTISING: "Перейти в «Рекламу»",
  HINT: "После одобрения staff включите участие на своих товарах в «Мои товары».",
  LABEL_TITLE: "Название",
  LABEL_REGION: "Регион показа",
  HINT_REGION: "Розыгрыш увидят покупатели только этого региона.",
  ERROR_REGION_REQUIRED: "Выберите регион показа",
  LABEL_DESCRIPTION: "Описание",
  LABEL_PRIZE_MEDIA: "Медиа приза",
  LABEL_PRIZE_MEDIA_TYPE_IMAGE: "Фото",
  LABEL_PRIZE_MEDIA_TYPE_VIDEO: "Видео",
  LABEL_PRIZE_IMAGE: "Фото приза",
  LABEL_PRIZE_VIDEO: "Видео приза",
  LABEL_TARGET: "Цель продаж",
  LABEL_INSTAGRAM: "Ссылка Instagram",
  SUBMIT: "Отправить на модерацию",
  SUBMIT_FALLBACK: "Не удалось создать розыгрыш",
  SUCCESS: "Розыгрыш отправлен на модерацию",
  ERROR_TITLE: "Укажите название",
  ERROR_TARGET: "Укажите цель продаж (число ≥ 1)",
  ERROR_INSTAGRAM: "Укажите ссылку Instagram",
  ERROR_PRIZE_IMAGE: "Загрузите фото приза",
  ERROR_PRIZE_VIDEO: "Загрузите видео приза",
} as const;

export const CREATE_RAFFLE_MODAL_UI = {
  ARIA_DIALOG: "Создание розыгрыша",
  ARIA_DIALOG_EDIT: "Редактирование розыгрыша",
  ARIA_CLOSE: "Закрыть",
  TITLE: "Создать розыгрыш",
  TITLE_EDIT: "Изменить розыгрыш",
  SECTION_BASIC: "Основное",
  SECTION_PRIZE: "Приз",
  SECTION_CONDITIONS: "Условия",
  STEP_SUBTITLE_BASIC: "Название и описание для баннера и карточки розыгрыша.",
  STEP_SUBTITLE_PRIZE: "Фото или видео приза — то, что увидят покупатели.",
  STEP_SUBTITLE_CONDITIONS: "Цель продаж и при желании ссылка Instagram.",
  WIZARD_PROGRESS_ARIA: "Прогресс создания розыгрыша",
  WIZARD_STEP_OF: (current: number, total: number) => `Шаг ${current} из ${total}`,
  BTN_NEXT: "Далее",
  BTN_BACK: "Назад",
  BTN_CANCEL: "Отмена",
  CANCEL_CREATE_TITLE: "Отменить создание?",
  CANCEL_CREATE_MESSAGE: (pricePoints: number) =>
    `Зарезервированные ${pricePoints} баллов разблокируются. Введённые данные не сохранятся.`,
  CANCEL_CREATE_CONFIRM: "Отменить",
  CANCEL_CREATE_SUCCESS: "Создание отменено. Баллы разблокированы.",
  DISCARD_TITLE: "Сбросить создание?",
  DISCARD_MESSAGE: "Введённые данные не сохранятся.",
  DISCARD_CONFIRM: "Сбросить",
  DISCARD_KEEP: "Продолжить",
  EXISTING_PENDING: (title: string) =>
    `У вас уже есть розыгрыш «${title}» на модерации. Новый нельзя отправить, пока не отзовёте текущий.`,
  EXISTING_IN_PROGRESS: (title: string) =>
    `У вас уже есть розыгрыш «${title}» в работе. Новый создать нельзя, пока текущий не завершится.`,
  BTN_WITHDRAW: "Отозвать с модерации",
  WITHDRAW_CONFIRM_TITLE: "Отозвать заявку?",
  WITHDRAW_CONFIRM: "Розыгрыш будет удалён с модерации. Восстановить нельзя.",
  WITHDRAW_SUCCESS: "Заявка отозвана. Можно создать новый розыгрыш.",
  ERROR_TITLE: "Укажите название",
  ERROR_REGION_REQUIRED: "Выберите регион показа",
  LABEL_REGION: "Регион показа",
  HINT_REGION: "Розыгрыш увидят покупатели только этого региона.",
  ERROR_TARGET: "Укажите цель продаж (число ≥ 1)",
  ERROR_PRIZE_IMAGE: "Загрузите фото приза",
  ERROR_PRIZE_VIDEO: "Загрузите видео приза",
  LABEL_TITLE: "Название",
  LABEL_DESCRIPTION: "Описание",
  LABEL_PRIZE_MEDIA: "Медиа приза (фото или видео)",
  LABEL_PRIZE_MEDIA_TYPE_IMAGE: "Фото",
  LABEL_PRIZE_MEDIA_TYPE_VIDEO: "Видео",
  LABEL_PRIZE_IMAGE: "Фото приза (ссылка или файл)",
  LABEL_PRIZE_VIDEO: "Видео приза (ссылка или файл)",
  PREVIEW_LABEL: "Превью",
  LABEL_TARGET: "Цель продаж",
  LABEL_INSTAGRAM: "Ссылка Instagram",
  SUBMIT: "Создать",
  SUBMIT_EDIT: "Сохранить",
  SUBMIT_LOADING: "Создаём…",
  SUBMIT_EDIT_LOADING: "Сохраняем…",
  HINT: "После одобрения staff включите участие на своих товарах в «Мои товары».",
  HINT_EDIT_ACTIVE:
    "Изменения цели продаж пересчитают прогресс для активного розыгрыша.",
  HINT_TITLE: "Короткое название для баннера и карусели на главной. До 100 символов.",
  HINT_DESCRIPTION:
    "Условия, описание приза и другие детали для покупателей. Необязательно, до 200 символов.",
  HINT_PRIZE_MEDIA: "Выберите, чем показать приз в баннере розыгрыша — фото или видео.",
  HINT_PRIZE_IMAGE:
    "Загрузите файл или вставьте ссылку http/https либо путь /uploads/… с сервера.",
  HINT_PRIZE_VIDEO: "Прямая ссылка на MP4/WebM или видеофайл, загруженный на сервер.",
  HINT_TARGET:
    "Сколько подтверждённых продаж нужно для завершения розыгрыша. Целое число от 1 до 100 000.",
  HINT_INSTAGRAM:
    "Необязательно. Ссылка на Instagram — покупатели увидят её после завершения розыгрыша.",
} as const;

export const PREMIUM_PAGE_UI = {
  PAGE_ARIA: "Премиум",
  LOGIN_HINT: "Войдите, чтобы оформить премиум.",
  LOGIN_HINT_IOS: "Войдите, чтобы посмотреть статус премиума.",
  INACTIVE_IOS: "Премиум не активен",
  LOGIN_BUTTON: "Войти",
  LOADING: "Загрузка…",
  FETCH_FALLBACK: "Не удалось загрузить премиум",
  PURCHASE_FALLBACK: "Не удалось оформить премиум",
  PLAN_TITLE: "Премиум",
  PLAN_PRICE: (price: number) => `${price} баллов`,
  PLAN_PERIOD: "Срок: 1 календарный месяц",
  BENEFITS_TITLE: "Что входит",
  PLAN_BENEFITS: [
    `До ${SELLER_PRODUCTS_LIMIT_PREMIUM} товаров в каталоге (вместо ${SELLER_PRODUCTS_LIMIT_REGULAR})`,
    "Золотая обводка и галочка у имени",
    "Сторис и фон профиля по ссылке",
    "Товары в фильтре «Только премиум»",
    "Просмотр покупок других пользователей",
  ],
  BALANCE: (balance: number) => `Ваш баланс: ${balance} баллов`,
  ACTIVE: "Премиум уже активен. Продление будет доступно после окончания срока.",
  INSUFFICIENT_POINTS: (required: number, balance: number) =>
    `Недостаточно баллов: нужно ${required}, у вас ${balance}.`,
  SUBMIT: "Оформить премиум",
  SUBMIT_PENDING: "Оформляем…",
  BUY_POINTS: "Купить баллы",
} as const;

export const LOYALTY_POINTS_PAGE_UI = {
  PAGE_ARIA: "Баллы",
  LOGIN_HINT: "Войдите, чтобы посмотреть баллы.",
  LOGIN_BUTTON: "Войти",
  LOADING: "Загрузка…",
  FETCH_FALLBACK: "Не удалось загрузить баллы",
  BALANCE_POINTS: (balance: number) =>
    `Ваш баланс: ${balance} ${pluralizeRuBall(balance)}`,
  BALANCE_CAPTION: "Ваш баланс",
  INFO: "1 балл = 1 ₽. Продавец задаёт бонус за покупку; подтверждённый покупатель получает баллы после подтверждения получения.",
  USES_TITLE: "На что тратить баллы",
  PURCHASE_SECTION: "Пополнение",
  PURCHASE_AMOUNT_LABEL: "Сумма, ₽",
  PURCHASE_AMOUNT_HINT: "1 ₽ = 1 балл. Укажите, сколько хотите купить.",
  PURCHASE_POINTS_PREVIEW: (points: number) => `Получите ${points} баллов`,
  PURCHASE_AMOUNT_MIN: (min: number) => `Минимум ${min} ₽`,
  PURCHASE_AMOUNT_MAX: (max: number) => `Не больше ${max} ₽`,
  BUY: "Купить",
  COMING_SOON: "Пополнение по СБП — скоро.",
  PAY_REDIRECT: "Открываем страницу оплаты…",
  PAY_ERROR: "Не удалось начать оплату",
  PAY_PENDING: "Ждём подтверждения оплаты от банка…",
  PAY_SUCCESS: (points: number) => `Оплата прошла — начислено ${points} баллов.`,
  PAY_CANCELED: "Оплата не прошла. Деньги не списаны, можно попробовать снова.",
  COMING_SOON_AMOUNT: (rub: number, points: number) =>
    `Пополнение на ${rub} ₽ (${points} баллов) по СБП — скоро.`,
  ADMIN_FREE_SECTION: "Бесплатное пополнение (admin)",
  ADMIN_FREE_AMOUNT_LABEL: "Сумма, баллы",
  ADMIN_FREE_AMOUNT_HINT: "Начислить на свой баланс без оплаты.",
  ADMIN_FREE_AMOUNT_MIN: (min: number) => `Минимум ${min}`,
  ADMIN_FREE_AMOUNT_MAX: (max: number) => `Не больше ${max}`,
  ADMIN_FREE_SUBMIT: "Начислить бесплатно",
  ADMIN_FREE_SUBMITTING: "Начисление…",
  ADMIN_FREE_SUCCESS: (credited: number, balance: number) =>
    `Начислено ${credited}. Баланс: ${balance}`,
  USES: [
    "Оплата премиум-подписки",
    "Продвижение товаров в каталоге",
    "Реклама в intro",
    "Бонус за покупку у продавца (поле на товаре)",
  ],
} as const;

export const PARTNER_PROGRAM_PAGE_UI = {
  ARIA: "Партнёрская программа",
  LOGIN_HINT: "Войдите, чтобы открыть партнёрскую программу.",
  LOGIN_BUTTON: "Войти",
  LOADING: "Загрузка…",
  LOAD_ERROR: "Не удалось загрузить партнёрскую программу",
  INFO: (percent: number) =>
    `${percent}% от трат приглашённых на услуги платформы. Кэшбэк сразу начисляется баллами лояльности.`,
  STATS_TITLE: "Сводка",
  STAT_REFERRALS: "Рефералы",
  STAT_SPEND: "Их траты",
  STAT_EARNED: "Ваш кэшбэк",
  INVITE_TITLE: "Ваша ссылка",
  INVITE_HINT:
    "Отправьте друзьям — кэшбэк с их трат на услуги платформы сразу падает на ваши баллы.",
  COPY_BUTTON: "Копировать",
  SHARE_BUTTON: "Поделиться",
  SHARE_COPIED: "Ссылка скопирована — вставьте в мессенджер",
  SHARE_FAILED: "Не удалось поделиться",
  COPIED: "Ссылка скопирована",
  COPY_FAILED: "Не удалось скопировать",
  LIST_TITLE: "Ваши рефералы",
  LIST_EMPTY: "Пока никого нет — поделитесь ссылкой",
  COL_NAME: "Ник",
  COL_DATE: "Регистрация",
  COL_SPEND: "Траты",
  COL_CASHBACK: "Кэшбэк",
  TABS_ARIA: "Разделы партнёрской программы",
  TAB_REFERRALS: "Ваши рефералы",
  TAB_EARNINGS: "Начисления за приведённых",
  TAB_SALES: "Продажи через партнёров",
} as const;

/** Вкладка «Продажи через партнёров» — взгляд продавца */
export const AFFILIATE_SALES_UI = {
  TITLE: "Продажи через партнёров",
  HINT: "Заказы ваших товаров, в которых покупателя привёл партнёр по ссылке объявления.",
  LOADING: "Загрузка…",
  LOAD_ERROR: "Не удалось загрузить продажи через партнёров",
  EMPTY:
    "Пока нет продаж через партнёров — включите партнёрку на объявлении, чтобы ими делились.",
  PARTNER: "Привёл",
  BUYER: "Купил",
  SELLER: "Продал",
  NAME_FALLBACK: "—",
  PERCENT: "Процент",
  AMOUNT: "Выплата партнёру",
  AMOUNT_RUB_DEBT: "Долг партнёру, ₽",
  DATE: "Заказ от",
  STATUS: {
    pending: "Выплата после подтверждения",
    paid: "Выплачено",
    skipped_no_program: "Партнёрка была выключена",
    skipped_antifraud: "Выплата отклонена",
  },
  STATUS_RUB_DEBT: "Долг рублями",
} as const;

export const AFFILIATE_LISTINGS_PAGE_UI = {
  ARIA: "Заработок с объявлений",
  LOGIN_HINT: "Войдите, чтобы открыть заработок с объявлений.",
  LOGIN_BUTTON: "Войти",
  LOADING: "Загрузка…",
  LOAD_ERROR: "Не удалось загрузить данные",
  EARNINGS_TITLE: "Начисления за приведённых",
  EARNINGS_EMPTY: "Пока нет выплат — делитесь ссылками с бейджем «Партнёрам %»",
  EARNINGS_AMOUNT: "Сумма",
  EARNINGS_AMOUNT_RUB_DEBT: "Должен продавец, ₽",
  EARNINGS_PERCENT: "Процент",
  EARNINGS_DATE: "Дата",
  EARNINGS_PRODUCT: "Товар",
} as const;

export const USER_DATA_CONFIRMATION_PROFILE_PAGE_UI = {
  PAGE_ARIA: "Подтверждение данных",
  LOGIN_HINT: "Войдите, чтобы подать заявку на подтверждение.",
  LOGIN_BUTTON: "Войти",
  LOADING: "Загрузка…",
  FETCH_FALLBACK: "Не удалось загрузить статус",
  PLAN_TITLE: "Подтверждение данных",
  PLAN_INTRO:
    "После проверки паспорта модератором появится значок подтверждённого аккаунта.",
  BENEFITS_TITLE: "Что даёт подтверждение",
  PLAN_BENEFITS: [
    "Отзывы на товары после подтверждённой покупки",
    "Ставки на аукционе (предложение цены)",
    "Покупка и продажа в рассрочку",
    "Создание розыгрыша (для продавца)",
    "Товары в фильтре «Подтверждённые продавцы»",
    "Бейдж подтверждения у имени в каталоге",
    "Баллы лояльности за покупки",
  ],
  PLAN_NOTE: `Не заменяет премиум: ${SELLER_PRODUCTS_LIMIT_PREMIUM} товаров, золотая обводка и сторис — отдельно.`,
  STATUS_CONFIRMED: "Данные уже подтверждены.",
  STATUS_PENDING: "Заявка на рассмотрении. Дождитесь решения модератора.",
  STATUS_REJECTED: (note: string) =>
    note ? `Заявка отклонена: ${note}` : "Заявка отклонена. Можно отправить новую.",
  OPEN_REQUEST: "Подать заявку",
  SUBMIT_SUCCESS: "Заявка принята",
} as const;

export const DATA_CONFIRMATION_MODAL_UI = {
  TITLE: "Подтверждение данных",
  INTRO:
    "Заполните паспортные данные и приложите фото с паспортом в руках. После проверки модератором у вас появится значок подтверждённого продавца.",
  STEP_PROGRESS: (current: number, total: number) => `Шаг ${current} из ${total}`,
  STEP_IDENTITY: "ФИО и дата рождения",
  STEP_PASSPORT: "Паспортные данные",
  STEP_SELFIE: "Фото с паспортом",
  NEXT: "Далее",
  BACK: "Назад",
  LABEL_PASSPORT_SELFIE: "Ваше фото с паспортом в руках",
  HINT_PASSPORT_SELFIE: "JPEG, PNG или WebP, до 50 МБ",
  ERROR_PASSPORT_SELFIE_REQUIRED: "Приложите фото с паспортом в руках",
  ERROR_PASSPORT_SELFIE_UPLOAD: "Не удалось загрузить фото",
  STATUS_PENDING: "Заявка на рассмотрении",
  STATUS_CONFIRMED: "Данные подтверждены",
  STATUS_REJECTED_TITLE: "Заявка отклонена",
  LABEL_LAST_NAME: "Фамилия",
  LABEL_FIRST_NAME: "Имя",
  LABEL_MIDDLE_NAME: "Отчество",
  LABEL_BIRTH_DATE: "Дата рождения",
  LABEL_SERIES: "Серия",
  LABEL_NUMBER: "Номер",
  LABEL_ISSUED_BY: "Кем выдан",
  LABEL_ISSUED_AT: "Дата выдачи",
  LABEL_DEPARTMENT_CODE: "Код подразделения",
  PLACEHOLDER_DEPARTMENT_CODE: "000-000",
  PLACEHOLDER_DATE: "ДД.ММ.ГГГГ",
  SUBMIT: "Отправить заявку",
  SUBMIT_LOADING: "Отправка…",
  CANCEL: "Отмена",
  ARIA_CLOSE: "Закрыть",
} as const;

export const PRODUCT_MODERATION_PAGE_UI = {
  TITLE: "На модерации",
  LOADING: "Загрузка очереди…",
  EMPTY: "Нет товаров, ожидающих проверки.",
  ORIGIN_LABEL: "Точка отправления",
  COORDS_LABEL: "Координаты",
  COORDS_EMPTY: "Не указаны",
  COORDS_VALUE: (lat: number, lon: number) => `${lat}, ${lon}`,
  OPEN_MAP: "Открыть на карте",
  BADGE_PENDING: "На проверке",
  BADGE_APPROVED: "Одобрен",
  BADGE_REJECTED: "Отклонён",
  REJECT_COMMENT_LABEL: "Комментарий для продавца (необязательно)",
  REJECT_COMMENT_PLACEHOLDER: "Причина отклонения…",
  APPROVE: "Одобрить",
  REJECT: "Отклонить",
  ACTION_PENDING: "Сохраняем…",
  SELLER_LABEL: "Продавец",
  CREATED_LABEL: "Создан",
  REJECTION_COMMENT_PREFIX: "Комментарий модератора:",
  PRODUCTS_LIST_ARIA: "Очередь товаров на модерации",
  TAB_BADGE: (n: number) => (n > 99 ? "99+" : String(n)),
} as const;

export const INTRO_AD_MODERATION_PAGE_UI = {
  TITLE: "Intro-реклама",
  LOADING: "Загрузка очереди…",
  EMPTY: "Нет заявок на intro-рекламу.",
  EMPTY_BY_FILTER: "По выбранному фильтру заявок нет.",
  INTRO_PENDING_TITLE: "Intro-ролик — на модерации",
  INTRO_MANAGED_TITLE: "Intro-ролик — активные и в очереди",
  PENDING_BADGE: (count: number) => (count > 99 ? "99+" : String(count)),
  COUNT_FILTERED: (shown: number, total: number) => `${shown} из ${total}`,
  COUNT_ITEMS: (count: number) => `${count} заявок`,
  SECTION_FILTER_LABEL: "Раздел",
  SECTION_FILTER_ALL: "Все",
  SECTION_FILTER_INTRO: "Intro",
  SECTION_FILTER_BANNER: "Баннер",
  SECTION_FILTER_PERSONAL: "Личные",
  SECTION_FILTER_RAFFLE: "Розыгрыш",
  SECTION_FILTER_USERS_RAFFLE: "Среди пользователей",
  OVERVIEW_PENDING: "На модерации",
  OVERVIEW_INTRO: "Intro",
  OVERVIEW_BANNER: "Баннер",
  OVERVIEW_RAFFLE: "Розыгрыш",
  OVERVIEW_USERS_RAFFLE: "Среди пользователей",
  OVERVIEW_ATTENTION: "Нужно действие",
  EXPAND_ALL: "Развернуть все",
  COLLAPSE_ALL: "Свернуть все",
  REFRESH: "Обновить",
  ATTENTION_FILTER_HINT:
    "Показаны заявки, которые давно ждут или без обязательного медиа",
  COLLAPSED_STALE: "Давно в очереди",
  COLLAPSED_MISSING_MEDIA: "Нет медиа",
  EXPAND_TOGGLE: (expanded: boolean) => (expanded ? "Свернуть" : "Развернуть"),
  APPROVE: "Одобрить",
  REJECT: "Отклонить",
  REJECT_REASON_LABEL: "Причина отклонения (необязательно)",
  REJECT_REASON_PLACEHOLDER: "Комментарий для рекламодателя…",
  ACTION_PENDING: "Сохраняем…",
  ADVERTISER_LABEL: "Рекламодатель",
  SUBMITTED_LABEL: "Отправлено",
  PREVIEW: "Предпросмотр",
  FETCH_FALLBACK: "Не удалось загрузить очередь intro-рекламы",
  APPROVE_SUCCESS: "Заявка одобрена",
  APPROVE_FALLBACK: "Не удалось одобрить заявку",
  REJECT_SUCCESS: "Заявка отклонена",
  REJECT_FALLBACK: "Не удалось отклонить заявку",
  PENDING_TITLE: "На модерации",
  MANAGED_TITLE: "Активные и в очереди",
  STATUS_LABEL: "Статус",
  STATUS_ACTIVE: "Показ активен",
  STATUS_QUEUED: "В очереди",
  STAFF_CANCEL: "Снять кампанию",
  STAFF_CANCEL_SUCCESS: "Кампания снята",
  STAFF_CANCEL_FALLBACK: "Не удалось снять кампанию",
  MANAGED_FETCH_FALLBACK: "Не удалось загрузить активные кампании",
} as const;

export const SELLER_PERSONAL_CATEGORY_MODERATION_PAGE_UI = {
  TITLE: "Личные категории",
  PENDING_TITLE: "Личные категории — на модерации",
  LOADING: "Загрузка очереди…",
  EMPTY: "Нет заявок на личные категории.",
  SELLER_LABEL: "Продавец",
  REJECT_REASON_PLACEHOLDER: "Комментарий для продавца…",
  APPROVE: "Одобрить",
  REJECT: "Отклонить",
  ACTION_PENDING: "Сохраняем…",
  MANAGED_TITLE: "Личные категории — опубликованы",
  STATUS_ACTIVE: "Активна",
  STAFF_UNPUBLISH: "Снять с публикации",
  STAFF_DELETE: "Удалить",
  STAFF_UNPUBLISH_FALLBACK: "Не удалось снять категорию",
  STAFF_DELETE_FALLBACK: "Не удалось удалить категорию",
  MANAGED_FETCH_FALLBACK: "Не удалось загрузить опубликованные категории",
  FETCH_FALLBACK: "Не удалось загрузить очередь личных категорий",
  APPROVE_FALLBACK: "Не удалось одобрить заявку",
  REJECT_FALLBACK: "Не удалось отклонить заявку",
} as const;

export const BLOCKED_USERS_PAGE_UI = {
  TITLE: "Заблокированные",
  LOADING: "Загрузка списка…",
  EMPTY: "Вы никого не блокировали.",
  LOGIN: "Войдите, чтобы увидеть список блокировок.",
  LOGIN_ACTION: "Войти",
  LOAD_ERROR: "Не удалось загрузить список",
  UNBLOCK: "Разблокировать",
  UNBLOCK_ERROR: "Не удалось разблокировать",
  UNKNOWN_USER: "Пользователь",
} as const;

export const PRODUCT_REPORTS_PAGE_UI = {
  TITLE: "Жалобы",
  COUNT: (count: number) => `${count} групп`,
  SECTION_FILTER_LABEL: "Раздел",
  SECTION_FILTER_ALL: "Все",
  LOADING: "Загрузка жалоб…",
  EMPTY: "Нет необработанных жалоб.",
  EMPTY_BY_FILTER: "В выбранном разделе жалоб нет.",
  SECTION_PRODUCTS: "Товары",
  SECTION_STORIES: "Сторисы",
  SECTION_REVIEWS: "Отзывы",
  SECTION_QUESTIONS: "Вопросы",
  SECTION_USERS: "Пользователи",
  ACTION_HIDE_REVIEW: "Скрыть отзыв",
  ACTION_HIDE_QUESTION: "Скрыть вопрос",
  ACTION_CLOSE_USER: "Закрыть без блокировки",
  REPORTS_COUNT_LABEL: (count: number) => `Жалоб: ${count}`,
  REPORT_ITEM_META: (userName: string, dateText: string) => `${userName} · ${dateText}`,
  STAFF_NOTE_LABEL: "Комментарий staff",
  STAFF_NOTE_PLACEHOLDER: "Обязательный комментарий…",
  ACTION_DISMISS: "Отклонить жалобы",
  ACTION_HIDE: "Скрыть товар",
  ACTION_REJECT: "Отклонить товар",
  ACTION_PENDING: "Сохраняем…",
  OPEN_PRODUCT: "Открыть товар",
  OPEN_SELLER: "Продавец",
  OPEN_REPORTER: "Жалобщик",
} as const;

export const DATA_CONFIRMATION_PAGE_UI = {
  LOADING: "Загрузка заявок…",
  EMPTY: "Нет заявок на рассмотрении.",
  SUBMITTED_LABEL: "Подана",
  OPEN_APPLICANT: "Профиль заявителя",
  PASSPORT_SECTION: "Паспортные данные",
  PASSPORT_SELFIE_SECTION: "Фото с паспортом в руках",
  PASSPORT_SELFIE_MISSING: "Фото не приложено",
  PASSPORT_SELFIE_LOAD_ERROR: "Не удалось загрузить фото",
  PASSPORT_SELFIE_OPEN: "Открыть фото в полном размере",
  STAFF_NOTE_LABEL: "Комментарий при отклонении",
  STAFF_NOTE_PLACEHOLDER: "Не меньше 3 слов…",
  STAFF_NOTE_MIN_WORDS: 3,
  ACTION_APPROVE: "Подтвердить",
  ACTION_REJECT: "Отклонить",
  ACTION_PENDING: "Сохраняем…",
} as const;

export const RAFFLES_STAFF_PAGE_UI = {
  TITLE: "Розыгрыши",
  QUEUE_TITLE: "Заявки на модерацию",
  LOADING: "Загрузка…",
  EMPTY: "Нет заявок на розыгрыш.",
  APPROVE: "Одобрить",
  REJECT: "Отклонить",
  EDIT: "Изменить",
  DELETE: "Удалить",
  PENDING: "Сохраняем…",
  ROW_SELLER: "Продавец",
  ROW_TARGET: "Цель",
} as const;

export const PRODUCT_PROMOTIONS_STAFF_PAGE_UI = {
  TITLE: "Продвижение товаров",
  EMPTY: "Нет заявок на продвижение.",
  LOADING: "Загрузка…",
  APPROVE: "Одобрить",
  REJECT: "Отклонить",
  PENDING: "Сохраняем…",
  ROW_PRODUCT: "Товар",
  ROW_TARIFF: "Пакет",
  ROW_PRICE: "Тариф (₽)",
  ROW_POINTS: "Оплата баллами",
  ROW_PAYMENT: "Способ оплаты",
  PAYMENT_RUB: "Рубли",
  PAYMENT_POINTS: "Баллы",
} as const;

export const ADMIN_ORDERS_PAGE_UI = {
  TITLE: "Все заказы",
  COUNT: (count: number) => `${count} заказов`,
  LOADING: "Загрузка заказов…",
  EMPTY: "Заказов пока нет.",
  EMPTY_BY_FILTER: "По выбранному статусу заказов нет.",
  STATUS_FILTER_LABEL: "Фильтр по статусу",
  STATUS_FILTER_ALL: "Все статусы",
  STATUS_CHANGE_LABEL: "Сменить статус",
  STATUS_CHANGE_PENDING: "Сохраняем…",
  FETCH_FALLBACK: "Не удалось загрузить заказы",
  PAGE_LIMIT: 20,
} as const;

export const ADMIN_PANEL_UI = {
  LOADING: "Загрузка…",
  REFRESH: "Обновить",
  SHOW_CREATE: "+ Добавить",
  HIDE_CREATE: "Скрыть форму",
  SEARCH_CLEAR: "Очистить поиск",
  SEARCH_PENDING: "Поиск…",
  COUNT: (count: number) => `${count} записей`,
  COUNT_FILTERED: (shown: number, total: number) => `${shown} из ${total}`,
} as const;

export const SEARCH_SYNONYMS_ADMIN_PAGE_UI = {
  TITLE: "Синонимы поиска",
  HINT: "Токен в запросе расширяет выдачу по legacy-категориям. Изменения в каталоге — сразу после сохранения.",
  LOADING: "Загрузка…",
  EMPTY: "Синонимов нет",
  EMPTY_FILTER: "Ничего не найдено",
  LOAD_ERROR: "Не удалось загрузить синонимы",
  SAVE_ERROR: "Не удалось сохранить",
  DELETE_ERROR: "Не удалось удалить",
  SEARCH_PLACEHOLDER: "Токен или категория…",
  CREATE_HEADING: "Новый синоним",
  LABEL_TOKEN: "Токен запроса",
  LABEL_CATEGORIES: "Категории",
  CATEGORIES_HINT: "Выберите одну или несколько",
  CREATE_BUTTON: "Добавить",
  EDIT_BUTTON: "Изменить",
  SAVE_BUTTON: "Сохранить",
  CANCEL_BUTTON: "Отмена",
  DELETE_BUTTON: "Удалить",
  DELETE_CONFIRM: "Удалить синоним?",
} as const;

export const CATEGORY_TREE_ADMIN_PAGE_UI = {
  TITLE: "Дерево категорий",
  HINT: "Корневые категории — плитки на главной каталога. Подкатегории — визард при размещении товара.",
  LOADING: "Загрузка…",
  EMPTY: "Категорий нет — миграция дерева или новый узел",
  EMPTY_FILTER: "Ничего не найдено",
  LOAD_ERROR: "Не удалось загрузить категории",
  SAVE_ERROR: "Не удалось сохранить",
  DELETE_ERROR: "Не удалось удалить",
  SEARCH_PLACEHOLDER: "Название, slug, ключевые слова…",
  CREATE_HEADING: "Новая категория",
  LABEL_SLUG: "Slug",
  SLUG_HINT: "Только a–z, 0–9 и дефис. Пример: electronics-headphones. Не кириллица.",
  SLUG_INVALID: "Slug: только латиница, цифры и дефис (минимум 2 символа)",
  LABEL_NAME: "Название (RU)",
  LABEL_PARENT: "Родитель",
  PARENT_ROOT: "Корень",
  LABEL_LEAF: "Конечная (лист)",
  LABEL_KEYWORDS: "Ключевые слова поиска",
  KEYWORDS_PLACEHOLDER: "телефон, смартфон",
  LABEL_LEGACY: "Legacy productCategory",
  LEGACY_NONE: "—",
  CREATE_BUTTON: "Создать",
  EDIT_BUTTON: "Изменить",
  SAVE_BUTTON: "Сохранить",
  CANCEL_BUTTON: "Отмена",
  DELETE_BUTTON: "Удалить",
  DELETE_CONFIRM:
    "Удалить категорию вместе со всеми подкатегориями? В ветке не должно быть товаров.",
  DELETE_REASSIGN_CONFIRM: (message: string, targetLabel: string) =>
    `${message}\n\nПереназначить товары на «${targetLabel}» и удалить?`,
  DELETE_DETACH_CONFIRM: (message: string, legacyLabel: string) =>
    `${message}\n\nОтвязать товары от подкатегории (останется «${legacyLabel}») и удалить?`,
  LEAF_BADGE: "Лист",
  BRANCH_BADGE: "Ветка",
} as const;

export const APP_INTRO_ADMIN_PAGE_UI = {
  TITLE: "Intro-ролик",
  HINT: "Заставка при первом заходе на сайт. Без своего видео используется файл /intro/intro.mp4 из репозитория.",
  LOADING: "Загрузка настроек…",
  LOAD_ERROR: "Не удалось загрузить настройки intro",
  SAVE: "Сохранить",
  SAVING: "Сохранение…",
  SAVE_SUCCESS: "Сохранено",
  SAVE_ERROR: "Не удалось сохранить настройки intro",
  WATCH_AFTER_SAVE: "Посмотреть intro",
  PREVIEW: "Предпросмотр",
  SECTION_MEDIA: "Видео и постер",
  SECTION_FALLBACK: "Заглушка при ошибке видео",
  SECTION_TIMING: "Тайминги",
  SECTION_PRIORITY: "Приоритет показа",
  LABEL_VIDEO: "Видео",
  HINT_VIDEO:
    "MP4, WebM, MOV или HEVC — сервер конвертирует в MP4. Пустое поле — дефолтный /intro/intro.mp4",
  LABEL_POSTER: "Постер",
  LABEL_FALLBACK_TITLE: "Заголовок заглушки",
  LABEL_FALLBACK_HINT: "Подзаголовок заглушки",
  LABEL_MIN_MS: "Минимум показа, мс",
  LABEL_MAX_MS: "Максимум показа, мс",
  LABEL_FADE_MS: "Fade-out, мс",
  LABEL_PRIORITIZE_PLATFORM_INTRO: "Показывать intro платформы вместо рекламы",
  HINT_PRIORITIZE_PLATFORM_INTRO:
    "Если включено — платформенный intro имеет приоритет, оплаченные кампании ставятся на паузу.",
  ERROR_FALLBACK_TITLE_REQUIRED: "Укажите заголовок заглушки",
  ERROR_FALLBACK_TITLE_TOO_LONG: "Заголовок заглушки слишком длинный",
  ERROR_FALLBACK_HINT_REQUIRED: "Укажите подзаголовок заглушки",
  ERROR_FALLBACK_HINT_TOO_LONG: "Подзаголовок заглушки слишком длинный",
  ERROR_MIN_MS: "Минимум показа вне допустимого диапазона",
  ERROR_MAX_MS: "Максимум показа вне допустимого диапазона",
  ERROR_MAX_LT_MIN: "Максимум не может быть меньше минимума",
  ERROR_FADE_MS: "Fade-out вне допустимого диапазона",
} as const;

export const PRODUCT_MANAGE_TOGGLE_DISPLAY_ADMIN_PAGE_UI = {
  TITLE: "Кнопки управления товаром",
  HINT: "Фон фиксирован по типу кнопки. Можно загрузить иллюстрацию справа.",
  LOADING: "Загрузка…",
  LOAD_ERROR: "Не удалось загрузить оформление кнопок",
} as const;

export const PRODUCT_MANAGE_TOGGLE_DISPLAY_ADMIN_UI = {
  LABEL_IMAGE: "Иллюстрация справа",
  SAVE: "Сохранить",
  SAVING: "Сохранение…",
  SAVED: "Сохранено",
  SAVE_ERROR: "Не удалось сохранить",
  RESET_IMAGE: "Сбросить картинку",
} as const;

/** Описания бейджей в деталях товара (CMS + sheet). */
export const PRODUCT_BADGE_EXPLAIN_UI = {
  CLOSE: "Понятно",
  CONTACT: "Связаться",
  CONTACT_PENDING: "Загрузка…",
  CONTACT_ERROR: "Не удалось показать номер",
  ARIA_DIALOG: "Описание бейджа",
  FALLBACK: {
    original:
      "Продавец отметил товар как оригинал. Это заявление продавца, а не проверка площадки.",
    raffle:
      "Товар участвует в розыгрыше продавца. Правила и приз смотрите в карточке розыгрыша на главной.",
    affiliate:
      "По этому товару доступна партнёрская комиссия. Процент указан на бейдже.",
    listing_origin_own:
      "Продавец указал, что продаёт собственную вещь, а не товар для перепродажи.",
    listing_origin_resale: "Продавец указал, что товар приобретён для перепродажи.",
    listing_origin_manufacturer:
      "Продавец указал, что является производителем этого товара.",
    listing_origin_unspecified: "Продавец не указал статус происхождения товара.",
    price_market_above: "По оценке продавца цена выше типичной рыночной стоимости.",
    price_market_at: "По оценке продавца цена соответствует рыночной стоимости.",
    price_market_below: "По оценке продавца цена ниже типичной рыночной стоимости.",
    discount: "На товар действует скидка относительно старой цены.",
    loyalty:
      "За покупку можно получить баллы лояльности. Баллы даёт продавец; получает подтверждённый покупатель.",
    auction:
      "Продавец принимает предложения цены по этому товару. Условия и ставки — во вкладке «Аукцион».",
    installment:
      "Товар можно купить в рассрочку у продавца. Условия и оформление — во вкладке «Рассрочка».",
    wholesale:
      "При покупке от указанного количества действует оптовая цена за единицу. Подробности — в блоке оптовой цены на этой странице.",
    rental:
      "Товар можно взять в аренду у продавца. Цена и единица (сутки или час) задаются продавцом. Условия выдачи и возврата уточняйте у продавца.",
    promo:
      "Продавец задал промокоды на этот товар. Введите код в блоке «Промокод», чтобы получить скидку в процентах.",
    near_distance:
      "Примерное расстояние до пункта самовывоза продавца относительно вашего местоположения. Точность зависит от геолокации.",
    profile_address:
      "Укажите адрес в профиле — так проще находить товары рядом и оформлять доставку.",
  },
} as const;

export const ADDRESS_PROMPT_UI = {
  TITLE: "Добавьте адрес",
  CTA: "Указать адрес",
} as const;

export const SITE_HEADER_BANNER_ADMIN_PAGE_UI = {
  TITLE: "Картинки",
  HINT: "Карусель под строкой поиска на главном каталоге. Только изображение и alt-текст.",
  LOADING: "Загрузка настроек…",
  LOAD_ERROR: "Не удалось загрузить настройки баннера",
  SAVE_ERROR: "Не удалось сохранить настройки баннера",
  SAVE_SUCCESS: "Сохранено",
  SAVE: "Сохранить",
  SAVING: "Сохранение…",
  TABS_ARIA: "Разделы баннера шапки",
  TAB_SLIDES: "Слайды",
  TAB_BUTTONS: "Кнопки",
  TAB_GUEST: "Профиль гостя",
  SECTION_GLOBAL: "Общие настройки",
  SECTION_ITEMS: "Слайды",
  LABEL_ENABLED: "Показывать баннеры на главной",
  LABEL_GUEST_PROFILE_LOGIN_MENU_BANNER_IMAGE: "Картинка меню профиля (вход)",
  HINT_GUEST_PROFILE:
    "Показывается гостю на экране профиля над кнопками входа и регистрации.",
  LABEL_ITEM_ENABLED: "Слайд включён",
  LABEL_IMAGE: "Изображение",
  HINT_IMAGE: "Рекомендуемая высота ~120px, ширина на всю шапку",
  LABEL_IMAGE_ALT: "Alt-текст",
  LABEL_LINK_PATH: "Внутренний путь",
  LINK_PATH_PLACEHOLDER: "/product/…",
  HINT_LINK_PATH: "Путь внутри сайта, начинается с /. Пусто — без перехода.",
  LABEL_BACKGROUND_COLOR: "Цвет фона",
  ADD_ITEM: "Добавить слайд",
  REMOVE_ITEM: "Удалить слайд",
  EMPTY_ITEMS: "Слайдов пока нет.",
  ITEM_TITLE: (index: number) => `Слайд ${index}`,
  SECTION_PREVIEW: "Превью",
  HINT_PREVIEW: "Как карусель выглядит на главной при текущих настройках.",
  PREVIEW_EMPTY: "Включите баннер и добавьте изображения, чтобы увидеть превью.",
  SELECT_SLIDE_HINT: "Выберите слайд для редактирования.",
  NO_SLIDE_SELECTED: "Слайд не выбран.",
  ITEM_DISABLED_BADGE: "выкл.",
  CLEAR_COLOR: "Сбросить цвет",
} as const;

export const THEME_SETTINGS_UI = {
  LABEL: "Тема оформления",
  SYSTEM: "Системная",
  LIGHT: "Светлая",
  DARK: "Тёмная",
  CUSTOM: "Пользовательский",
} as const;

export const POPULAR_PRODUCTS_ADMIN_PAGE_UI = {
  TITLE: "Популярные товары",
  HINT: "Списки с заголовком, регионом и productId. На главной подборка видна только в своём регионе; товары должны быть того же региона.",
  SEARCH_PLACEHOLDER: "Заголовок или productId…",
  LOADING: "Загрузка…",
  EMPTY: "Списков нет — создайте первый",
  LOAD_ERROR: "Не удалось загрузить списки",
  CREATE_ERROR: "Не удалось создать список",
  SAVE_ERROR: "Не удалось сохранить",
  DELETE_ERROR: "Не удалось удалить список",
  REORDER_ERROR: "Не удалось изменить порядок",
  ADD_ITEM_ERROR: "Не удалось добавить товар",
  REMOVE_ITEM_ERROR: "Не удалось удалить товар",
  CREATE_HEADING: "Новый список",
  LIST_TITLE_LABEL: "Заголовок на главной",
  LIST_REGION_LABEL: "Регион показа",
  REGION_REQUIRED: "Укажите регион",
  TITLE_REQUIRED: "Укажите заголовок",
  CREATE_LIST: "Создать список",
  SAVE_TITLE: "Сохранить",
  PRODUCT_ID_LABEL: "productId",
  PRODUCT_ID_PLACEHOLDER: "MongoDB ObjectId товара",
  PRODUCT_ID_REQUIRED: "Укажите productId",
  ADD_PRODUCT: "Добавить товар",
  REMOVE_PRODUCT: "Удалить",
  DELETE_LIST: "Удалить список",
  DELETE_LIST_CONFIRM: "Удалить список и все товары в нём?",
  CANCEL_BUTTON: "Отмена",
  EMPTY_LIST: "В списке пока нет товаров",
  MOVE_UP_ARIA: "Поднять список",
  MOVE_DOWN_ARIA: "Опустить список",
} as const;

export const POPULAR_CATEGORIES_ADMIN_PAGE_UI = {
  TAB_PRODUCTS: "Товары",
  TAB_CATEGORIES: "Категории",
  TITLE: "Подборки на главной",
  HINT: "Списки с заголовком, регионом и категориями (дерево или личные). На главной подборка видна только в своём регионе.",
  SEARCH_PLACEHOLDER: "Заголовок или refId…",
  LOADING: "Загрузка…",
  LOAD_ERROR: "Не удалось загрузить списки категорий",
  CREATE_ERROR: "Не удалось создать список",
  SAVE_ERROR: "Не удалось сохранить",
  DELETE_ERROR: "Не удалось удалить список",
  REORDER_ERROR: "Не удалось изменить порядок",
  ADD_ITEM_ERROR: "Не удалось добавить категорию",
  REMOVE_ITEM_ERROR: "Не удалось удалить категорию",
  EMPTY: "Списков нет — создайте первый",
  CREATE_HEADING: "Новый список",
  LIST_TITLE_LABEL: "Заголовок на главной",
  LIST_REGION_LABEL: "Регион показа",
  REGION_REQUIRED: "Укажите регион",
  TITLE_REQUIRED: "Укажите заголовок",
  CREATE_LIST: "Создать список",
  SAVE_TITLE: "Сохранить",
  CATEGORY_KIND_LABEL: "Тип категории",
  CATEGORY_KIND_TREE: "Из дерева",
  CATEGORY_KIND_PERSONAL: "Личная категория",
  CATEGORY_PICK_TREE: "Выбрать категорию из дерева",
  CATEGORY_PICK_PERSONAL: "Выбрать личную категорию",
  PERSONAL_CATEGORY_LABEL: "Личная категория",
  PERSONAL_CATEGORY_PLACEHOLDER: "Выберите категорию",
  PERSONAL_CATEGORY_LOADING: "Загрузка…",
  PERSONAL_CATEGORY_LOAD_ERROR: "Не удалось загрузить личные категории",
  PERSONAL_CATEGORY_EMPTY: "Нет активных личных категорий в этом регионе",
  PERSONAL_CATEGORY_SHEET_TITLE: "Личные категории",
  PERSONAL_CATEGORY_SHEET_CLOSE: "Закрыть",
  CATEGORY_REQUIRED: "Выберите категорию",
  ADD_CATEGORY: "Добавить категорию",
  REMOVE_CATEGORY: "Удалить",
  DELETE_LIST: "Удалить список",
  DELETE_LIST_CONFIRM: "Удалить список и все категории в нём?",
  CANCEL_BUTTON: "Отмена",
  EMPTY_LIST: "В списке пока нет категорий",
  MOVE_UP_ARIA: "Поднять список",
  MOVE_DOWN_ARIA: "Опустить список",
  ITEM_KIND_TREE: "Дерево",
  ITEM_KIND_PERSONAL: "Личная",
  PREVIEW_LOADING: "Загрузка категории…",
  PREVIEW_NAME_LABEL: "Категория",
  PREVIEW_REGION_LABEL: "Регион",
  PREVIEW_NOT_VISIBLE: "Категория недоступна в каталоге — добавить нельзя",
  PREVIEW_OK: "Можно добавить в эту подборку",
} as const;

/**
 * Тексты пустого каталога — по одному на причину, как в вебе
 * (`HomeCatalogGrid`). Общее «Товаров пока нет» на включённый фильтр
 * не объясняет продавцу, что виноват фильтр, а не поломка.
 */
export const CATALOG_EMPTY_MESSAGE: Record<CatalogEmptyReason, string> = {
  productId: "Товар не найден",
  query: "По вашему запросу ничего не найдено.",
  near: "Нет товаров рядом с вашим адресом.",
  sale: "Нет товаров в распродаже от 35%.",
  rental: "Нет товаров в прокате и аренде.",
  affiliate: "Нет товаров с партнёрской программой.",
  wholesale: "Нет товаров с оптовой ценой.",
  original: "Нет оригинальных товаров.",
  installment: "Нет товаров с рассрочкой с текущими фильтрами.",
  following: "Нет товаров от ваших подписок с текущими фильтрами.",
  mineByModerationStatus: "Нет товаров с выбранным статусом.",
  mineFiltered: "У вас нет товаров в каталоге с текущими фильтрами.",
  mine: "У вас пока нет товаров в каталоге.",
  category: "В выбранной категории товаров нет.",
  generic: "Товаров пока нет.",
};

export const CATALOG_LOAD_MORE_UI = {
  FAIL: "Не удалось подгрузить ещё товары",
  RETRY: "Повторить",
  LOADING: "Подгружаем…",
} as const;

/** Заявка на осмотр или услугу из объявления (паритет web `copy/deal-requests.js`). */
export const PRODUCT_DEAL_ACTIONS_UI = {
  REQUEST_BUTTON: {
    viewing: "Записаться на осмотр",
    service: "Оставить заявку",
  } as Record<string, string>,
  // Нижняя панель: длинные подписи не помещаются рядом с трубкой.
  REQUEST_BUTTON_SHORT: {
    viewing: "Записаться",
    service: "Оставить заявку",
  } as Record<string, string>,
  SHOW_PHONE: "Показать телефон",
  PHONE_LOADING: "Загружаем…",
  PHONE_MISSING: "Продавец не указал телефон — оставьте заявку",
  PHONE_CALL_ARIA: (phone: string) => `Позвонить продавцу: ${phone}`,
  PHONE_FALLBACK_ERROR: "Не удалось показать телефон",
  FORM_TITLE: {
    viewing: "Когда вам удобно посмотреть?",
    service: "Когда нужна услуга?",
  } as Record<string, string>,
  FIELD_DATE: "Дата",
  FIELD_CLOCK: "Время",
  FIELD_HOUR_ARIA: (hour: string) => `${hour} часов`,
  FIELD_MINUTE_ARIA: (minute: string) => `${minute} минут`,
  DAY_TODAY: "Сегодня",
  DAY_TOMORROW: "Завтра",
  FIELD_ADDRESS: "Адрес, если исполнитель приезжает к вам",
  FIELD_ADDRESS_PLACEHOLDER: "Город, улица, дом",
  FIELD_COMMENT: "Комментарий",
  FIELD_COMMENT_PLACEHOLDER: {
    viewing: "Например: приеду с мастером, нужен час",
    service: "Опишите задачу: что нужно сделать",
  } as Record<string, string>,
  SUBMITTING: "Отправляем…",
  CANCEL: "Отмена",
  CLOSE: "Закрыть",
  SUBMIT_BY_KIND: {
    viewing: "Записаться",
    service: "Отправить заявку",
  } as Record<string, string>,
  TIME_REQUIRED: "Укажите дату и время",
  TIME_IN_PAST: "Выберите время в будущем",
  SUBMIT_FALLBACK_ERROR: "Не удалось отправить заявку",
  SENT_TITLE: "Заявка отправлена",
  SENT_HINT: "Продавец ответит в течение суток — мы пришлём уведомление.",
  OPEN_REQUESTS: "Мои заявки",
} as const;

/** Условия услуги на шаге «Цена» (паритет web `PRODUCT_DEAL_TERMS_UI`). */
export const PRODUCT_DEAL_TERMS_UI = {
  SECTION_TITLE: { service: "Условия услуги" } as const,
  PRICE_MODE_LABEL: "Как показать цену",
  PRICE_UNIT_LABEL: "За что цена",
  PRICE_NEGOTIABLE_HINT:
    "Покупатель увидит «Договорная». Число из поля цены никому не показывается — итог вы назовёте, принимая заявку.",
  LOCATIONS_LABEL: "Где оказываете услугу",
} as const;

/** Раздел «Заявки» в профиле (паритет web `DEAL_REQUESTS_PAGE_UI`). */
export const DEAL_REQUESTS_PAGE_UI = {
  TITLE: "Заявки",
  LEAD: "Осмотры и услуги — сделки, которые не идут через корзину. Оплата — напрямую продавцу.",
  TABS_ARIA: "Чьи заявки показать",
  TAB_BUYER: "Мои заявки",
  TAB_SELLER: "Мне прислали",
  LOADING: "Загружаем заявки…",
  LOAD_FALLBACK_ERROR: "Не удалось загрузить заявки",
  RETRY: "Повторить",
  EMPTY_BUYER:
    "Вы ещё не оставляли заявок. Запишитесь на осмотр или закажите услугу прямо из объявления.",
  EMPTY_SELLER:
    "Заявок пока нет. Они появятся, когда покупатель запишется на осмотр или услугу.",
  LOAD_MORE: "Показать ещё",
  KIND: { viewing: "Осмотр", service: "Услуга" } as Record<string, string>,
  ROLE_COUNTERPARTY: { buyer: "Продавец", seller: "Покупатель" } as Record<
    string,
    string
  >,
  LABEL_PREFERRED: "Удобное время",
  LABEL_AGREED: "Договорились на",
  LABEL_PRICE: "Цена исполнителя",
  LABEL_ADDRESS: "Адрес",
  LABEL_COMMENT: "Комментарий",
  LABEL_DECLINE_REASON: "Причина",
  LABEL_PHONE: "Телефон",
  PHONE_LOCKED: "откроется после принятия заявки",
  PHONE_MISSING: "не указан",
  EXPIRES: (time: string) => `Ответьте до ${time}, иначе заявка закроется`,
  EXPIRES_BUYER: (time: string) => `Продавец ответит до ${time}`,
  OPEN_PRODUCT: "Открыть объявление",
  LEAVE_REVIEW: "Оставить отзыв",
  ACTION: {
    accept: "Принять",
    decline: "Отклонить",
    cancel: "Отменить заявку",
    confirm: "Подтвердить выполнение",
    completed: { viewing: "Сделка состоялась", service: "Услуга выполнена" },
    no_deal: "Не договорились",
    no_show: "Встреча не состоялась",
  } as Record<string, string | Record<string, string>>,
  ACCEPT_TITLE: "Подтвердите время",
  ACCEPT_TIME: "Время встречи",
  ACCEPT_PRICE: "Итоговая цена, ₽",
  ACCEPT_PRICE_REQUIRED: "Назовите итоговую цену услуги",
  ACCEPT_TIME_IN_PAST: "Выберите время в будущем",
  ACCEPT_SUBMIT: "Принять заявку",
  DECLINE_TITLE: "Почему отклоняете?",
  DECLINE_REASON_PLACEHOLDER: "Необязательно: например, уже продано",
  DECLINE_SUBMIT: "Отклонить заявку",
  FORM_CANCEL: "Назад",
  COMPLETED_VIEWING_HINT:
    "После «Сделка состоялась» объявление уйдёт с витрины, а остальные заявки на него закроются.",
  ACTION_FALLBACK_ERROR: "Не удалось выполнить действие",
} as const;

/** QR-код витрины продавца (паритет web `copy/seller-qr.js`). */
export const SELLER_QR_UI = {
  BUTTON_ARIA: "QR-код витрины",
  TITLE: "QR-код витрины",
  CLOSE: "Закрыть",
  // В приложении картинку не сохранить (нужен нативный модуль) — подсказка честная.
  HINT: "Покупатель наводит камеру телефона на код и попадает на вашу витрину. Покажите код с экрана или отправьте ссылку.",
  HINT_VISITOR:
    "Наведите камеру телефона на код — откроется эта витрина. Код можно показать с экрана или отправить ссылкой.",
  SHARE_MESSAGE: (sellerName: string, url: string) =>
    sellerName ? `Витрина ${sellerName} в Gitorg: ${url}` : url,
  CARD_CAPTION: "Наведите камеру — откроется витрина",
  BRAND: "Gitorg",
  QR_ALT: "QR-код со ссылкой на витрину",
  SHARE: "Поделиться",
  SHARE_ERROR: "Не удалось открыть «Поделиться». Попробуйте ещё раз.",
  STATS_TITLE: "Переходы по коду",
  STATS_LOADING: "Считаем переходы…",
  STATS_FALLBACK: "Не удалось загрузить переходы по QR-коду",
  STATS_EMPTY: "По коду пока никто не переходил.",
  STATS_TOTAL: (total: number) =>
    `${total} ${pluralizeRu(total, ["переход", "перехода", "переходов"])} за всё время`,
  STATS_RECENT: (recent: number, days: number) => `${recent} за последние ${days} дней`,
  STATS_NOTE: "Один человек считается не чаще раза в день. Ваши заходы не считаются.",
} as const;

/** Окно «Соцсети и сайт» на витрине (паритет web `copy/seller-social.js`). */
export const SELLER_SOCIAL_LINKS_UI = {
  BUTTON_ARIA: "Соцсети и сайт продавца",
  TITLE: "Соцсети и сайт",
  CLOSE: "Закрыть",
  OPEN_ARIA: (label: string) => `Открыть ${label}`,
  OPEN_ERROR: "Не удалось открыть ссылку",
  ADD_TITLE: "Ещё не добавлено",
  ADD_HINT:
    "Нажмите — откроется редактирование профиля. Покупатели увидят ссылку на вашей витрине.",
  ADD_ROW_HINT: "Добавить в профиле",
  ADD_ARIA: (label: string) => `Добавить ${label} в редактировании профиля`,
} as const;

/** Раздел «Безопасная сделка» (паритет web `copy/safe-deal.js`). */
export const SAFE_DEAL_UI = {
  TITLE: "Безопасная сделка",
  INTRO:
    "Покупатель платит на площадке, деньги ждут, и продавец получает их после доставки. У подключённых продавцов на товарах появляется значок «Безопасная сделка».",
  WHY_HEADING: "Зачем это продавцу",
  WHY_ITEMS: [
    "Покупатель не боится платить вперёд — заказов больше.",
    "Деньги за заказ зарезервированы: покупатель не передумает по дороге.",
    "Спор решает площадка, пока деньги ещё заморожены.",
  ],
  LEGAL_NOTE:
    "Подключение доступно только ИП и ООО: выплаты обычным физлицам площадка не делает. Наличные и переводы напрямую остаются как раньше — без значка и без гарантии.",
  STATUS_NONE: "Не подключена",
  STATUS_PENDING: "На проверке",
  STATUS_APPROVED: "Подключена",
  STATUS_REJECTED: "Отклонена",
  APPROVED_HINT:
    "Безопасная сделка подключена. Чтобы сменить ИНН или форму, напишите в поддержку.",
  PENDING_HINT: "Заявка на проверке — обычно это занимает один рабочий день.",
  REJECTION_REASON: "Причина отказа",
  FIELD_LEGAL_FORM: "Форма",
  FIELD_INN: "ИНН",
  LEGAL_FORM_ARIA: "Правовая форма продавца",
  HINT_INN_IP: "12 цифр — ИНН физического лица, как в свидетельстве ИП.",
  HINT_INN_OOO: "10 цифр — ИНН организации, как в выписке ЕГРЮЛ.",
  HINT_INN_EMPTY: "Сначала выберите форму — от неё зависит длина ИНН.",
  INN_PLACEHOLDER_IP: "500100732259",
  INN_PLACEHOLDER_OOO: "2368017598",
  SUBMIT: "Отправить заявку",
  RESUBMIT: "Отправить заново",
  SUBMITTING: "Отправляем…",
  LOADING: "Загружаем…",
  ERROR_GENERIC: "Не удалось выполнить действие",
  LOGIN_HINT: "Войдите, чтобы подключить безопасную сделку.",
  PRIVACY_NOTE:
    "ИНН виден только вам и модератору — на витрине показывается лишь значок «Безопасная сделка».",
} as const;

/** Раздел профиля: адрес, доставка и оплата сразу для всех товаров продавца. */
export const SELLER_COMMERCE_DEFAULTS_UI = {
  TITLE: "Доставка и оплата",
  INTRO:
    "Настройки применяются ко всем товарам, которые следуют профилю. Переехали или сменили службу — правите здесь один раз, а не тысячу карточек.",
  LOADING: "Загрузка…",
  ERROR_GENERIC: "Не удалось сохранить настройки. Попробуйте ещё раз.",
  LOGIN_HINT: "Войдите, чтобы настроить доставку и оплату.",

  SECTION_PAYOUT: "Реквизиты для перевода",
  PAYOUT_HINT:
    "Номер карты или телефон для СБП. Покупатель увидит их, только когда его заказ уже везёт курьер и платить надо переводом. Платформа деньги не принимает — перевод идёт напрямую вам.",
  PAYOUT_PLACEHOLDER: "2200 1234 5678 9010 или +7 900 000-00-00",
  SECTION_FULFILLMENT: "Откуда и как отправляете",
  SECTION_DELIVERY_ZONE: "Куда доставляете",
  OUTSIDE_REGION_LABEL: "Доставлять в другие регионы",
  OUTSIDE_REGION_HINT:
    "Выключите, и заказать доставку смогут только покупатели из региона вашего товара. Остальные увидят товар, но получить его смогут только самовывозом. На СДЭК и Яндекс Доставку настройка не действует.",
  SECTION_TARIFF: "Сколько стоит ваша доставка",
  TARIFF_ONLY_OWN_HINT:
    "Тариф действует, только когда вы везёте сами. У курьеров Gitorg сумму называет покупатель, у службы доставки — сама служба.",
  TARIFF_FREE: "Доставка бесплатная",
  TARIFF_PAID: "Доставка платная",
  TARIFF_BASE_FEE_LABEL: "Цена за вызов, ₽",
  TARIFF_BASE_FEE_HINT: "Берётся всегда, сколько бы ни было километров.",
  TARIFF_PER_KM_LABEL: "Цена за километр, ₽",
  TARIFF_PER_KM_HINT:
    "Считается по прямой от точки продажи до адреса покупателя, неполный километр — как целый. Оставьте 0, если километраж не нужен.",
  TARIFF_FREE_FROM_LABEL: "Бесплатно от суммы заказа, ₽",
  TARIFF_FREE_FROM_HINT:
    "0 — порога нет. Сравнивается со стоимостью товаров, без самой доставки.",
  TARIFF_EMPTY_ERROR:
    "Укажите цену за вызов или цену за километр — иначе доставка бесплатная",
  SECTION_TAB_MAIN: "Основной",
  SECTION_TABS_ARIA: "Разделы: основные настройки и подключение служб",
  SECTION_PAYMENT: "Как принимаете оплату",
  PAYMENT_HINT:
    "Покупатель увидит на оформлении только выбранные способы. Снять все нельзя — иначе заказ не оформить.",
  PAYMENT_REQUIRED: "Оставьте хотя бы один способ оплаты",
  PAYMENT_PAYOUT_HINT:
    "Для перевода при получении нужны реквизиты в блоке выше — без них способ не сработает.",
  PAYMENT_PREPAID_HINT:
    "Предоплата картой доступна только товарам площадки: деньги проходят через неё.",

  SAVE: "Сохранить",
  SAVING: "Сохраняем…",
  SAVED: "Настройки сохранены",
  SAVED_WITH_SYNC: (count: number) =>
    `Настройки сохранены, обновлено товаров: ${count}`,
  FOLLOWING_COUNT: (count: number) =>
    count === 0
      ? "Пока ни один товар не следует профилю."
      : `Профилю следуют товаров: ${count}. Сохранение изменит их все.`,
  NOT_CONFIGURED_HINT:
    "Настройки ещё не заданы. Пока их нет, каждый товар просит адрес отдельно.",
} as const;

/** Переключатель «как в профиле / свои настройки» в форме товара. */
export const PRODUCT_FULFILLMENT_SOURCE_UI = {
  LEGEND: "Адрес и доставка",
  LEGEND_ADDRESS_ONLY: "Адрес",
  PROFILE_HINT_ADDRESS_ONLY:
    "Адрес берётся из профиля. Поменяете там — изменится и здесь.",
  OPTION_PROFILE: "Как в профиле",
  OPTION_CUSTOM: "Задать для этого товара",
  PROFILE_HINT:
    "Товар берёт адрес и службу доставки из профиля. Поменяете там — изменится и здесь.",
  CUSTOM_HINT: "Товар живёт своими настройками: изменения в профиле его не затронут.",
  PROFILE_MISSING:
    "В профиле пока нет настроек доставки — заполните их в разделе «Доставка и оплата» или задайте адрес для этого товара.",
  PROFILE_LINK: "Открыть настройки профиля",
  SUMMARY_PICKUP_ON: "Самовывоз доступен",
  SUMMARY_PICKUP_OFF: "Только доставка",
  SUMMARY_NO_DELIVERY: "Доставки нет",
  REVIEW_PROFILE: "Как в профиле",
} as const;

/** Подключение СДЭК в настройках продавца. */
export const CDEK_CONNECTION_UI = {
  TITLE: "Доставка СДЭК",
  SUBTITLE:
    "Отправления идут по вашему договору со СДЭК и оплачиваются с него же. Площадка ключи не видит и за отправки не платит.",
  HOW_TO: "Где взять: кабинет СДЭК → «Интеграция» → создать ключ.",
  HOW_TO_LINK: "https://lk.cdek.ru/integration",
  ACCOUNT_LABEL: "Account (логин интеграции)",
  SECURE_LABEL: "Secure password (секретный ключ)",
  ENVIRONMENT_LABEL: "Контур",
  ENVIRONMENT_TEST: "Тестовый — отправления не создаются по-настоящему",
  ENVIRONMENT_PROD: "Боевой — реальные отправления и деньги",
  SUBMIT: "Подключить СДЭК",
  SUBMIT_PENDING: "Проверяем ключи…",
  DISCONNECT: "Отключить",
  DISCONNECT_PENDING: "Отключаем…",
  CONNECTED: "СДЭК подключён",
  NOT_CONNECTED: "СДЭК не подключён",
  CHECKED_AT: "Ключи проверены",
  SECURE_HINT:
    "Ключ хранится зашифрованным: ни в списке заказов, ни в ответах сайта он не появляется.",
  REPLACE_HINT: "Чтобы заменить ключ, введите новую пару и сохраните.",
  TOGGLE_LABEL: "Продавать через СДЭК",
  TOGGLE_ON_HINT: "Покупатели видят СДЭК среди служб доставки ваших товаров",
  TOGGLE_OFF_HINT:
    "СДЭК скрыт от покупателей. Уже оформленные заказы это не затрагивает",
} as const;

/** Подключение Яндекс Доставки в настройках продавца. */
export const YANDEX_DELIVERY_CONNECTION_UI = {
  TITLE: "Яндекс Доставка",
  SUBTITLE:
    "Доставка в пункты выдачи Яндекса по вашему договору с Яндекс Доставкой. Площадка токен не видит и за отправки не платит.",
  HOW_TO_STEPS: [
    "Зарегистрируйте компанию или ИП на dostavka.yandex.ru.",
    "В кабинете: «Компания» → «Добавить способ оплаты» → расчётный счёт, примите оферту.",
    "Скопируйте «Токен для API» из профиля компании и вставьте ниже.",
  ],
  HOW_TO_LINK: "https://dostavka.yandex.ru/account/profile",
  HOW_TO_LINK_LABEL: "Открыть кабинет Яндекс Доставки",
  TOKEN_LABEL: "Токен для API",
  ENVIRONMENT_LABEL: "Контур",
  ENVIRONMENT_PROD: "Боевой — реальные отправления",
  ENVIRONMENT_TEST: "Тестовый — только Москва, заказы не настоящие",
  SUBMIT: "Подключить Яндекс Доставку",
  SUBMIT_PENDING: "Проверяем токен…",
  DISCONNECT: "Отключить",
  DISCONNECT_PENDING: "Отключаем…",
  CONNECTED: "Подключена",
  NOT_CONNECTED: "Не подключена",
  TOKEN_MASKED_LABEL: "Токен",
  CHECKED_AT: "Токен проверен",
  SECURE_HINT:
    "Токен хранится зашифрованным: ни в заказах, ни в ответах сайта он не появляется.",
  REPLACE_HINT: "Чтобы заменить токен, вставьте новый и сохраните.",
  TOGGLE_LABEL: "Продавать через Яндекс Доставку",
  TOGGLE_ON_HINT: "Покупатели видят Яндекс Доставку среди служб доставки ваших товаров",
  TOGGLE_OFF_HINT: "Яндекс Доставка скрыта от покупателей",
  DROPOFF_TITLE: "Куда вы сдаёте посылки",
  DROPOFF_HINT:
    "Яндекс принимает отправления только в своих пунктах: выберите тот, куда будете относить коробки. Цену доставки Яндекс считает от него.",
  DROPOFF_MISSING: "Пункт не выбран — покупатели пока не видят Яндекс Доставку",
  DROPOFF_CURRENT: "Сейчас",
  DROPOFF_CITY_LABEL: "Город",
  DROPOFF_CITY_PLACEHOLDER: "Например, Грозный",
  DROPOFF_FIND: "Найти пункты",
  DROPOFF_FIND_PENDING: "Ищем…",
  DROPOFF_POINT_LABEL: "Пункт приёма",
  DROPOFF_EMPTY: "В этом городе нет пунктов Яндекса, принимающих отправления",
  DROPOFF_SAVE: "Сохранить пункт",
  DROPOFF_SAVE_PENDING: "Сохраняем…",
} as const;

export const ONEC_INTEGRATION_PAGE_UI = {
  TITLE: "Интеграция с 1С",
  LEAD: "Товары, цены и остатки приходят из 1С, а заказы клиентов уходят обратно как «Заказ покупателя».",
  AUTH_REQUIRED: "Войдите, чтобы настроить интеграцию с 1С",
  LOGIN_BUTTON: "Войти",
  CHANNEL_TITLE: "Как обмениваемся",
  CHANNEL_COMMERCEML: "1С сама шлёт на сайт (CommerceML)",
  CHANNEL_COMMERCEML_HINT:
    "Штатный «Обмен с сайтом» в УТ 11, Рознице и Бухгалтерии — настраивается галочками, без доработки конфигурации. Рекомендуемый способ.",
  CHANNEL_PULL: "Сайт сам ходит в 1С (HTTP-сервис)",
  CHANNEL_PULL_HINT:
    "Нужен HTTP-сервис в вашей конфигурации и его публикация наружу. Подойдёт, если сервис уже написан.",
  LABEL_ENABLED: "Обмен включён",
  LABEL_BASE_URL: "URL HTTP-сервиса 1С",
  PLACEHOLDER_BASE_URL: "https://ваш-сервер/onec-api",
  LABEL_API_KEY: "API-ключ",
  PLACEHOLDER_API_KEY: "Вставьте ключ (сохраняется в зашифрованном виде)",
  HINT_API_KEY_SET: "Ключ сохранён:",
  HINT_LEAVE_KEY: "Оставьте поле пустым, чтобы не менять сохранённый ключ.",
  ACCESS_TITLE: "Доступы для 1С",
  ACCESS_HINT:
    "Вставьте эти три значения в узел обмена 1С: Администрирование → Синхронизация данных → Обмен с сайтом.",
  LABEL_ENDPOINT: "Адрес обмена",
  LABEL_LOGIN: "Логин",
  LABEL_PASSWORD: "Пароль",
  GENERATE_CREDENTIALS: "Сгенерировать логин и пароль",
  REGENERATE_CREDENTIALS: "Перевыпустить пароль",
  GENERATE_PENDING: "Генерируем…",
  PASSWORD_ONCE:
    "Пароль показан один раз — скопируйте его сейчас. Потом останется только перевыпустить.",
  NO_CREDENTIALS: "Доступы ещё не выданы",
  COPY: "Копировать",
  COPIED: "Скопировано",
  FILTERS_TITLE: "Что выгружать на витрину",
  PRICE_TYPES_LABEL: "Типы цен",
  PRICE_TYPES_EMPTY:
    "Типы цен появятся после первой выгрузки из 1С. Пока берём первую цену из файла.",
  WAREHOUSES_LABEL: "Склады",
  WAREHOUSES_EMPTY:
    "Склады появятся после первой выгрузки. Пока суммируем остатки по всем.",
  FILTERS_HINT:
    "Ничего не отмечено — берём первую попавшуюся цену и сумму по всем складам.",
  MAPPING_TITLE: "Категории 1С → категории сайта",
  MAPPING_HINT:
    "Без сопоставления товары видны в общем каталоге с пометкой «Нет категории». Подгруппы наследуют категорию родителя, если у них не задана своя.",
  MAPPING_EMPTY:
    "Группы номенклатуры появятся здесь после первой выгрузки каталога из 1С.",
  MAPPING_SEARCH_PLACEHOLDER: "Начните вводить категорию сайта…",
  MAPPING_NOT_SET: "Не сопоставлено",
  MAPPING_CLEAR: "Убрать",
  MAPPING_SAVE: "Сохранить сопоставления",
  MAPPING_SAVE_PENDING: "Сохраняем…",
  MAPPING_PRODUCTS: (count: number) => `Товаров: ${count}`,
  MAPPING_UNMAPPED_COUNT: (count: number) => `Не сопоставлено групп: ${count}`,
  MAPPING_NOTHING_PICKED:
    "Кнопка станет активной, когда выберете категорию: нажмите «Не сопоставлено», введите 2+ буквы и кликните по варианту из списка.",
  MAPPING_PENDING_COUNT: (count: number) =>
    `Готово к сохранению: ${count}. Нажмите «Сохранить сопоставления».`,
  IMPORTS_TITLE: "Приёмка файлов из 1С",
  IMPORTS_EMPTY: "1С ещё ничего не присылала",
  IMPORT_STATUS: {
    pending: "в очереди",
    processing: "разбираем",
    completed: "готово",
    failed: "ошибка",
  } as Record<string, string>,
  IMPORT_CREATED: "создано",
  IMPORT_UPDATED: "обновлено",
  IMPORT_UNCHANGED: "без изменений",
  IMPORT_UNCATEGORIZED: "без категории",
  IMPORT_IMAGES: "картинок залито",
  IMPORT_DEACTIVATED: "снято с витрины",
  IMPORT_HELD: "отложено без картинок и остатка",
  IMPORT_RESTORED: "возвращено с остатком",
  IMPORT_ISSUES: "Замечания",
  IMPORT_HOLD_HINT:
    "Номенклатура без картинок и без остатка на сайт не заводится, а созданная раньше — прячется с витрины. Как только в выгрузке появится остаток или картинка, товар вернётся сам: та же карточка, с прежними отзывами и без повторной модерации.",
  SAVE: "Сохранить",
  SAVE_PENDING: "Сохраняем…",
  TEST: "Проверить соединение",
  TEST_PENDING: "Проверяем…",
  SYNC: "Обменять сейчас",
  SYNC_PENDING: "Обмен…",
  DISCONNECT: "Отключить 1С",
  DISCONNECT_CONFIRM: "Отключить интеграцию?",
  STATUS_IDLE: "Ещё не было обмена",
  STATUS_SUCCESS: "Последний обмен успешен",
  STATUS_ERROR: "Последний обмен с ошибкой",
  LOGS_TITLE: "Журнал обмена",
  LOGS_EMPTY: "Записей пока нет",
  LOADING: "Загрузка…",
  MOCK_HINT:
    "Локальный тест канала «сайт ходит в 1С»: в папке server выполните npm run onec:mock, URL http://127.0.0.1:3091, ключ mock-onec-key",
} as const;

export const COURIER_UI = {
  TITLE: "Стать курьером",
  INTRO:
    "Зарегистрируйте авто, и после проверки модератором вы сможете брать заказы на доставку в своём регионе.",
  STATUS_NONE: "Заявка не подана",
  STATUS_PENDING: "На проверке",
  STATUS_APPROVED: "Подтверждён",
  STATUS_REJECTED: "Отклонена",
  ADDRESS_REQUIRED:
    "Сначала укажите адрес в профиле — по нему определяется ваш регион доставки.",
  APPROVED_HINT: "Вы можете брать заказы на доставку.",
  REGION: (city: string) => `Ваш регион: ${city}.`,
  REJECTION_REASON: "Причина отказа",
  FIELD_MAKE: "Марка и модель",
  FIELD_COLOR: "Цвет",
  FIELD_PLATE: "Госномер",
  VEHICLE_SECTION: "Данные авто",
  PLACEHOLDER_MAKE: "Lada Granta",
  PLACEHOLDER_COLOR: "белый",
  PLACEHOLDER_PLATE: "х123ум797",
  SUBMIT: "Отправить заявку",
  RESUBMIT: "Отправить заново",
  SUBMITTING: "Отправляем…",
  PENDING_HINT: "Заявка на проверке — дождитесь решения модератора.",
  DOCS_HEADING: "Фото авто и документов",
  DOCS_HINT:
    "Все четыре снимка обязательны. Их видят только модераторы — ни продавцу, ни покупателю они не показываются.",
  FIELD_PHOTO_FRONT: "Авто спереди",
  FIELD_PHOTO_REAR: "Авто сзади",
  FIELD_PHOTO_LICENSE: "Водительские права",
  FIELD_PHOTO_REGISTRATION: "ПТС",
  PHOTO_PICK: "Выбрать фото",
  PHOTO_REPLACE: "Заменить",
  PHOTO_UPLOADING: "Загружаем…",
  PHOTO_READY: "Загружено",
  PHOTO_REQUIRED: "Добавьте все четыре снимка",
  PRIVACY_NOTE:
    "Продавец и покупатель увидят ваше имя, рейтинг и данные авто. Права и ПТС не показываются никому, кроме модераторов.",
  LOADING: "Загрузка…",
  LOGIN_HINT: "Войдите, чтобы подать заявку курьера.",
  ERROR_GENERIC: "Не удалось выполнить действие. Попробуйте ещё раз.",
} as const;

export const COURIER_OVERVIEW_UI = {
  TITLE: "Обзор",
  TAB_FREE: "Свободные",
  TAB_MINE: "Мои доставки",
  REGION: (region: string, radiusKm: number) => `Регион ${region}, до ${radiusKm} км.`,
  NO_GEO_HINT: "Геопозиция не разрешена — сортируем от вашего адреса.",
  DISTANCE: (km: number) => `${km} км`,
  SELLER: "Продавец",
  BUYER: "Покупатель",
  PICKUP: "Забрать",
  DROPOFF: "Привезти",
  ACCEPT: "Принять заказ",
  SAVING: "Сохраняем…",
  STEP_TAKE: "Забрал у продавца",
  STEP_GO: "Выехал",
  STEP_ARRIVED: "Привёз",
  STEP_HANDED: "Вручил",
  CODE_FROM_SELLER: "Код у продавца",
  CODE_FROM_BUYER: "Код у покупателя",
  PAYMENT_AWAITING: "Ожидает оплаты",
  PAYMENT_AWAITING_HINT:
    "Вручить заказ можно после того, как продавец подтвердит перевод.",
  PAYMENT_RECEIVED: "Оплата получена",
  PAYMENT_RECEIVED_HINT: "Продавец подтвердил перевод — можно вручать.",
  CONTACTS_LOCKED: "Точный адрес и телефон покупателя откроются, когда заберёте заказ.",
  EMPTY_FREE: "Свободных заказов в вашем регионе нет.",
  EMPTY_MINE: "Активных доставок нет.",
  LOADING: "Загрузка…",
  ERROR_GENERIC: "Не удалось выполнить действие. Попробуйте ещё раз.",
  DECLINE: "Отказаться",
  DECLINE_CONFIRM:
    "Заказ вернётся в общий список, а отказ отметится в вашем профиле. Отказаться?",
  LOGIN_HINT: "Войдите, чтобы видеть свободные заказы.",
  NOT_APPROVED: "Раздел доступен после одобрения заявки курьера.",
} as const;

/**
 * Значок продавца на витрине (паритет web `SAFE_DEAL_BADGE_UI`). Пока заморозка
 * денег не работает, обещать защиту нельзя — значок говорит «Продавец проверен».
 */
export const SAFE_DEAL_BADGE_UI = {
  ESCROW: {
    LABEL: "Безопасная сделка",
    SHORT_ARIA: "Продавец работает по безопасной сделке",
    TITLE: "Безопасная сделка: деньги уходят продавцу после доставки",
    EXPLAIN:
      "Покупатель платит на площадке, а не продавцу напрямую. Деньги ждут, пока заказ не будет доставлен, и только потом уходят продавцу. Если что-то пошло не так, спор решает площадка, пока деньги ещё заморожены.",
  },
  VERIFIED_ONLY: {
    LABEL: "Продавец проверен",
    SHORT_ARIA: "Продавец проверен площадкой",
    TITLE: "Площадка проверила документы: это ИП или ООО",
    EXPLAIN:
      "Площадка проверила, что за продавцом стоит зарегистрированное ИП или ООО, а не аноним. Оплата пока проходит как обычно — напрямую продавцу, наличными или переводом.",
  },
} as const;

/**
 * Игра «Коробки удачи» на витрине продавца — паритет web
 * `client/src/shared/config/copy/lucky-box.js` (блок LUCKY_BOX_SECTION_UI).
 */
export const LUCKY_BOX_SECTION_UI = {
  GIFT_IN_CART: "Ваш подарок уже в корзине!",
  GIFT_CONDITION: "Бесплатно при заказе у этого продавца.",
  TITLE: "Коробки удачи",
  CART_LINE_LABEL: "Коробки удачи · на этот товар",
  SUBTITLE: (prizesCount: number) => {
    const word = { 1: "одна", 2: "две", 3: "три", 4: "четыре" }[
      prizesCount as 1 | 2 | 3 | 4
    ];
    return word
      ? `Откройте коробку — среди шести спрятаны ${word} со скидкой`
      : "Откройте коробку — среди шести есть коробки со скидкой";
  },
  ATTEMPT_HINT: "Две попытки в день: вторая — если первая оказалась пустой",
  SECOND_ATTEMPT_HINT: "Пусто — но у вас есть ещё одна попытка!",
  LOGIN_TEASER: "Войдите, чтобы открыть коробку и выиграть скидку у этого продавца",
  LOGIN_BUTTON: "Войти",
  BOX_ARIA: (index: number) => `Коробка ${index + 1}`,
  ATTEMPTS_ARIA: (left: number, total: number) =>
    `Осталось попыток: ${left} из ${total}`,
  BOX_EMPTY_FACE: "пусто",
  BOX_PRODUCT_FACE: "🎁",
  BOX_PRIZE_LABEL: "скидка",
  OPENING: "Открываем…",
  WIN_TITLE: (percent: number) => `Скидка ${percent}% — ваша!`,
  WIN_APPLIES: "Применится автоматически к заказу у этого продавца",
  WIN_EXPIRES: (time: string) => `Действует до ${time}`,
  EMPTY_TITLE: "Пусто",
  EMPTY_HINT: "Сегодня не повезло. Приходите завтра — коробки перемешаются",
  ACTIVE_WIN_NOTICE: (percent: number) =>
    `У вас активна скидка ${percent}% — применится автоматически при оформлении заказа`,
  WIN_PRODUCT_TITLE: (productName: string) => `Товар в подарок: ${productName}`,
  WIN_PRODUCT_APPLIES:
    "Товар добавлен в корзину — бесплатно при заказе у этого продавца",
  WIN_PRODUCT_ALREADY_IN_CART:
    "Товар уже в корзине — бесплатно при заказе у этого продавца",
  CART_PRIZE_ADD_FAILED: "Приз получен, но не удалось добавить в корзину",
  ACTIVE_PRODUCT_WIN_NOTICE: (productName: string) =>
    `У вас выигран товар «${productName}» — он в корзине, бесплатно при заказе у этого продавца`,
  LOAD_FALLBACK: "Не удалось загрузить игру",
  PLAY_FALLBACK: "Не удалось открыть коробку",
  CLOSE: "Закрыть",
} as const;

/**
 * Игра «Колесо фортуны» на витрине продавца — паритет web
 * `client/src/shared/config/copy/fortune-wheel.js` (блок FORTUNE_WHEEL_SECTION_UI).
 */
export const FORTUNE_WHEEL_SECTION_UI = {
  RESULT_CAPTION: "Выпало",
  TITLE: "Колесо фортуны",
  CART_LINE_LABEL: "Колесо фортуны · на этот товар",
  SUBTITLE: "Один спин в день — какая скидка выпадет сегодня?",
  SPIN: "Крутить",
  SPINNING: "Крутим…",
  SPIN_ARIA: "Крутить колесо фортуны",
  LOGIN_TEASER: "Войдите, чтобы крутить колесо и выиграть скидку у этого продавца",
  LOGIN_BUTTON: "Войти",
  SECTOR_EMPTY_FACE: "пусто",
  SECTOR_PRODUCT_FACE: "🎁",
  WIN_TITLE: (percent: number) => `Скидка ${percent}% — ваша!`,
  WIN_APPLIES: "Применится автоматически к заказу у этого продавца",
  WIN_EXPIRES: (time: string) => `Действует до ${time}`,
  EMPTY_TITLE: "Пусто",
  EMPTY_HINT: "Сегодня не повезло. Приходите завтра — колесо снова ждёт",
  PRIZES_TITLE: "Что можно выиграть:",
  PRIZE_CHIP: (percent: number, hours: number) => `${percent}% · ${hours} ч`,
  PRIZE_CHIP_PRODUCT: "Товар",
  ACTIVE_WIN_NOTICE: (percent: number) =>
    `У вас активна скидка ${percent}% — применится автоматически при оформлении заказа`,
  WIN_PRODUCT_TITLE: (productName: string) => `Товар в подарок: ${productName}`,
  WIN_PRODUCT_APPLIES:
    "Товар добавлен в корзину — бесплатно при заказе у этого продавца",
  WIN_PRODUCT_ALREADY_IN_CART:
    "Товар уже в корзине — бесплатно при заказе у этого продавца",
  CART_PRIZE_ADD_FAILED: "Приз получен, но не удалось добавить в корзину",
  ACTIVE_PRODUCT_WIN_NOTICE: (productName: string) =>
    `У вас выигран товар «${productName}» — он в корзине, бесплатно при заказе у этого продавца`,
  LOAD_FALLBACK: "Не удалось загрузить игру",
  SPIN_FALLBACK: "Не удалось крутить колесо",
  CLOSE: "Закрыть",
} as const;
