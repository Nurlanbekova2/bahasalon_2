export type Lang = "ru" | "kg" | "en";
export type Currency = "USD" | "KGS";
export type Theme = "dark" | "light";
export type Localized = Record<Lang, string>;

export type Engine = "PETROL" | "HYBRID" | "ELECTRIC" | "DIESEL";
export type Drive = "FWD" | "RWD" | "AWD";
export type Gearbox = "AUTOMATIC" | "ROBOT" | "CVT" | "MANUAL";
export type PublicStatus = "IN_STOCK" | "IN_TRANSIT" | "LOCKED_FOR_PAYMENT" | "RESERVED";
/** SOLD на сайте не показывается. */
export type VehicleStatus = PublicStatus | "SOLD";
export type Stage =
  | "PURCHASED"
  | "SHIPPED"
  | "AT_BORDER"
  | "CUSTOMS_CLEARANCE"
  | "ARRIVED_AT_BRANCH";

export type Body = "SEDAN" | "SUV" | "CROSSOVER" | "MINIVAN" | "PICKUP" | "COUPE";
export type CarSource = "dealer" | "private";

/** Карточка каталога. Контакты продавца сюда не входят, они есть только в CarDetails. */
export type CarCard = {
  id: string;
  source: CarSource;
  /** Город по-русски, ключ фильтра */
  city: string;
  brand: string;
  model: string;
  year: number;
  engine: Engine;
  engineVolume: number | null;
  gearbox: Gearbox | null;
  drive: Drive | null;
  mileageKm: number;
  trim: string | null;
  priceUsd: number;
  discountUsd: number;
  depositUsd: number;
  status: PublicStatus;
  isHotDeal: boolean;
  image: string | null;
  stage: Stage | null;
  /** YYYY-MM-DD */
  eta: string | null;
};

export type CarDetails = CarCard & {
  images: string[];
  generation: string | null;
  body: Body | null;
  color: Localized | null;
  options: Record<Lang, string[]> | null;
  description: string | null;
  sellerName: string | null;
  /** Телефон продавца или филиала */
  phone: string | null;
  whatsapp: string | null;
};

/** Покупатель или продавец, вошедший на сайт. */
export type SiteUser = { fullName: string; phone: string | null; email: string | null };
export const MIN_PASSWORD = 8;
export type AccountError = "name" | "phone" | "password" | "taken" | "credentials" | "limit" | "setup" | "unavailable" | "google";

/** own: своё объявление бронировать нельзя. paid: размещение уже оплачено. */
export type PaymentError = "auth" | "demo" | "taken" | "limit" | "unavailable" | "own" | "paid";
/** booking: бронь автомобиля салона, deposit: бронь объявления, placement: оплата размещения объявления. */
export type PaymentKind = "booking" | "deposit" | "placement";
/** receiptId: чек оплаты, когда Finik её подтвердил. */
export type BookingState = {
  kind: PaymentKind;
  carId: string;
  title: string;
  state: "paid" | "waiting" | "refund" | "expired";
  receiptId: string | null;
};

/** Чек оплаты через Finik. paidAt уже по Бишкеку: «22.12.2026, 14:41». refund: деньги вернут. */
export type Receipt = {
  id: string;
  item: PaymentKind;
  title: string;
  carId: string;
  amountKgs: number;
  paidAt: string;
  payer: string;
  contact: string | null;
  transactionId: string;
  refund: boolean;
};

/** Филиал из таблицы branches. location: null, если в админ-панели не указали координаты. */
export type BranchDto = {
  id: string;
  city: string;
  name: Localized;
  address: Localized;
  phone: string;
  location: { lat: number; lng: number } | null;
  /** Карточка филиала в 2ГИС, если администратор её указал */
  twoGisUrl: string | null;
};

export type RateDto = { value: number; source: "salon" | "nbkr" } | null;

export type CarList = {
  cars: CarCard[];
  /** Склад не загрузился */
  failed: boolean;
};

export const LEAD_TYPES = ["BUY_REQUEST", "TEST_DRIVE", "CREDIT_APPLY", "TRADE_IN"] as const;
export type LeadType = (typeof LEAD_TYPES)[number];

