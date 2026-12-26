/**
 * The pages behind the lesson texts. Every one was opened and read; what each page says, and where pages disagree,
 * is written down in docs/sources.md.
 */
import type { Source } from './types';

export const SOURCES: readonly Source[] = [
  {
    id: 'aristotle-heavens',
    label: { en: 'Aristotle, On the Heavens, book I, part 6', vi: 'Aristotle, Bàn về bầu trời, quyển I, phần 6 (tiếng Anh)' },
    url: 'https://classics.mit.edu/Aristotle/heavens.1.i.html',
  },
  {
    id: 'aristotle-physics',
    label: { en: 'Aristotle, Physics, book IV, part 8', vi: 'Aristotle, Vật lý học, quyển IV, phần 8 (tiếng Anh)' },
    url: 'https://classics.mit.edu/Aristotle/physics.4.iv.html',
  },
  {
    id: 'aristotle-life',
    label: { en: 'Stanford Encyclopedia of Philosophy: Aristotle', vi: 'Bách khoa Triết học Stanford: Aristotle (tiếng Anh)' },
    url: 'https://plato.stanford.edu/entries/aristotle/',
  },
  {
    id: 'philoponus-text',
    label: { en: 'Philoponus, commentary on Aristotle’s Physics', vi: 'Philoponus, bình chú sách Vật lý học của Aristotle (tiếng Anh)' },
    url: 'https://erenow.org/common/history-philosophy-science-reader/22.php',
  },
  {
    id: 'philoponus-life',
    label: { en: 'Stanford Encyclopedia of Philosophy: John Philoponus', vi: 'Bách khoa Triết học Stanford: John Philoponus (tiếng Anh)' },
    url: 'https://plato.stanford.edu/entries/philoponus/',
  },
  {
    id: 'stevin-works',
    label: { en: 'The Principal Works of Simon Stevin, volume I (PDF, 16 MB)', vi: 'Tuyển tập chính của Simon Stevin, tập I (PDF, 16 MB, tiếng Hà Lan và tiếng Anh)' },
    url: 'https://dwc.knaw.nl/pub/bronnen/Simon_Stevin-%5bI%5d_The_Principal_Works_of_Simon_Stevin,_Mechanics.pdf',
  },
  {
    id: 'stevin-life',
    label: { en: 'MacTutor, University of St Andrews: Simon Stevin', vi: 'MacTutor, Đại học St Andrews: Simon Stevin (tiếng Anh)' },
    url: 'https://mathshistory.st-andrews.ac.uk/Biographies/Stevin/',
  },
  {
    id: 'viviani-text',
    label: { en: 'Viviani, account of the life of Galileo (in Italian)', vi: 'Viviani, chuyện kể về cuộc đời Galileo (tiếng Ý)' },
    url: 'https://liberliber.it/autori/autori-v/vincenzo-viviani/racconto-istorico-della-vita-di-galileo/',
  },
  {
    id: 'viviani-life',
    label: { en: 'Museo Galileo, Florence: Vincenzo Viviani', vi: 'Bảo tàng Galileo, Florence: Vincenzo Viviani (tiếng Anh)' },
    url: 'https://catalogue.museogalileo.it/biography/VincenzoViviani.html',
  },
  {
    id: 'pisa-doubt',
    label: { en: 'Nature news, 2005: did Galileo drop balls at Pisa?', vi: 'Tin của tạp chí Nature, 2005: Galileo có thả vật ở Pisa không? (tiếng Anh)' },
    url: 'https://www.nature.com/news/2005/050613/full/news050613-10.html',
  },
  {
    id: 'pisa-overview',
    label: { en: 'Wikipedia: Galileo’s Leaning Tower of Pisa experiment', vi: 'Wikipedia: thí nghiệm của Galileo ở tháp nghiêng Pisa (tiếng Anh)' },
    url: 'https://en.wikipedia.org/wiki/Galileo%27s_Leaning_Tower_of_Pisa_experiment',
  },
  {
    id: 'two-new-sciences',
    label: { en: 'Galileo, Two New Sciences, First Day', vi: 'Galileo, Hai khoa học mới, Ngày thứ nhất (tiếng Anh)' },
    url: 'https://galileoandeinstein.phys.virginia.edu/tns_draft/tns_061to108.html',
  },
  {
    id: 'apollo-drop',
    label: { en: 'NASA: the Apollo 15 hammer and feather drop', vi: 'NASA: màn thả búa và lông vũ của Apollo 15 (tiếng Anh)' },
    url: 'https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo_15_feather_drop.html',
  },
  {
    id: 'apollo-15',
    label: { en: 'NASA: Apollo 15', vi: 'NASA: chuyến bay Apollo 15 (tiếng Anh)' },
    url: 'https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo15info.html',
  },
  {
    id: 'apollo-15-history',
    label: { en: 'NASA History: 50 Years Ago: Apollo 15 at Hadley-Apennine', vi: 'Lịch sử NASA: Apollo 15 tại Hadley-Apennine (tiếng Anh)' },
    url: 'https://www.nasa.gov/history/50-years-ago-apollo-15-on-the-moon-at-hadley-apennine/',
  },
  {
    id: 'einstein-relativity',
    label: { en: 'Einstein, Relativity: The Special and General Theory', vi: 'Einstein, Thuyết tương đối hẹp và rộng (tiếng Anh)' },
    url: 'https://www.gutenberg.org/ebooks/30155',
  },
  {
    id: 'einstein-thought',
    label: { en: 'Berkeley Laboratory: the happiest thought of Einstein’s life', vi: 'Phòng thí nghiệm Berkeley: ý nghĩ hạnh phúc nhất đời Einstein (tiếng Anh)' },
    url: 'https://aether.lbl.gov/www/classes/p10/gr/Thehappiestthoughtofmylife.html',
  },
];
