# Схема базы данных: Экосистема автосалона «Баха 777» (PostgreSQL)

## Домен 1: Филиалы, пользователи и безопасность

### 1. `branches` — Филиалы автосалона
Хранит данные по точкам продаж (Бишкек, Ош, Джалал-Абад и новые филиалы).

| Поле | Тип данных | Ключ / Ограничения | Описание |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | Уникальный идентификатор филиала |
| `name_ru` | `VARCHAR(150)` | `NOT NULL` | Название филиала на русском языке |
| `name_ky` | `VARCHAR(150)` | `NOT NULL` | Название филиала на кыргызском языке |
| `city` | `VARCHAR(50)` | `NOT NULL` | Город (`Bishkek`, `Osh`, `Jalal-Abad`) |
| `address_ru` | `TEXT` | `NOT NULL` | Физический адрес на русском |
| `address_ky` | `TEXT` | `NOT NULL` | Физический адрес на кыргызском |
| `coordinates` | `VARCHAR(50)` | `NULLABLE` | Координаты (широта, долгота) для карт |
| `phone` | `VARCHAR(30)` | `NOT NULL` | Контактный телефон филиала |
| `working_hours` | `JSONB` | `NOT NULL` | График работы по дням недели |
| `is_active` | `BOOLEAN` | `DEFAULT TRUE` | Активен ли филиал для приема заявок |

---

### 2. `users` — Клиенты и сотрудники
Единая таблица учетных записей с ролевой моделью доступа (RBAC).

| Поле | Тип данных | Ключ / Ограничения | Описание |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | Уникальный ID пользователя |
| `role` | `ENUM` | `NOT NULL` | `CLIENT`, `OWNER`, `BRANCH_MANAGER`, `ADMIN`, `SALES_MANAGER`, `APPRAISER`, `CREDIT_SPECIALIST`, `LOGISTICIAN` |
| `branch_id` | `UUID` | `FK -> branches.id` | Филиал сотрудника (`NULL` для `OWNER` и клиентов) |
| `full_name` | `VARCHAR(150)` | `NOT NULL` | ФИО пользователя |
| `phone` | `VARCHAR(20)` | `UNIQUE, NOT NULL` | Телефон (основной логин) |
| `email` | `VARCHAR(120)` | `NULLABLE` | Электронная почта |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | Хеш пароля |
| `telegram_chat_id` | `BIGINT` | `UNIQUE, NULLABLE` | ID в Telegram для бота и уведомлений |
| `is_on_shift` | `BOOLEAN` | `DEFAULT FALSE` | Статус «На смене» (для получения заявок в бот) |
| `two_factor_enabled` | `BOOLEAN` | `DEFAULT FALSE` | Включена ли 2FA для входа в админку/PWA |
| `created_at` | `TIMESTAMP` | `DEFAULT NOW()` | Дата и время регистрации |

---

### 3. `audit_logs` — Журнал безопасности и действий
Неизменяемый лог критических операций (изменение цен, удаление авто, финансовые правки).

| Поле | Тип данных | Ключ / Ограничения | Описание |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | ID записи аудита |
| `user_id` | `UUID` | `FK -> users.id` | Кто совершил действие |
| `action` | `VARCHAR(100)` | `NOT NULL` | Код события (`UPDATE_PRICE`, `DELETE_CAR` и др.) |
| `entity_type` | `VARCHAR(50)` | `NOT NULL` | Название таблицы (`vehicles`, `transactions`) |
| `entity_id` | `UUID` | `NOT NULL` | ID измененной записи |
| `old_value` | `JSONB` | `NULLABLE` | Состояние данных до изменения |
| `new_value` | `JSONB` | `NULLABLE` | Состояние данных после изменения |
| `ip_address` | `VARCHAR(45)` | `NOT NULL` | IP-адрес устройства |
| `created_at` | `TIMESTAMP` | `DEFAULT NOW()` | Точное время события |

---

## Домен 2: Автомобили, медиа и логистика

### 4. `vehicles` — Публичный каталог автомобилей
Содержит только публичные характеристики и цены (без коммерческой себестоимости).