export type LeadResult =
  | { ok: true }
  | { ok: false; error: "name" | "phone" | "car" | "unavailable" };

export const LISTING_STATUSES = ["pending", "approved", "rejected"] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];

/** Объявление продавца в личном кабинете. published: размещение оплачено. */
export type MyListing = {
  id: string;
  title: string;
  priceUsd: number;
  status: ListingStatus;
  published: boolean;
  /** YYYY-MM-DD */
  createdAt: string;
  image: string | null;
};

export type AdminListing = {
  id: string;
  status: ListingStatus;
  brand: string;
  model: string;
  year: number;
  mileageKm: number;
  priceUsd: number;
  engine: Engine;
  gearbox: Gearbox | null;
  drive: Drive | null;
  city: string;
  description: string | null;
  sellerName: string;
  phone: string;
  whatsapp: string | null;
  /** YYYY-MM-DD */
  createdAt: string;
  photos: string[];
  /** Размещение оплачено, объявление в каталоге */
  published: boolean;
  /** Оплаченная бронь покупателя: до какого дня, YYYY-MM-DD */
  reservedUntil: string | null;
  /** Чек оплаты размещения, если Finik её подтвердил */
  receiptId: string | null;
};

export const LEAD_STAGES = ["NEW", "IN_PROGRESS", "MEETING_SCHEDULED", "OFFER_SENT", "WON", "LOST"] as const;
export type LeadStage = (typeof LEAD_STAGES)[number];

// Во всех записях панели at: время по Бишкеку, уже готовое к показу.
export type AdminLead = {
  id: string;
  type: LeadType | "FIELD_INSPECTION" | "AI_CONSULTATION";
  stage: LeadStage;
  name: string;
  phone: string;
  car: string | null;
  branch: string;
  notes: string | null;
  at: string;
};
export type AdminBranch = {
  id: string;
  nameRu: string;
  nameKy: string;
  city: string;
  addressRu: string;
  addressKy: string;
  coordinates: string | null;
  twoGisUrl: string | null;
  phone: string;
  isActive: boolean;
};
export type AdminUser = { id: string; fullName: string; phone: string | null; email: string | null; isActive: boolean; at: string };
export type AuditAction =
  | "LOGIN"
  | "MODERATE_LISTING"
  | "PUBLISH_LISTING"
  | "BLOCK_USER"
  | "UNBLOCK_USER"
  | "SET_LEAD_STAGE"
  | "CREATE_BRANCH"
  | "UPDATE_BRANCH"
  | "CREATE_CAR"
  | "UPDATE_CAR"
  | "DELETE_CAR";
export type AdminEvent = {
  id: string;
  action: string;
  /** О чём запись: автомобиль, человек или филиал */
  title: string | null;
  from: string | null;
  to: string | null;
  who: string;
  ip: string;
  at: string;
};
export type AdminDashboard = {
  pending: number;
  approved: number;
  newLeads: number;
  users: number;
  usersThisWeek: number;
  waiting: { id: string; title: string; seller: string; priceUsd: number; at: string }[];
  recentUsers: AdminUser[];
  events: AdminEvent[];
};
/** Страница длинного списка. */
export type Paged<T> = { items: T[]; page: number; hasMore: boolean };
export type BranchError = "required" | "phone" | "coordinates" | "twoGisUrl" | "failed";

/** Автомобиль в списке панели. seller: объявление частного продавца, его правят в модерации, а не в форме салона. */
export type AdminCar = {
  id: string;
  href: string;
  seller: string | null;
  title: string;
  status: VehicleStatus;
  priceUsd: number;
  branch: string;
  isHotDeal: boolean;
  image: string | null;
  at: string;
};
/** Значения формы автомобиля. */
export type AdminCarForm = {
  id: string;
  branchId: string;
  brand: string;
  model: string;
  year: number;
  bodyType: Body;
  engineType: Engine;
  engineVolume: number;
  transmission: Gearbox;
  driveType: Drive;
  mileageKm: number;
  colorRu: string;
  trimName: string;
  vin: string;
  priceUsd: number;
  discountUsd: number;
  depositAmountUsd: number;
  status: VehicleStatus;
  isHotDeal: boolean;
  whatsapp: string;
  options: string;
  photos: { id: string; url: string }[];
};
