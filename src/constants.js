/**
 * Константы, используемые в загрузчике модулей
 */

// Файловая система
const DEFAULT_ROUTES_DIRNAME = "routes"; // Имя папки с роутами
const DEFAULT_FILE_EXTENSION = ".js"; // Расширение файлов роутов

// Логирование
const DEFAULT_SILENT = false; // Глобально подавлять логирование?
const DEFAULT_LOGGER = console.log; // Логгер по умолчанию

// Порядок загрузки
const LOAD_ORDER_FILESYSTEM = "filesystem"; // 1) В порядке чтения из файловой системы
const LOAD_ORDER_ALPHABETICAL = "alphabetical"; // 2) В алфавитном порядке
const LOAD_ORDER_PRIORITY = "priority"; // 3) Приоритетный порядок
// 4) или пользовательская функция-сортировка

// Фильтрация модулей
const DEFAULT_PRIORITY_MODULES = []; // Приоритетные модули по умолчанию
const DEFAULT_INCLUDE = []; // Какие модули включать (если пусто — все)
const DEFAULT_EXCLUDE = []; // Какие модули исключать

// Идентификация middleware
const DEFAULT_IDENTIFY_MIDDLEWARE = false; // Пытаться «угадывать» названия middleware?
const ANONYMOUS_MIDDLEWARE = "<anonymous>"; // Название для анонимного middleware

// Express
const EXPRESS_ROUTER_NAME = "router"; // Имя слоя "router" в Express (используется при обходе стека)

module.exports = {
  DEFAULT_ROUTES_DIRNAME,
  DEFAULT_FILE_EXTENSION,
  DEFAULT_SILENT,
  DEFAULT_LOGGER,
  LOAD_ORDER_FILESYSTEM,
  LOAD_ORDER_ALPHABETICAL,
  LOAD_ORDER_PRIORITY,
  DEFAULT_PRIORITY_MODULES,
  DEFAULT_INCLUDE,
  DEFAULT_EXCLUDE,
  DEFAULT_IDENTIFY_MIDDLEWARE,
  ANONYMOUS_MIDDLEWARE,
  EXPRESS_ROUTER_NAME,
};
