// ============================================================
//  КАТАЛОГ. Сейчас — ДЕМО-товары для макета.
//  ВНИМАНИЕ: фото в img/products/ сгенерированы ИИ (Figma AI) и НЕ являются
//  товарами салона. Перед запуском заменить реальным каталогом и фото.
//
//  Реальный каталог: замените генератор массивом объектов вида
//  {
//    id: 196818, sku: '196818', name: 'Шуба из меха норки',
//    type: 'Шуба', fur: 'Норка', trim: 'Без отделки', collar: 'Капюшон',
//    nameKz: 'Тон · норка', nameEn: 'Mink coat',
//    color: 'Чёрный', length: 90, price: 1150000, oldPrice: 1440000,   // цены в тенге
//    isNew: true, popularity: 87, image: 'img/products/196818.jpg'
//  }
// ============================================================
(function () {
  const COLORS = {
    'Чёрный': '#1d1b1a', 'Коричневый': '#5a3a26', 'Бежевый': '#cdb391', 'Серый': '#8d8d8f', 'Рыжий': '#c9844a',
  };

  // одно фото = один «шаблон» модели; характеристики совпадают с картинкой
  const T = [
    { img: 'mink-black', type: 'Шуба', fur: 'Норка', color: 'Чёрный', collar: 'Английский', trim: 'Без отделки', len: 120, price: [1650000, 2400000],
      name: ['Шуба из норки', 'Норка тон', 'Mink coat'] },
    { img: 'mink-hood', type: 'Шуба', fur: 'Норка', color: 'Серый', collar: 'Капюшон', trim: 'Чернобурая лиса', len: 100, price: [1450000, 1950000],
      name: ['Шуба из норки с капюшоном, отделка чернобурка', 'Капюшонды норка тон, қара түлкі әрлеуі', 'Hooded mink coat with silver fox trim'] },
    { img: 'mink-brown', type: 'Шуба', fur: 'Норка', color: 'Коричневый', collar: 'Стойка', trim: 'Без отделки', len: 112, price: [1350000, 1900000],
      name: ['Шуба из норки с воротником-стойкой', 'Тік жағалы норка тон', 'Mink coat with stand-up collar'] },
    { img: 'mink-beige', type: 'Шуба', fur: 'Норка', color: 'Бежевый', collar: 'Шалька', trim: 'Без отделки', len: 105, price: [1300000, 1750000],
      name: ['Шуба из норки пастельного цвета', 'Пастель түсті норка тон', 'Pastel mink coat'] },
    { img: 'fox-jacket', type: 'Жакет', fur: 'Лиса', color: 'Рыжий', collar: 'Английский', trim: 'Без отделки', len: 55, price: [550000, 850000],
      name: ['Укороченный жакет из меха лисы', 'Түлкі терісінен қысқа жакет', 'Cropped fox fur jacket'] },
    { img: 'vest-grey', type: 'Жилет', fur: 'Норка', color: 'Серый', collar: 'Стойка', trim: 'Без отделки', len: 62, price: [380000, 560000],
      name: ['Жилет из норки', 'Норка жилет', 'Mink vest'] },
    { img: 'sheepskin-brown', type: 'Дублёнка', fur: 'Овчина', color: 'Коричневый', collar: 'Английский', trim: 'Без отделки', len: 108, price: [280000, 460000],
      name: ['Дублёнка из овчины с поясом', 'Белбеулі қой терісінен дублёнка', 'Belted shearling coat'] },
    { img: 'down-camel', type: 'Пуховик', fur: 'Без меха', color: 'Бежевый', collar: 'Капюшон', trim: 'Лиса', len: 125, price: [160000, 320000],
      name: ['Длинный пуховик с капюшоном, отделка лиса', 'Капюшонды ұзын пуховик, түлкі әрлеуі', 'Long hooded down coat with fox trim'] },
    { img: 'coat-camel', type: 'Пальто', fur: 'Без меха', color: 'Бежевый', collar: 'Английский', trim: 'Без отделки', len: 125, price: [170000, 360000],
      name: ['Пальто из шерсти и кашемира с поясом', 'Белбеулі жүн мен кашемир пальто', 'Belted wool and cashmere coat'] },
  ];
  const MODELS = ['Милана', 'Ариана', 'Вероника', 'Камила', 'Адель', 'Сабина', 'Лаура', 'Диана', 'Амира', 'Алина', 'Эльза', 'Мира',
    'Аделина', 'Жасмин', 'Карина', 'Регина', 'Самира', 'Есения', 'Ясмин', 'Дана', 'Аяла', 'Томирис', 'Айлин', 'Луиза',
    'Элина', 'Аружан', 'Стефания', 'Мадина', 'Эвелина', 'Сафия', 'Ангелина', 'Айко', 'Лейла', 'Марго', 'Николь', 'Ева'];
  const MODELS_EN = { 'Милана': 'Milana', 'Ариана': 'Ariana', 'Вероника': 'Veronika', 'Камила': 'Kamila', 'Адель': 'Adel', 'Сабина': 'Sabina', 'Лаура': 'Laura', 'Диана': 'Diana',
    'Амира': 'Amira', 'Алина': 'Alina', 'Эльза': 'Elza', 'Мира': 'Mira', 'Аделина': 'Adelina', 'Жасмин': 'Jasmin', 'Карина': 'Karina', 'Регина': 'Regina', 'Самира': 'Samira',
    'Есения': 'Esenia', 'Ясмин': 'Yasmin', 'Дана': 'Dana', 'Аяла': 'Ayala', 'Томирис': 'Tomiris', 'Айлин': 'Aylin', 'Луиза': 'Luiza', 'Элина': 'Elina', 'Аружан': 'Aruzhan',
    'Стефания': 'Stefania', 'Мадина': 'Madina', 'Эвелина': 'Evelina', 'Сафия': 'Safiya', 'Ангелина': 'Angelina', 'Айко': 'Aiko', 'Лейла': 'Leila', 'Марго': 'Margo', 'Николь': 'Nicole', 'Ева': 'Eva' };

  // детерминированный «рандом», чтобы демо не менялось при перезагрузке
  let seed = 42;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];

  const list = [];
  const PER = 4;
  T.forEach((tp, ti) => {
    for (let k = 0; k < PER; k++) {
      const i = ti * PER + k;
      const model = MODELS[i % MODELS.length];
      const oldPrice = Math.round((tp.price[0] + rnd() * (tp.price[1] - tp.price[0])) / 10000) * 10000;
      const discount = rnd() < 0.55 ? pick([10, 15, 20, 20, 30]) : 0;
      const price = discount ? Math.round((oldPrice * (100 - discount)) / 100 / 1000) * 1000 : oldPrice;
      const id = 200000 + i * 173;
      list.push({
        id, sku: String(id),
        name: `${tp.name[0]} «${model}»`, nameKz: `${tp.name[1]} «${model}»`, nameEn: `${tp.name[2]} “${MODELS_EN[model] || model}”`,
        type: tp.type, fur: tp.fur, trim: tp.trim, collar: tp.collar,
        color: tp.color, colorHex: COLORS[tp.color], trimHex: null,
        length: tp.len + Math.round((rnd() - 0.5) * 8),
        price, oldPrice: discount ? oldPrice : null, discount,
        isNew: rnd() < 0.35, popularity: Math.round(rnd() * 100),
        image: `img/products/${tp.img}.jpg`,
      });
    }
  });

  window.CATALOG = { products: list, COLORS };
})();