| Поле | Тип данных | Ключ / Ограничения | Описание |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | Уникальный ID автомобиля |
| `branch_id` | `UUID` | `FK -> branches.id` | Текущий или целевой филиал |
| `vin` | `VARCHAR(17)` | `UNIQUE, NOT NULL` | VIN-номер кузова |
| `brand` | `VARCHAR(50)` | `NOT NULL` | Марка (Toyota, Li Auto, Zeekr, Hyundai и др.) |
| `model` | `VARCHAR(80)` | `NOT NULL` | Модель |
| `generation` | `VARCHAR(80)` | `NULLABLE` | Поколение / рестайлинг |
| `year` | `INT` | `NOT NULL` | Год выпуска |
| `body_type` | `ENUM` | `NOT NULL` | `SEDAN`, `SUV`, `CROSSOVER`, `MINIVAN`, `PICKUP`, `COUPE` |
| `engine_type` | `ENUM` | `NOT NULL` | `PETROL`, `HYBRID`, `ELECTRIC`, `DIESEL` |
| `engine_volume` | `DECIMAL(4,1)` | `NOT NULL` | Объем ДВС (л) или емкость батареи (кВт·ч) |
| `transmission` | `ENUM` | `NOT NULL` | `AUTOMATIC`, `ROBOT`, `CVT`, `MANUAL` |
| `drive_type` | `ENUM` | `NOT NULL` | `FWD`, `RWD`, `AWD` |
| `mileage_km` | `INT` | `DEFAULT 0` | Пробег в км (`0` для новых авто) |
| `color_ru` | `VARCHAR(50)` | `NOT NULL` | Цвет кузова на русском |
| `color_ky` | `VARCHAR(50)` | `NOT NULL` | Цвет кузова на кыргызском |
| `trim_name` | `VARCHAR(100)` | `NOT NULL` | Комплектация (напр., *Flagship*, *Prestige*) |
| `specs_json` | `JSONB` | `NOT NULL` | Список опций на RU и KY (панорама, автопилот и др.) |
| `price_usd` | `DECIMAL(12,2)` | `NOT NULL` | Базовая цена продажи в USD |
| `discount_usd` | `DECIMAL(12,2)` | `DEFAULT 0` | Сумма скидки в USD |
| `deposit_amount_usd` | `DECIMAL(10,2)` | `NOT NULL` | Сумма задатка для онлайн-бронирования |
| `status` | `ENUM` | `DEFAULT 'IN_STOCK'` | `IN_STOCK`, `IN_TRANSIT`, `LOCKED_FOR_PAYMENT`, `RESERVED`, `SOLD` |
| `is_hot_deal` | `BOOLEAN` | `DEFAULT FALSE` | Флаг «Горячее предложение» для главной |
| `has_3d_model` | `BOOLEAN` | `DEFAULT FALSE` | Доступен ли 3D-обзор в шоуруме |
| `model_3d_url` | `VARCHAR(255)` | `NULLABLE` | Ссылка на `.glb/.gltf` модель |
| `seo_slug` | `VARCHAR(200)` | `UNIQUE, NOT NULL` | ЧПУ-ссылка для SEO |
| `created_at` | `TIMESTAMP` | `DEFAULT NOW()` | Дата добавления в каталог |

---

### 5. `vehicle_media` — Фотографии, видео и документы авто

| Поле | Тип данных | Ключ / Ограничения | Описание |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | ID медиафайла |
| `vehicle_id` | `UUID` | `FK -> vehicles.id` | Автомобиль |
| `type` | `ENUM` | `NOT NULL` | `PHOTO_EXTERIOR`, `PHOTO_INTERIOR`, `VIDEO_REVIEW`, `INSPECTION_REPORT` |
| `url` | `VARCHAR(255)` | `NOT NULL` | Ссылка на файл (`WebP/AVIF` или видео) |
| `sort_order` | `INT` | `DEFAULT 1` | Порядок сортировки (`1` — обложка) |

---

### 6. `vehicle_logistics` — Трекер доставки авто «В пути»
Обновляется логистами и перегонщиками через Staff PWA.

