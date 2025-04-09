/**
 * Утилиты для работы с модулями
 */

const path = require("path");
const fs = require("fs").promises;
const fileUtils = require("./file-utils");

/**
 * Проверяет, должен ли модуль быть обработан на основе фильтров include/exclude
 *
 * @param {string} moduleName - Имя модуля для проверки
 * @param {object} config - Конфигурация с фильтрами
 * @returns {boolean} - true если модуль нужно обрабатывать, иначе false
 */
function shouldProcessModule(moduleName, config) {
  const { include, exclude } = config;

  // Если указан список include и он не пуст, проверяем вхождение
  if (include.length > 0 && !include.includes(moduleName)) {
    return false;
  }

  // Если модуль в списке исключений, пропускаем его
  if (exclude.length > 0 && exclude.includes(moduleName)) {
    return false;
  }

  return true;
}

/**
 * Сортирует модули в соответствии с заданным порядком загрузки
 *
 * @param {Array} modulesList - Список модулей для сортировки
 * @param {object} config - Конфигурация с порядком загрузки
 */
function sortModules(modulesList, config) {
  const { loadOrder, LOAD_ORDER_ALPHABETICAL, LOAD_ORDER_PRIORITY } = config;

  if (typeof loadOrder === "function") {
    // Пользовательская функция сортировки
    modulesList.sort(loadOrder);
  } else if (loadOrder === LOAD_ORDER_ALPHABETICAL) {
    // Алфавитный порядок
    modulesList.sort((a, b) => a.name.localeCompare(b.name));
  } else if (loadOrder === LOAD_ORDER_PRIORITY) {
    // Сначала приоритетные модули, потом остальные (в алфавитном порядке)
    modulesList.sort((a, b) => {
      if (a.isPriority === b.isPriority) {
        return a.name.localeCompare(b.name);
      }
      return a.isPriority ? -1 : 1;
    });
  }
  // Для "filesystem" порядок чтения (изначальный) не меняем
}

/**
 * Получает отсортированный список всех модулей для загрузки
 *
 * @param {string} rootPath - Корневой путь к директории модулей
 * @param {object} config - Конфигурация загрузчика
 * @returns {Promise<Array>} - Список информации о модулях
 */
async function getModulesList(rootPath, config) {
  const modulesList = [];

  /**
   * Рекурсивно обходит директории и собирает модули
   *
   * @param {string} currentPath - Текущий путь для обхода
   * @param {string} urlPrefix - URL префикс для формирования маршрутов
   */
  async function collectModules(currentPath, urlPrefix = "") {
    try {
      const items = await fs.readdir(currentPath);

      for (const itemName of items) {
        const itemPath = path.join(currentPath, itemName);

        if (await fileUtils.isDirectory(itemPath)) {
          // Формируем URL сегмент (POSIX)
          const urlSegment = urlPrefix
            ? path.posix.join(urlPrefix, itemName)
            : itemName;

          // Проверяем фильтр include/exclude
          if (shouldProcessModule(itemName, config)) {
            modulesList.push({
              name: itemName,
              path: itemPath,
              urlSegment,
              isPriority: config.priorityModules.includes(itemName),
            });
          }

          // Рекурсивный спуск
          await collectModules(itemPath, urlSegment);
        }
      }
    } catch (error) {
      if (!config.silent) {
        config.logger(
          `Предупреждение: Не удалось прочитать директорию ${currentPath}: ${error.message}`
        );
      }
    }
  }

  await collectModules(rootPath);

  // Сортируем модули в соответствии с настройками
  sortModules(modulesList, {
    ...config,
    LOAD_ORDER_ALPHABETICAL: require("../constants").LOAD_ORDER_ALPHABETICAL,
    LOAD_ORDER_PRIORITY: require("../constants").LOAD_ORDER_PRIORITY,
  });

  return modulesList;
}

module.exports = {
  shouldProcessModule,
  sortModules,
  getModulesList,
};
