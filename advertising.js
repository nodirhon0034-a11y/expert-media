/* EXPERT MEDIA — контакты владельца и прямые размещения.
   Пустые значения ничего не показывают на сайте. */
const EXPERT_ADVERTISING = {
  contacts: {
    telegram: '', // Публичное имя пользователя, например в формате @username.
    email: '',    // Публичный email для деловых предложений.
  },
  placements: {
    // Допустимые позиции: 'latest-footer' и 'popular-footer'.
    // Запись: { title, titleUz, image: 'assets/ads/имя-файла.webp', url: 'https://…' }
    // titleUz необязателен. Для реальных файлов используйте латиницу в имени.
  },
};