| Поле | Тип данных | Ключ / Ограничения | Описание |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | ID записи логистики |
| `vehicle_id` | `UUID` | `UNIQUE, FK -> vehicles.id` | Автомобиль в пути |
| `logistician_id` | `UUID` | `FK -> users.id` | Ответственный логист / перегонщик |
| `current_stage` | `ENUM` | `NOT NULL` | `PURCHASED`, `SHIPPED`, `AT_BORDER`, `CUSTOMS_CLEARANCE`, `ARRIVED_AT_BRANCH` |
| `origin_country` | `VARCHAR(80)` | `NOT NULL` | Страна выкупа (Китай, Корея, США, ОАЭ) |
| `current_location_note` | `VARCHAR(255)` | `NULLABLE` | Комментарий о текущем местоположении |
| `estimated_arrival_date` | `DATE` | `NULLABLE` | Ожидаемая дата прибытия в филиал |
| `updated_at` | `TIMESTAMP` | `DEFAULT NOW()` | Время последнего обновления |

---

## Домен 3: Закрытый финансовый учет и ERP

### 7. `vehicle_financials` — Скрытая себестоимость и прибыль по авто
Доступна строго ролям `OWNER` и `BRANCH_MANAGER` (своего филиала).

| Поле | Тип данных | Ключ / Ограничения | Описание |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | ID финансовой карточки |
| `vehicle_id` | `UUID` | `UNIQUE, FK -> vehicles.id` | Связь 1-к-1 с автомобилем |
| `purchase_price_usd` | `DECIMAL(12,2)` | `NOT NULL` | Цена закупа / выкупа по Trade-in |
| `logistics_cost_usd` | `DECIMAL(12,2)` | `DEFAULT 0` | Затраты на доставку, перегон, топливо |
| `customs_duty_usd` | `DECIMAL(12,2)` | `DEFAULT 0` | Таможенная очистка, налоги, сертификаты |
| `prep_cost_usd` | `DECIMAL(12,2)` | `DEFAULT 0` | Предпродажная подготовка и ремонт |
| `total_cost_usd` | `DECIMAL(12,2)` | `NOT NULL` | Итоговая себестоимость (`Landed Cost`) |
| `manager_bonus_usd` | `DECIMAL(10,2)` | `DEFAULT 0` | Бонус менеджера со сделки |
| `net_profit_usd` | `DECIMAL(12,2)` | `DEFAULT 0` | Чистая прибыль после продажи |

---

### 8. `transactions` — Касса, QR-платежи и ДДС
Единый реестр всех приходов, возвратов и операционных расходов по филиалам.

| Поле | Тип данных | Ключ / Ограничения | Описание |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | ID транзакции |
| `branch_id` | `UUID` | `FK -> branches.id` | Филиал операции |
| `vehicle_id` | `UUID` | `FK -> vehicles.id` | Автомобиль (`NULL` для общих расходов) |
| `client_id` | `UUID` | `FK -> users.id` | Клиент / плательщик (`NULL` для расходов) |
| `type` | `ENUM` | `NOT NULL` | `INCOME` (приход), `EXPENSE` (расход) |
| `category` | `ENUM` | `NOT NULL` | `BOOKING_DEPOSIT`, `FULL_PAYMENT`, `BANK_CREDIT_TRANCHE`, `REFUND`, `LOGISTICS_EXPENSE`, `OPERATIONAL_EXPENSE` |
| `amount_usd` | `DECIMAL(12,2)` | `NOT NULL` | Сумма в долларах США |
| `amount_kgs` | `DECIMAL(14,2)` | `NOT NULL` | Сумма в кыргызских сомах |
| `applied_exchange_rate` | `DECIMAL(8,4)` | `NOT NULL` | Курс доллара на момент платежа |
| `payment_method` | `ENUM` | `NOT NULL` | `QR_ELQR`, `CARD_ONLINE`, `CASH_KGS`, `CASH_USD`, `BANK_TRANSFER` |
| `gateway_transaction_id` | `VARCHAR(150)` | `NULLABLE` | ID чека в платежном шлюзе |
| `status` | `ENUM` | `DEFAULT 'PENDING'` | `PENDING`, `SUCCEEDED`, `FAILED`, `REFUNDED` |
| `receipt_pdf_url` | `VARCHAR(255)` | `NULLABLE` | Ссылка на электронный чек |
| `comment` | `TEXT` | `NULLABLE` | Комментарий / обоснование расхода |
| `created_at` | `TIMESTAMP` | `DEFAULT NOW()` | Дата и время операции |

