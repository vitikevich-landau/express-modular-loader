/**
 * Константы, используемые в загрузчике модулей
 */

// Файловая система
export const DEFAULT_ROUTES_DIRNAME = "routes"; // Имя папки с роутами
export const DEFAULT_FILE_EXTENSION = ".js"; // Расширение файлов роутов

// Логирование
export const DEFAULT_SILENT = false; // Глобально подавлять логирование?
export const DEFAULT_LOGGER = console.log; // Логгер по умолчанию

// Порядок загрузки
export const LOAD_ORDER_FILESYSTEM = "filesystem" as const; // 1) В порядке чтения из файловой системы
export const LOAD_ORDER_ALPHABETICAL = "alphabetical" as const; // 2) В алфавитном порядке
export const LOAD_ORDER_PRIORITY = "priority" as const; // 3) Приоритетный порядок
// 4) или пользовательская функция-сортировка

// Фильтрация модулей
export const DEFAULT_PRIORITY_MODULES: string[] = []; // Приоритетные модули по умолчанию
export const DEFAULT_INCLUDE: string[] = []; // Какие модули включать (если пусто — все)
export const DEFAULT_EXCLUDE: string[] = []; // Какие модули исключать

// Идентификация middleware
export const DEFAULT_IDENTIFY_MIDDLEWARE = false; // Пытаться «угадывать» названия middleware?
export const ANONYMOUS_MIDDLEWARE = "<anonymous>"; // Название для анонимного middleware

// Express
export const EXPRESS_ROUTER_NAME = "router"; // Имя слоя "router" в Express (используется при обходе стека)

// Хуки жизненного цикла
export const DEFAULT_BEFORE_MOUNT = (): void => {};
export const DEFAULT_AFTER_MOUNT = (): void => {};
export const DEFAULT_ON_ERROR = (): void => {};
