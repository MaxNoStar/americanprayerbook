/** Optional devotional kalendar. One commemoration a day.
 *  Red-letter days of the 1928 book are not listed here, except where a
 *  different saint falls on the same date. */

export type KalendarDay = {
  month: number;
  day: number;
  name: string;
  /** Words set into the common collect, after “thy servant” or “thy servants”. */
  memorial: string;
  plural?: boolean;
};

export const DEVOTIONAL_KALENDAR: KalendarDay[] = [
  { month: 1, day: 2, name: "Seraphim of Sarov", memorial: "Saint Seraphim of Sarov" },
  { month: 1, day: 8, name: "Lucian, Priest and Martyr", memorial: "Saint Lucian" },
  { month: 1, day: 13, name: "Hilary, Bishop and Confessor", memorial: "Saint Hilary" },
  { month: 1, day: 17, name: "Antony the Great", memorial: "Saint Antony" },
  { month: 1, day: 18, name: "Prisca, Virgin and Martyr", memorial: "Saint Prisca" },
  { month: 1, day: 19, name: "Wulfstan, Bishop", memorial: "Saint Wulfstan" },
  { month: 1, day: 20, name: "Fabian, Bishop and Martyr", memorial: "Saint Fabian" },
  { month: 1, day: 21, name: "Agnes, Virgin and Martyr", memorial: "Saint Agnes" },
  { month: 1, day: 22, name: "Vincent, Deacon and Martyr", memorial: "Saint Vincent" },
  { month: 1, day: 25, name: "Gregory the Theologian", memorial: "Saint Gregory the Theologian" },
  { month: 1, day: 26, name: "Polycarp, Bishop and Martyr", memorial: "Saint Polycarp" },
  { month: 1, day: 27, name: "John Chrysostom", memorial: "Saint John Chrysostom" },
  { month: 1, day: 28, name: "Thomas Aquinas", memorial: "Saint Thomas Aquinas" },
  { month: 1, day: 29, name: "Francis de Sales", memorial: "Saint Francis de Sales" },
  {
    month: 1,
    day: 30,
    name: "Basil the Great, Gregory the Theologian, and John Chrysostom",
    memorial: "Saint Basil the Great, Saint Gregory the Theologian, and Saint John Chrysostom",
    plural: true,
  },

  { month: 2, day: 1, name: "Brigid of Kildare", memorial: "Saint Brigid" },
  {
    month: 2,
    day: 3,
    name: "Blasius, Bishop and Martyr, and Anskar",
    memorial: "Saint Blasius and Saint Anskar",
    plural: true,
  },
  { month: 2, day: 4, name: "John Rogers, Martyr", memorial: "John Rogers" },
  { month: 2, day: 5, name: "Agatha, Virgin and Martyr", memorial: "Saint Agatha" },
  { month: 2, day: 8, name: "Laurence Saunders, Martyr", memorial: "Laurence Saunders" },
  {
    month: 2,
    day: 9,
    name: "John Hooper and Rowland Taylor, Martyrs",
    memorial: "John Hooper and Rowland Taylor",
    plural: true,
  },
  { month: 2, day: 10, name: "Scholastica", memorial: "Saint Scholastica" },
  { month: 2, day: 14, name: "Valentine, Bishop and Martyr", memorial: "Saint Valentine" },
  { month: 2, day: 18, name: "Martin Luther", memorial: "Martin Luther" },
  { month: 2, day: 24, name: "The Finding of the Head of the Forerunner", memorial: "Saint John Baptist" },

  { month: 3, day: 1, name: "David, Bishop", memorial: "Saint David" },
  { month: 3, day: 2, name: "Chad, Bishop", memorial: "Saint Chad" },
  { month: 3, day: 5, name: "Mark of Athens", memorial: "Saint Mark of Athens" },
  {
    month: 3,
    day: 7,
    name: "Perpetua and her Companions, Martyrs",
    memorial: "Saint Perpetua and her companions",
    plural: true,
  },
  {
    month: 3,
    day: 9,
    name: "The Forty Martyrs of Sebaste",
    memorial: "the Forty Martyrs of Sebaste",
    plural: true,
  },
  { month: 3, day: 12, name: "Gregory the Great, Bishop", memorial: "Saint Gregory" },
  { month: 3, day: 17, name: "Patrick, Bishop", memorial: "Saint Patrick" },
  { month: 3, day: 18, name: "Edward, King and Martyr", memorial: "Saint Edward the Martyr" },
  { month: 3, day: 19, name: "Joseph", memorial: "Saint Joseph" },
  { month: 3, day: 20, name: "Cuthbert, Bishop", memorial: "Saint Cuthbert" },
  {
    month: 3,
    day: 21,
    name: "Benedict, Abbot, and Thomas Cranmer, Martyr",
    memorial: "Saint Benedict and Thomas Cranmer",
    plural: true,
  },
  { month: 3, day: 24, name: "Gabriel the Archangel", memorial: "Saint Gabriel the Archangel" },
  { month: 3, day: 30, name: "Robert Ferrar, Bishop and Martyr", memorial: "Robert Ferrar" },

  { month: 4, day: 3, name: "Richard, Bishop", memorial: "Saint Richard" },
  { month: 4, day: 4, name: "Ambrose, Bishop", memorial: "Saint Ambrose" },
  { month: 4, day: 11, name: "Leo the Great, Bishop", memorial: "Saint Leo" },
  { month: 4, day: 19, name: "Alphege, Bishop and Martyr", memorial: "Saint Alphege" },
  { month: 4, day: 21, name: "Anselm, Archbishop", memorial: "Saint Anselm" },
  { month: 4, day: 23, name: "George, Martyr", memorial: "Saint George" },
  { month: 4, day: 30, name: "Catherine of Siena", memorial: "Saint Catherine of Siena" },

  { month: 5, day: 2, name: "Athanasius, Bishop", memorial: "Saint Athanasius" },
  { month: 5, day: 4, name: "Monnica", memorial: "Saint Monnica" },
  { month: 5, day: 6, name: "St. John before the Latin Gate", memorial: "Saint John" },
  { month: 5, day: 19, name: "Dunstan, Archbishop", memorial: "Saint Dunstan" },
  {
    month: 5,
    day: 21,
    name: "Constantine and Helen",
    memorial: "Saint Constantine and Saint Helen",
    plural: true,
  },
  { month: 5, day: 25, name: "Aldhelm, Bishop", memorial: "Saint Aldhelm" },
  { month: 5, day: 26, name: "Augustine, Archbishop of Canterbury", memorial: "Saint Augustine" },
  {
    month: 5,
    day: 27,
    name: "Bede the Venerable, and John Calvin",
    memorial: "the Venerable Bede and John Calvin",
    plural: true,
  },

  { month: 6, day: 1, name: "Nicomede, Priest and Martyr", memorial: "Saint Nicomede" },
  { month: 6, day: 5, name: "Boniface, Bishop and Martyr", memorial: "Saint Boniface" },
  { month: 6, day: 9, name: "Columba, Abbot", memorial: "Saint Columba" },
  { month: 6, day: 13, name: "Anthony of Padua", memorial: "Saint Anthony of Padua" },
  { month: 6, day: 14, name: "Basil the Great", memorial: "Saint Basil" },
  { month: 6, day: 17, name: "Alban, Martyr", memorial: "Saint Alban" },
  { month: 6, day: 20, name: "Translation of Edward, King", memorial: "Saint Edward" },
  { month: 6, day: 28, name: "Irenaeus, Bishop and Martyr", memorial: "Saint Irenaeus" },
  { month: 6, day: 30, name: "Commemoration of St. Paul", memorial: "Saint Paul" },

  { month: 7, day: 2, name: "The Visitation of the Blessed Virgin Mary", memorial: "Saint Mary the Virgin" },
  {
    month: 7,
    day: 4,
    name: "Translation of Martin, and John Frith, Martyr",
    memorial: "Saint Martin and John Frith",
    plural: true,
  },
  { month: 7, day: 15, name: "Swithun, Bishop", memorial: "Saint Swithun" },
  {
    month: 7,
    day: 20,
    name: "Margaret, Virgin and Martyr, and Elijah the Prophet",
    memorial: "Saint Margaret and Saint Elijah",
    plural: true,
  },
  { month: 7, day: 22, name: "Mary Magdalene", memorial: "Saint Mary Magdalene" },
  { month: 7, day: 26, name: "Anne, Mother of the Blessed Virgin Mary", memorial: "Saint Anne" },
  { month: 7, day: 27, name: "Pantaleon, Martyr", memorial: "Saint Pantaleon" },
  { month: 7, day: 28, name: "Uriel the Archangel", memorial: "Saint Uriel the Archangel" },
  { month: 7, day: 29, name: "Martha", memorial: "Saint Martha" },
  { month: 7, day: 31, name: "Ignatius Loyola", memorial: "Saint Ignatius Loyola" },

  { month: 8, day: 5, name: "Oswald, King and Martyr", memorial: "Saint Oswald" },
  { month: 8, day: 10, name: "Laurence, Deacon and Martyr", memorial: "Saint Laurence" },
  { month: 8, day: 12, name: "Clare of Assisi", memorial: "Saint Clare" },
  { month: 8, day: 15, name: "The Falling Asleep of the Blessed Virgin Mary", memorial: "Saint Mary the Virgin" },
  { month: 8, day: 20, name: "Bernard, Abbot", memorial: "Saint Bernard" },
  { month: 8, day: 28, name: "Augustine, Bishop of Hippo", memorial: "Saint Augustine of Hippo" },
  { month: 8, day: 29, name: "The Beheading of St. John Baptist", memorial: "Saint John Baptist" },
  { month: 8, day: 31, name: "Aidan, Bishop", memorial: "Saint Aidan" },

  { month: 9, day: 1, name: "Giles, Abbot", memorial: "Saint Giles" },
  { month: 9, day: 8, name: "The Nativity of the Blessed Virgin Mary", memorial: "Saint Mary the Virgin" },
  { month: 9, day: 16, name: "Ninian, Bishop", memorial: "Saint Ninian" },
  { month: 9, day: 17, name: "Lambert, Bishop and Martyr", memorial: "Saint Lambert" },
  { month: 9, day: 19, name: "Theodore of Tarsus, Archbishop", memorial: "Saint Theodore" },
  { month: 9, day: 26, name: "Cyprian, Bishop and Martyr", memorial: "Saint Cyprian" },
  { month: 9, day: 30, name: "Jerome, Priest", memorial: "Saint Jerome" },

  { month: 10, day: 1, name: "Remigius, Bishop", memorial: "Saint Remigius" },
  { month: 10, day: 4, name: "Francis of Assisi", memorial: "Saint Francis" },
  {
    month: 10,
    day: 6,
    name: "Faith, Virgin and Martyr, and William Tyndale, Martyr",
    memorial: "Saint Faith and William Tyndale",
    plural: true,
  },
  {
    month: 10,
    day: 9,
    name: "Denys and his Companions, Martyrs",
    memorial: "Saint Denys and his companions",
    plural: true,
  },
  { month: 10, day: 13, name: "Edward the Confessor", memorial: "Saint Edward the Confessor" },
  { month: 10, day: 15, name: "Teresa of Avila", memorial: "Saint Teresa" },
  {
    month: 10,
    day: 16,
    name: "Hugh Latimer and Nicholas Ridley, Martyrs",
    memorial: "Hugh Latimer and Nicholas Ridley",
    plural: true,
  },
  { month: 10, day: 17, name: "Etheldreda, Virgin", memorial: "Saint Etheldreda" },
  { month: 10, day: 24, name: "Raphael the Archangel", memorial: "Saint Raphael the Archangel" },
  {
    month: 10,
    day: 25,
    name: "Crispin and Crispinian, Martyrs",
    memorial: "Saint Crispin and Saint Crispinian",
    plural: true,
  },
  {
    month: 10,
    day: 26,
    name: "Alfred, King, and Demetrius, Martyr",
    memorial: "Saint Alfred and Saint Demetrius",
    plural: true,
  },

  { month: 11, day: 6, name: "Leonard, Confessor", memorial: "Saint Leonard" },
  { month: 11, day: 11, name: "Martin, Bishop", memorial: "Saint Martin" },
  { month: 11, day: 13, name: "Britius, Bishop", memorial: "Saint Britius" },
  { month: 11, day: 15, name: "Machutus, Bishop", memorial: "Saint Machutus" },
  {
    month: 11,
    day: 17,
    name: "Hugh, Bishop, and Hilda, Abbess",
    memorial: "Saint Hugh and Saint Hilda",
    plural: true,
  },
  { month: 11, day: 20, name: "Edmund, King and Martyr", memorial: "Saint Edmund" },
  { month: 11, day: 21, name: "The Entry of the Blessed Virgin Mary into the Temple", memorial: "Saint Mary the Virgin" },
  { month: 11, day: 22, name: "Cecilia, Virgin and Martyr", memorial: "Saint Cecilia" },
  { month: 11, day: 23, name: "Clement, Bishop and Martyr", memorial: "Saint Clement" },
  { month: 11, day: 25, name: "Catherine, Virgin and Martyr", memorial: "Saint Catherine" },

  { month: 12, day: 3, name: "Francis Xavier", memorial: "Saint Francis Xavier" },
  {
    month: 12,
    day: 4,
    name: "Clement of Alexandria, and Barbara, Martyr",
    memorial: "Saint Clement of Alexandria and Saint Barbara",
    plural: true,
  },
  { month: 12, day: 6, name: "Nicholas, Bishop", memorial: "Saint Nicholas" },
  { month: 12, day: 8, name: "The Conception of the Blessed Virgin Mary", memorial: "Saint Mary the Virgin" },
  { month: 12, day: 13, name: "Lucy, Virgin and Martyr", memorial: "Saint Lucy" },
  { month: 12, day: 14, name: "John of the Cross", memorial: "Saint John of the Cross" },
  { month: 12, day: 17, name: "Ignatius, Bishop and Martyr", memorial: "Saint Ignatius" },
  { month: 12, day: 29, name: "Thomas of Canterbury, Bishop and Martyr", memorial: "Saint Thomas of Canterbury" },
  { month: 12, day: 31, name: "Silvester, Bishop", memorial: "Saint Silvester" },
];

const BY_KEY = new Map<string, KalendarDay>(
  DEVOTIONAL_KALENDAR.map((d) => [`${d.month}-${d.day}`, d]),
);

export function devotionalOn(month: number, day: number): KalendarDay | null {
  return BY_KEY.get(`${month}-${day}`) ?? null;
}