---

### 9. `exchange_rates` — История курсов валют (USD -> KGS)

| Поле | Тип данных | Ключ / Ограничения | Описание |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | ID записи курса |
| `nbkr_rate` | `DECIMAL(8,4)` | `NOT NULL` | Официальный курс НБКР |
| `salon_rate` | `DECIMAL(8,4)` | `NOT NULL` | Коммерческий курс автосалона «Баха 777» |
| `updated_by` | `UUID` | `FK -> users.id` | Кто обновил (`NULL` при автообновлении) |
| `created_at` | `TIMESTAMP` | `DEFAULT NOW()` | Время установки курса |

---

## Домен 4: Бронирование, CRM и тест-драйвы

### 10. `bookings` — Онлайн-бронирование с защитой от накладок
Фиксирует временную блокировку автомобиля на оплату (15 минут) и активную бронь (48 часов).

| Поле | Тип данных | Ключ / Ограничения | Описание |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | ID бронирования |
| `vehicle_id` | `UUID` | `FK -> vehicles.id` | Забронированный автомобиль |
| `client_id` | `UUID` | `FK -> users.id` | Покупатель |
| `transaction_id` | `UUID` | `FK -> transactions.id` | Платеж задатка (`NULL` до оплаты) |
| `status` | `ENUM` | `NOT NULL` | `PAYMENT_LOCK`, `ACTIVE`, `EXPIRED`, `CONVERTED_TO_SALE`, `CANCELLED` |
| `lock_expires_at` | `TIMESTAMP` | `NOT NULL` | Окончание 15-минутной заморозки на оплату |
| `booking_expires_at` | `TIMESTAMP` | `NULLABLE` | Окончание 48-часовой оплаченной брони |
| `contract_pdf_url` | `VARCHAR(255)` | `NULLABLE` | Договор-оферта бронирования |
| `created_at` | `TIMESTAMP` | `DEFAULT NOW()` | Время создания брони |

---

### 11. `vehicle_waitlists` — Лист ожидания на забронированные авто
Подписка клиентов на уведомление, если текущая бронь на интересующий автомобиль слетит.

| Поле | Тип данных | Ключ / Ограничения | Описание |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | ID подписки |
| `vehicle_id` | `UUID` | `FK -> vehicles.id` | Автомобиль в статусе `RESERVED` |
| `client_id` | `UUID` | `FK -> users.id` | Подписавшийся клиент |
| `is_notified` | `BOOLEAN` | `DEFAULT FALSE` | Уведомлен ли клиент об отмене брони |
| `created_at` | `TIMESTAMP` | `DEFAULT NOW()` | Дата подписки |

---

### 12. `leads` — Единая CRM-воронка и диспетчер Telegram-бота
Объединяет все входящие заявки с сайта, ИИ-консультанта и PWA для мгновенного распределения сотрудникам.

| Поле | Тип данных | Ключ / Ограничения | Описание |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | Номер заявки |
| `branch_id` | `UUID` | `FK -> branches.id` | Филиал обращения |
| `client_id` | `UUID` | `FK -> users.id` | Клиент |
| `vehicle_id` | `UUID` | `FK -> vehicles.id` | Интересующее авто (`NULL` для общих заявок) |
| `assigned_staff_id` | `UUID` | `FK -> users.id` | Сотрудник, нажавший «Взять в работу» |
| `lead_type` | `ENUM` | `NOT NULL` | `BUY_REQUEST`, `TEST_DRIVE`, `FIELD_INSPECTION`, `CREDIT_APPLY`, `TRADE_IN`, `AI_CONSULTATION` |
| `stage` | `ENUM` | `DEFAULT 'NEW'` | `NEW`, `IN_PROGRESS`, `MEETING_SCHEDULED`, `OFFER_SENT`, `WON`, `LOST` |
| `telegram_message_ids` | `JSONB` | `NULLABLE` | ID сообщений в чатах сотрудников для блокировки кнопок |
| `sla_escalated` | `BOOLEAN` | `DEFAULT FALSE` | Отправлен ли алерт руководителю (если не взяли за 3 мин) |
| `notes` | `TEXT` | `NULLABLE` | Заметки менеджера по клиенту |
| `created_at` | `TIMESTAMP` | `DEFAULT NOW()` | Время создания заявки |
| `taken_at` | `TIMESTAMP` | `NULLABLE` | Время принятия заявки в работу |

