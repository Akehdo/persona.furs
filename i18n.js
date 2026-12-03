// ============================================================
//  ТЕКСТЫ ИНТЕРФЕЙСА: русский / қазақша / English.
//  ВАЖНО: казахский и английский переводы черновые — перед запуском
//  отдать на вычитку носителю языка.
// ============================================================
(function () {
const BR = window.BRAND;
const reviewsLink = (label) => (BR.reviewsUrl ? `<a href="${BR.reviewsUrl}" target="_blank" rel="noopener">${label}</a>` : label);

window.I18N = {
  ru: {
    catalog: 'Каталог', gift: 'Подарочные сертификаты', sale: 'Акции', about: 'О салоне', stores: 'Контакты',
    menu: 'Меню', city: 'Город', search: 'Поиск', favs: 'Избранное', call: 'Позвонить',
    c_coats: 'Шубы', c_down: 'Пуховики', c_sheepskin: 'Дублёнки', c_jackets: 'Куртки', c_wind: 'Ветровки', c_coat: 'Пальто', c_vests: 'Жилеты', c_ecofur: 'Эко-шубы', c_trench: 'Тренчи',
    categories: 'Категории', furKind: 'Вид меха', collections: 'Коллекции', company: 'Компания',
    col_budget: 'Шубы до 500 000 ₸', col_color: 'Цветные шубы', col_hood: 'Шубы с капюшоном', col_classic: 'Норка. Классика', col_eco: 'Эко шубы', col_young: 'Молодёжная',
    allCoats: 'Вся коллекция', searchFor: 'Поиск', models: (n) => `${n} ${plural(n, 'модель', 'модели', 'моделей')}`,
    sortBy: 'Сортировка', sort_pop: 'По популярности', 'sort_price-asc': 'Сначала дешевле', 'sort_price-desc': 'Сначала дороже', 'sort_disc-desc': 'Скидка: больше', 'sort_disc-asc': 'Скидка: меньше',
    filter: 'Фильтр', reset: 'Сбросить', resetAll: 'Сбросить всё', apply: 'Применить', showN: (n) => `Показать ${n} ${plural(n, 'модель', 'модели', 'моделей')}`,
    price: 'Цена', from: 'от', to: 'до', type: 'Тип', length: 'Длина, см', color: 'Цвет', trim: 'Отделка', collar: 'Ворот',
    more: (n) => `Ещё (+${n})`, less: 'Свернуть', benefit: 'выгода', sku: 'Арт.', perMonth: (s) => `от ${s}/мес`, toFav: 'В избранное',
    nothing: 'По выбранным параметрам ничего не найдено.', resetFilters: 'Сбросить фильтры', showMore: 'Показать ещё', back: 'Назад', next: 'Вперёд',
    searchTitle: 'Поиск по каталогу', find: 'Найти', searchPh: 'Например: норковая шуба, артикул 200173',
    chooseCity: 'Выберите город', ask: 'Задать вопрос', askNote: 'Заявка откроется в WhatsApp — останется нажать «Отправить». Отвечаем с 10:30 до 21:00.',
    yourName: 'Ваше имя', phone: 'Телефон', question: 'Вопрос', agree: 'Согласен с политикой конфиденциальности', send: 'Отправить',
    sent: 'Заявка отправлена', thanks: 'Спасибо! Мы свяжемся с вами в ближайшее время.',
    cookie: 'Мы используем cookie-файлы в технических, аналитических и маркетинговых целях. Продолжая просмотр сайта, вы соглашаетесь с Политикой конфиденциальности.', cookieOk: 'Согласен',
    aboutFur: 'О мехе', prod: 'Производство', guarantee: 'Гарантии', reviews: 'Отзывы', contacts: 'Контакты', jobs: 'Вакансии', tailor: 'Индивидуальный пошив', privacy: 'Политика конфиденциальности',
    close: 'Закрыть', c_hats: 'Шапки',
    heroTitle: 'Выберите свою идеальную верхнюю одежду',
    heroText: 'В нашем каталоге вы найдёте широкий выбор верхней одежды: от норковых шуб до эко-шуб и тренчей. Сделайте свой выбор и оформите заказ прямо сейчас.',
    heroBtn: 'Посмотреть коллекцию', writeWa: 'Написать в WhatsApp',
    featTitle: 'Преимущества салона',
    feat1: 'Собственное производство в Турции и Китае', feat2: 'Гарантия на шубы — 1 год', feat3: 'Рассрочка 0-0-24', feat4: 'Доставка по всему миру', feat5: 'Индивидуальный пошив',
    stockNote: 'Не весь ассортимент представлен на сайте — он постоянно обновляется. Актуальные новинки и новую коллекцию уточняйте у наших менеджеров.',
    orderWa: 'Заказать в WhatsApp', specs: 'Характеристики', priceNow: 'Цена',
    waOrder: (name, sku, price) => `Здравствуйте! Интересует модель «${name}», арт. ${sku}, цена ${price}.`,
    waAsk: (name, phone, msg) => `Здравствуйте! Меня зовут ${name}, телефон ${phone}.${msg ? ` Вопрос: ${msg}` : ''}`,
    revTitle: 'Рейтинг в 2ГИС', revRead: 'Читать отзывы',
    revBlockTitle: 'Отзывы покупателей', revAll: 'Все отзывы в 2ГИС →', revMore: 'Читать полностью',
    revSrc: { '2gis': '2ГИС', whatsapp: 'WhatsApp', instagram: 'Instagram' },
    revCount: (a, b, na, nb) => `${a} ${plural(na, 'оценка', 'оценки', 'оценок')}, ${b} ${plural(nb, 'отзыв', 'отзыва', 'отзывов')}`,
    revTags: 'Покупатели отмечают: большой выбор, вежливый персонал, качественный мех, хорошие скидки',
    giftLead: 'Лучший подарок — возможность выбрать то, что по душе. Сертификат действует на всё в салоне: шубы, пуховики, дублёнки, пальто и аксессуары.',
    giftCard: 'Подарочный сертификат', giftAny: 'Любая сумма', giftAnyFrom: (s) => `от ${s}`, giftBuy: 'Заказать',
    giftTermsTitle: 'Условия',
    giftTerms: (m) => [`Срок действия — ${m} месяцев с даты покупки.`, 'Действует на все товары, в том числе со скидкой.', 'Можно оплатить часть покупки, разницу — доплатить.', 'Оформим в фирменном конверте в салоне или пришлём электронный сертификат в WhatsApp.', 'Не обменивается на деньги.'],
    giftWa: (a) => `Здравствуйте! Хочу приобрести подарочный сертификат на ${a}.`, giftWaAny: 'Здравствуйте! Хочу приобрести подарочный сертификат на свою сумму.',
    seoTitle: `О салоне ${BR.name}`,
    aboutHtml: `<p>Салон верхней одежды ${BR.name} представляет эксклюзивные модели норковых шуб, пуховиков, дублёнок, курток, ветровок, пальто, жилетов, эко-шуб, тренчей и других изделий.</p>
      <p>Мы стремимся предлагать нашим клиентам лучшие модели, которые подчёркивают индивидуальный стиль и характер, уделяя особое внимание качеству, комфорту и актуальному дизайну. Вся продукция ${BR.name} проходит строгий контроль качества и отвечает высоким стандартам пошива.</p>
      <p>История бренда началась в 2017 году. За сравнительно короткий срок салон получил признание в индустрии:</p>
      <ul>
        <li>в 2020 году ${BR.name} был удостоен звания «Меховой салон года»;</li>
        <li>в 2021 году бренд получил награду «Меховой бренд года»;</li>
        <li>в 2022 году ${BR.name} признан лучшим меховым салоном Казахстана по версии главного музыкального телеканала MuZZone.</li>
      </ul>
      <p>Мы располагаем собственным производством в Турции и Китае, предлагаем услуги индивидуального пошива и предоставляем гарантию на норковые шубы, подтверждая уверенность в качестве нашей продукции.</p>`,
    termsTitle: 'Условия покупки',
    termsHtml: `<ul>
        <li>Рассрочка 0-0-24.</li>
        <li>Доставка по всему миру.</li>
        <li>Гарантия на шубы — 1 год.</li>
        <li>Обмен и возврат в течение 14 дней согласно закону РК «О защите прав потребителей».</li>
        <li>Подарочных карт нет, но можно приобрести подарочный сертификат.</li>
        <li>Индивидуальный пошив.</li>
        <li>${reviewsLink('Отзывы покупателей в 2ГИС')}.</li>
      </ul>`,
  },
  kz: {
    catalog: 'Каталог', gift: 'Сыйлық сертификаттары', sale: 'Акциялар', about: 'Салон туралы', stores: 'Байланыс',
    menu: 'Мәзір', city: 'Қала', search: 'Іздеу', favs: 'Таңдаулылар', call: 'Қоңырау шалу',
    c_coats: 'Тондар', c_down: 'Пуховиктер', c_sheepskin: 'Дублёнкалар', c_jackets: 'Күртелер', c_wind: 'Жел күртелер', c_coat: 'Пальто', c_vests: 'Жилеттер', c_ecofur: 'Эко-тондар', c_trench: 'Тренчтер',
    categories: 'Санаттар', furKind: 'Тері түрі', collections: 'Коллекциялар', company: 'Компания',
    col_budget: '500 000 ₸ дейінгі тондар', col_color: 'Түрлі-түсті тондар', col_hood: 'Капюшонды тондар', col_classic: 'Норка. Классика', col_eco: 'Эко тондар', col_young: 'Жастар коллекциясы',
    allCoats: 'Барлық коллекция', searchFor: 'Іздеу', models: (n) => `${n} модель`,
    sortBy: 'Сұрыптау', sort_pop: 'Танымалдығы бойынша', 'sort_price-asc': 'Алдымен арзаны', 'sort_price-desc': 'Алдымен қымбаты', 'sort_disc-desc': 'Жеңілдік: көбірек', 'sort_disc-asc': 'Жеңілдік: азырақ',
    filter: 'Сүзгі', reset: 'Тазалау', resetAll: 'Барлығын тазалау', apply: 'Қолдану', showN: (n) => `${n} модельді көрсету`,
    price: 'Бағасы', from: 'бастап', to: 'дейін', type: 'Түрі', length: 'Ұзындығы, см', color: 'Түсі', trim: 'Әрлеуі', collar: 'Жаға',
    more: (n) => `Тағы (+${n})`, less: 'Жасыру', benefit: 'жеңілдік', sku: 'Арт.', perMonth: (s) => `айына ${s} бастап`, toFav: 'Таңдаулыларға',
    nothing: 'Таңдалған параметрлер бойынша ештеңе табылмады.', resetFilters: 'Сүзгілерді тазалау', showMore: 'Тағы көрсету', back: 'Артқа', next: 'Алға',
    searchTitle: 'Каталог бойынша іздеу', find: 'Табу', searchPh: 'Мысалы: норка тон, артикул 200173',
    chooseCity: 'Қаланы таңдаңыз', ask: 'Сұрақ қою', askNote: 'Өтінім WhatsApp-та ашылады — тек «Жіберу» түймесін басыңыз. 10:30-дан 21:00-ге дейін жауап береміз.',
    yourName: 'Атыңыз', phone: 'Телефон', question: 'Сұрағыңыз', agree: 'Құпиялылық саясатымен келісемін', send: 'Жіберу',
    sent: 'Өтінім жіберілді', thanks: 'Рахмет! Жақын арада сізбен хабарласамыз.',
    cookie: 'Біз cookie-файлдарды техникалық, аналитикалық және маркетингтік мақсатта пайдаланамыз. Сайтты қарауды жалғастыра отырып, сіз Құпиялылық саясатымен келісесіз.', cookieOk: 'Келісемін',
    aboutFur: 'Тері туралы', prod: 'Өндіріс', guarantee: 'Кепілдіктер', reviews: 'Пікірлер', contacts: 'Байланыс', jobs: 'Бос орындар', tailor: 'Жеке тігу', privacy: 'Құпиялылық саясаты',
    close: 'Жабу', c_hats: 'Бас киімдер',
    heroTitle: 'Өзіңізге мінсіз сырт киімді таңдаңыз',
    heroText: 'Біздің каталогтан норка тондарынан бастап эко-тондар мен тренчтерге дейін сырт киімнің кең таңдауын табасыз. Таңдауыңызды жасап, тапсырысты дәл қазір рәсімдеңіз.',
    heroBtn: 'Коллекцияны қарау', writeWa: 'WhatsApp-қа жазу',
    featTitle: 'Салонның артықшылықтары',
    feat1: 'Түркия мен Қытайдағы өз өндірісіміз', feat2: 'Тондарға 1 жыл кепілдік', feat3: '0-0-24 бөліп төлеу', feat4: 'Бүкіл әлем бойынша жеткізу', feat5: 'Жеке тігу',
    stockNote: 'Сайтта барлық ассортимент көрсетілмеген — ол үнемі жаңарып отырады. Өзекті жаңалықтар мен жаңа коллекцияны менеджерлерімізден нақтылаңыз.',
    orderWa: 'WhatsApp арқылы тапсырыс беру', specs: 'Сипаттамалары', priceNow: 'Бағасы',
    waOrder: (name, sku, price) => `Сәлеметсіз бе! «${name}» үлгісі қызықтырады, арт. ${sku}, бағасы ${price}.`,
    waAsk: (name, phone, msg) => `Сәлеметсіз бе! Менің атым ${name}, телефоным ${phone}.${msg ? ` Сұрақ: ${msg}` : ''}`,
    revTitle: '2ГИС-тегі рейтинг', revRead: 'Пікірлерді оқу',
    revBlockTitle: 'Сатып алушылардың пікірлері', revAll: '2ГИС-тегі барлық пікірлер →', revMore: 'Толығырақ оқу',
    revSrc: { '2gis': '2ГИС', whatsapp: 'WhatsApp', instagram: 'Instagram' },
    revCount: (a, b) => `${a} баға, ${b} пікір`,
    revTags: 'Сатып алушылар атап өтеді: үлкен таңдау, сыпайы қызметкерлер, сапалы тері, жақсы жеңілдіктер',
    giftLead: 'Ең жақсы сыйлық — өзі таңдау мүмкіндігі. Сертификат салондағы барлық тауарға жарамды: тондар, пуховиктер, дублёнкалар, пальто және аксессуарлар.',
    giftCard: 'Сыйлық сертификаты', giftAny: 'Кез келген сома', giftAnyFrom: (s) => `${s} бастап`, giftBuy: 'Тапсырыс беру',
    giftTermsTitle: 'Шарттары',
    giftTerms: (m) => [`Жарамдылық мерзімі — сатып алған күннен бастап ${m} ай.`, 'Барлық тауарға, соның ішінде жеңілдіктегі тауарларға да жарамды.', 'Сатып алудың бір бөлігін төлеп, қалғанын қосымша төлеуге болады.', 'Салонда фирмалық конвертте рәсімдейміз немесе электронды сертификатты WhatsApp-қа жібереміз.', 'Ақшаға айырбасталмайды.'],
    giftWa: (a) => `Сәлеметсіз бе! ${a} сомасына сыйлық сертификатын сатып алғым келеді.`, giftWaAny: 'Сәлеметсіз бе! Өз сомама сыйлық сертификатын сатып алғым келеді.',
    seoTitle: `${BR.name} салоны туралы`,
    aboutHtml: `<p>${BR.name} сырт киім салоны норка тондарының, пуховиктердің, дублёнкалардың, күртелердің, жел күртелердің, пальтолардың, жилеттердің, эко-тондардың, тренчтердің және басқа да бұйымдардың эксклюзивті үлгілерін ұсынады.</p>
      <p>Біз клиенттерімізге жеке стиль мен мінезді айқындайтын ең үздік үлгілерді ұсынуға тырысамыз және сапаға, жайлылыққа әрі заманауи дизайнға ерекше назар аударамыз. ${BR.name} өнімдерінің барлығы қатаң сапа бақылауынан өтеді және тігудің жоғары стандарттарына сай келеді.</p>
      <p>Бренд тарихы 2017 жылы басталды. Салыстырмалы түрде қысқа уақыт ішінде салон салада танымалдыққа ие болды:</p>
      <ul>
        <li>2020 жылы ${BR.name} «Жыл тон салоны» атағына ие болды;</li>
        <li>2021 жылы бренд «Жыл тон бренді» марапатын алды;</li>
        <li>2022 жылы ${BR.name} басты музыкалық MuZZone телеарнасының нұсқасы бойынша Қазақстандағы ең үздік тон салоны деп танылды.</li>
      </ul>
      <p>Біздің Түркия мен Қытайда өз өндірісіміз бар, жеке тігу қызметін ұсынамыз және өнім сапасына сенімді болғандықтан норка тондарына кепілдік береміз.</p>`,
    termsTitle: 'Сатып алу шарттары',
    termsHtml: `<ul>
        <li>0-0-24 бөліп төлеу.</li>
        <li>Бүкіл әлем бойынша жеткізу.</li>
        <li>Тондарға 1 жыл кепілдік.</li>
        <li>ҚР «Тұтынушылардың құқықтарын қорғау туралы» Заңына сәйкес 14 күн ішінде айырбастау және қайтару.</li>
        <li>Сыйлық карталары жоқ, бірақ сыйлық сертификатын сатып алуға болады.</li>
        <li>Жеке тігу.</li>
        <li>${reviewsLink('Сатып алушылардың 2ГИС-тегі пікірлері')}.</li>
      </ul>`,
    // значения фильтров (данные каталога хранятся на русском)
    values: {
      'Норка': 'Норка', 'Соболь': 'Бұлғын', 'Лиса': 'Түлкі', 'Чернобурая лиса': 'Қара түлкі', 'Песец': 'Ақ түлкі', 'Бобёр': 'Құндыз', 'Овчина': 'Қой терісі', 'Каракуль': 'Қаракөл', 'Куница': 'Сусар', 'Рысь': 'Сілеусін', 'Енот': 'Жанат', 'Астрагань': 'Астрагань',
      'Шуба': 'Тон', 'Жакет': 'Жакет', 'Жилет': 'Жилет', 'Накидка': 'Жамылғы', 'Дублёнка': 'Дублёнка', 'Пуховик': 'Пуховик', 'Пальто': 'Пальто', 'Без меха': 'Терісіз', 'Рыжий': 'Жирен',
      'Без отделки': 'Әрлеусіз', 'Капюшон': 'Капюшон', 'Стойка': 'Тік жаға', 'Английский': 'Ағылшын жағасы', 'Шалька': 'Шалька', 'Без воротника': 'Жағасыз',
      'Чёрный': 'Қара', 'Коричневый': 'Қоңыр', 'Бежевый': 'Құба', 'Серый': 'Сұр', 'Белый': 'Ақ', 'Голубой': 'Көгілдір', 'Зелёный': 'Жасыл', 'Бордовый': 'Қызыл күрең',
    },
  },
  en: {
    catalog: 'Catalogue', gift: 'Gift certificates', sale: 'Offers', about: 'About us', stores: 'Contacts',
    menu: 'Menu', city: 'City', search: 'Search', favs: 'Favourites', call: 'Call',
    c_coats: 'Fur coats', c_down: 'Down jackets', c_sheepskin: 'Sheepskin coats', c_jackets: 'Jackets', c_wind: 'Windbreakers', c_coat: 'Coats', c_vests: 'Vests', c_ecofur: 'Faux fur coats', c_trench: 'Trench coats',
    categories: 'Categories', furKind: 'Fur', collections: 'Collections', company: 'Company',
    col_budget: 'Fur coats under 500,000 ₸', col_color: 'Coloured fur coats', col_hood: 'Hooded fur coats', col_classic: 'Mink classics', col_eco: 'Faux fur coats', col_young: 'Young collection',
    allCoats: 'Full collection', searchFor: 'Search', models: (n) => `${n} ${n === 1 ? 'item' : 'items'}`,
    sortBy: 'Sort by', sort_pop: 'Popularity', 'sort_price-asc': 'Price: low to high', 'sort_price-desc': 'Price: high to low', 'sort_disc-desc': 'Discount: highest', 'sort_disc-asc': 'Discount: lowest',
    filter: 'Filter', reset: 'Reset', resetAll: 'Reset all', apply: 'Apply', showN: (n) => `Show ${n} ${n === 1 ? 'item' : 'items'}`,
    price: 'Price', from: 'from', to: 'to', type: 'Type', length: 'Length, cm', color: 'Colour', trim: 'Trim', collar: 'Collar',
    more: (n) => `More (+${n})`, less: 'Show less', benefit: 'save', sku: 'Art.', perMonth: (s) => `from ${s}/mo`, toFav: 'Add to favourites',
    nothing: 'Nothing matches the selected filters.', resetFilters: 'Reset filters', showMore: 'Show more', back: 'Back', next: 'Next',
    searchTitle: 'Search the catalogue', find: 'Search', searchPh: 'E.g. mink coat, article 200173',
    chooseCity: 'Choose your city', ask: 'Ask a question', askNote: 'Your request will open in WhatsApp — just tap “Send”. We reply from 10:30 to 21:00.',
    yourName: 'Your name', phone: 'Phone', question: 'Question', agree: 'I agree to the Privacy Policy', send: 'Send',
    sent: 'Request sent', thanks: 'Thank you! We will contact you shortly.',
    cookie: 'We use cookies for technical, analytical and marketing purposes. By continuing to browse the site you agree to our Privacy Policy.', cookieOk: 'Agree',
    aboutFur: 'About fur', prod: 'Production', guarantee: 'Warranty', reviews: 'Reviews', contacts: 'Contacts', jobs: 'Careers', tailor: 'Made to measure', privacy: 'Privacy Policy',
    close: 'Close', c_hats: 'Hats',
    heroTitle: 'Choose your perfect outerwear',
    heroText: 'Our catalogue offers a wide choice of outerwear, from mink coats to faux fur coats and trench coats. Make your choice and place your order right now.',
    heroBtn: 'View the collection', writeWa: 'Message us on WhatsApp',
    featTitle: 'Why choose us',
    feat1: 'Our own production in Turkey and China', feat2: '1-year warranty on fur coats', feat3: '0-0-24 instalment plan', feat4: 'Worldwide delivery', feat5: 'Made-to-measure tailoring',
    stockNote: 'Not every item is shown on the website — our range is constantly updated. Please ask our managers about the latest arrivals and the new collection.',
    orderWa: 'Order via WhatsApp', specs: 'Details', priceNow: 'Price',
    waOrder: (name, sku, price) => `Hello! I’m interested in “${name}”, art. ${sku}, price ${price}.`,
    waAsk: (name, phone, msg) => `Hello! My name is ${name}, phone ${phone}.${msg ? ` Question: ${msg}` : ''}`,
    revTitle: 'Rating on 2GIS', revRead: 'Read reviews',
    revBlockTitle: 'Customer reviews', revAll: 'All reviews on 2GIS →', revMore: 'Read more',
    revSrc: { '2gis': '2GIS', whatsapp: 'WhatsApp', instagram: 'Instagram' },
    revCount: (a, b) => `${a} ratings, ${b} reviews`,
    revTags: 'Customers highlight: wide choice, friendly staff, quality fur, good discounts',
    giftLead: 'The best gift is the freedom to choose. The certificate is valid for everything in the salon: fur coats, down jackets, sheepskin coats, coats and accessories.',
    giftCard: 'Gift certificate', giftAny: 'Any amount', giftAnyFrom: (s) => `from ${s}`, giftBuy: 'Order',
    giftTermsTitle: 'Terms',
    giftTerms: (m) => [`Valid for ${m} months from the date of purchase.`, 'Valid for all items, including discounted ones.', 'Can cover part of a purchase — just pay the difference.', 'Issued in a branded envelope at the salon or sent as an e-certificate via WhatsApp.', 'Cannot be exchanged for cash.'],
    giftWa: (a) => `Hello! I’d like to buy a gift certificate for ${a}.`, giftWaAny: 'Hello! I’d like to buy a gift certificate for a custom amount.',
    seoTitle: `About ${BR.name}`,
    aboutHtml: `<p>${BR.name} is an outerwear salon offering exclusive mink coats, down jackets, sheepskin coats, jackets, windbreakers, coats, vests, faux fur coats, trench coats and more.</p>
      <p>We strive to offer our customers the best models that highlight their individual style and character, paying special attention to quality, comfort and contemporary design. Every ${BR.name} product passes strict quality control and meets high tailoring standards.</p>
      <p>The brand’s story began in 2017. In a relatively short time the salon has earned recognition in the industry:</p>
      <ul>
        <li>in 2020 ${BR.name} was named “Fur Salon of the Year”;</li>
        <li>in 2021 the brand received the “Fur Brand of the Year” award;</li>
        <li>in 2022 ${BR.name} was recognised as the best fur salon in Kazakhstan by MuZZone, the country’s leading music TV channel.</li>
      </ul>
      <p>We have our own production in Turkey and China, offer made-to-measure tailoring and provide a warranty on mink coats as a sign of our confidence in the quality of our products.</p>`,
    termsTitle: 'Purchase terms',
    termsHtml: `<ul>
        <li>0-0-24 instalment plan.</li>
        <li>Worldwide delivery.</li>
        <li>1-year warranty on fur coats.</li>
        <li>Exchange and return within 14 days under the Consumer Protection Law of Kazakhstan.</li>
        <li>We don’t offer gift cards, but gift certificates are available.</li>
        <li>Made-to-measure tailoring.</li>
        <li>${reviewsLink('Customer reviews on 2GIS')}.</li>
      </ul>`,
    values: {
      'Норка': 'Mink', 'Соболь': 'Sable', 'Лиса': 'Fox', 'Чернобурая лиса': 'Silver fox', 'Песец': 'Arctic fox', 'Бобёр': 'Beaver', 'Овчина': 'Sheepskin', 'Каракуль': 'Karakul', 'Куница': 'Marten', 'Рысь': 'Lynx', 'Енот': 'Raccoon', 'Астрагань': 'Astrakhan',
      'Шуба': 'Fur coat', 'Жакет': 'Jacket', 'Жилет': 'Vest', 'Накидка': 'Cape', 'Дублёнка': 'Shearling coat', 'Пуховик': 'Down coat', 'Пальто': 'Coat', 'Без меха': 'No fur', 'Рыжий': 'Ginger',
      'Без отделки': 'No trim', 'Капюшон': 'Hood', 'Стойка': 'Stand-up collar', 'Английский': 'Notched collar', 'Шалька': 'Shawl collar', 'Без воротника': 'Collarless',
      'Чёрный': 'Black', 'Коричневый': 'Brown', 'Бежевый': 'Beige', 'Серый': 'Grey', 'Белый': 'White', 'Голубой': 'Light blue', 'Зелёный': 'Green', 'Бордовый': 'Burgundy',
    },
  },
};
})();
function plural(n, a, b, c) { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; }