---

### 13. `test_drives` — Расписание тест-драйвов и выездных осмотров
Управляет слотами времени, предотвращая накладки по занятости конкретного автомобиля и менеджера.

| Поле | Тип данных | Ключ / Ограничения | Описание |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | ID записи |
| `lead_id` | `UUID` | `FK -> leads.id` | Связанная заявка CRM |
| `vehicle_id` | `UUID` | `FK -> vehicles.id` | Автомобиль |
| `manager_id` | `UUID` | `FK -> users.id` | Проводящий менеджер |
| `format` | `ENUM` | `NOT NULL` | `AT_BRANCH` (в салоне), `FIELD_VISIT` (выезд к клиенту) |
| `client_address` | `TEXT` | `NULLABLE` | Адрес клиента для выездного осмотра |
| `scheduled_at` | `TIMESTAMP` | `NOT NULL` | Забронированный слот времени |
| `status` | `ENUM` | `DEFAULT 'SCHEDULED'` | `SCHEDULED`, `COMPLETED`, `NO_SHOW`, `CANCELLED` |

---

## Домен 5: Кредитование и Trade-in

### 14. `credit_applications` — Заявки на автокредит и рассрочку
Хранит параметры кредитования, зашифрованные документы клиента и статусы одобрения от банков.

| Поле | Тип данных | Ключ / Ограничения | Описание |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | ID кредитной заявки |
| `lead_id` | `UUID` | `FK -> leads.id` | Связь с CRM |
| `client_id` | `UUID` | `FK -> users.id` | Заемщик |
| `vehicle_id` | `UUID` | `FK -> vehicles.id` | Выбранный автомобиль |
| `credit_specialist_id` | `UUID` | `FK -> users.id` | Ведущий кредитный специалист |
| `bank_partner` | `VARCHAR(100)` | `NOT NULL` | Банк-партнер (МБанк, Бакай, ЭкоИсламик и др.) |
| `financing_type` | `ENUM` | `NOT NULL` | `CLASSIC_CREDIT`, `ISLAMIC_INSTALLMENT` |
| `down_payment_usd` | `DECIMAL(12,2)` | `NOT NULL` | Первоначальный взнос |
| `term_months` | `INT` | `NOT NULL` | Срок финансирования (`6–60` мес.) |
| `monthly_payment_usd` | `DECIMAL(10,2)` | `NOT NULL` | Расчетный ежемесячный платеж |
| `passport_scan_encrypted_url` | `VARCHAR(255)` | `NULLABLE` | Зашифрованный скан паспорта с водяным знаком |
| `bank_status` | `ENUM` | `DEFAULT 'DRAFT'` | `DRAFT`, `SENT_TO_BANK`, `APPROVED`, `REJECTED`, `ISSUED` |

---

### 15. `trade_in_requests` — Оценка Trade-in (ИИ + Очный чек-лист)
Связывает предварительную онлайн-оценку ИИ, очный осмотр оценщика и перевод выкупленного авто на склад.

| Поле | Тип данных | Ключ / Ограничения | Описание |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | ID заявки Trade-in |
| `lead_id` | `UUID` | `FK -> leads.id` | Связь с CRM |
| `client_id` | `UUID` | `FK -> users.id` | Владелец старого авто |
| `appraiser_id` | `UUID` | `FK -> users.id` | Назначенный оценщик |
| `target_vehicle_id` | `UUID` | `FK -> vehicles.id` | Желаемое авто на обмен (`NULL` при простом выкупе) |
| `client_car_brand` | `VARCHAR(50)` | `NOT NULL` | Марка авто клиента |
| `client_car_model` | `VARCHAR(80)` | `NOT NULL` | Модель авто клиента |
| `client_car_year` | `INT` | `NOT NULL` | Год выпуска |
| `client_car_mileage` | `INT` | `NOT NULL` | Заявленный пробег (км) |
| `client_car_vin` | `VARCHAR(17)` | `NULLABLE` | VIN авто клиента |
| `client_photos` | `JSONB` | `NOT NULL` | Массив фото, загруженных клиентом |
| `ai_estimated_min_usd` | `DECIMAL(12,2)` | `NULLABLE` | Минимальная предварительная оценка ИИ |
| `ai_estimated_max_usd` | `DECIMAL(12,2)` | `NULLABLE` | Максимальная предварительная оценка ИИ |
| `ai_reasoning_ru` | `TEXT` | `NULLABLE` | Обоснование расчета ИИ на русском |
| `ai_reasoning_ky` | `TEXT` | `NULLABLE` | Обоснование расчета ИИ на кыргызском |
| `inspection_checklist_json` | `JSONB` | `NULLABLE` | Чек-лист очного осмотра (120 пунктов в Staff PWA) |
| `final_buyout_price_usd` | `DECIMAL(12,2)` | `NULLABLE` | Финальная цена выкупа после осмотра |
| `created_stock_vehicle_id` | `UUID` | `FK -> vehicles.id` | ID новой карточки авто на складе после выкупа |
| `status` | `ENUM` | `NOT NULL` | `AI_EVALUATED`, `INSPECTION_SCHEDULED`, `OFFER_MADE`, `BOUGHT_OUT`, `REJECTED` |

---

## Домен 6: ИИ-консультант и Маркетинг

### 16. `ai_chat_sessions` — Сессии ИИ-автоподборщика
Сохраняет контекст подбора авто и связывает анонимную сессию с аккаунтом после входа.

| Поле | Тип данных | Ключ / Ограничения | Описание |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | ID диалога |
| `user_id` | `UUID` | `FK -> users.id` | Пользователь (`NULL` для неавторизованных гостей) |
| `session_token` | `VARCHAR(120)` | `UNIQUE, NOT NULL` | Токен браузера для привязки истории при входе |
| `language` | `ENUM` | `DEFAULT 'RU'` | Язык общения (`RU`, `KY`) |
| `extracted_preferences` | `JSONB` | `NULLABLE` | Выявленные параметры (`бюджет`, `кузов`, `город`) |
| `recommended_vehicle_ids` | `JSONB` | `NULLABLE` | Список ID авто, предложенных ИИ |
| `created_at` | `TIMESTAMP` | `DEFAULT NOW()` | Время начала сессии |

---

### 17. `ai_chat_messages` — Сообщения в чате с ИИ
История переписки клиента с ИИ-консультантом.

| Поле | Тип данных | Ключ / Ограничения | Описание |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | ID сообщения |
| `session_id` | `UUID` | `FK -> ai_chat_sessions.id` | Привязка к диалогу |
| `sender` | `ENUM` | `NOT NULL` | `USER`, `AI_ASSISTANT` |
| `content` | `TEXT` | `NOT NULL` | Текст сообщения |
| `created_at` | `TIMESTAMP` | `DEFAULT NOW()` | Время отправки |

---

### 18. `promotions_news` — Новости, акции и спецпредложения
Контент для раздела акций и SEO-продвижения автосалона на двух языках.

| Поле | Тип данных | Ключ / Ограничения | Описание |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | ID публикации |
| `branch_id` | `UUID` | `FK -> branches.id` | Филиал (`NULL` — акция для всей сети) |
| `type` | `ENUM` | `NOT NULL` | `PROMOTION` (акция), `NEWS` (новость) |
| `title_ru` | `VARCHAR(200)` | `NOT NULL` | Заголовок на русском |
| `title_ky` | `VARCHAR(200)` | `NOT NULL` | Заголовок на кыргызском |
| `content_ru` | `TEXT` | `NOT NULL` | Текст на русском |
| `content_ky` | `TEXT` | `NOT NULL` | Текст на кыргызском |
| `banner_url` | `VARCHAR(255)` | `NOT NULL` | Обложка публикации |
| `valid_until` | `TIMESTAMP` | `NULLABLE` | Срок окончания акции |
| `is_published` | `BOOLEAN` | `DEFAULT FALSE` | Опубликовано ли на сайте |
| `seo_slug` | `VARCHAR(200)` | `UNIQUE, NOT NULL` | ЧПУ-ссылка страницы |
