/**
 * Основная логика загрузки модулей для Express
 */

const path = require("path");
const {
  normalizeUrlPath,
  isPathAccessible,
  getFilesWithExtension,
  isDirectory,
} = require("./utils/file-utils");
const { getModulesList } = require("./utils/module-utils");
const { countRoutes, getRouterInfo } = require("./utils/router-utils");

/**
 * Обрабатывает папку-модуль, находя в ней папку с маршрутами и файлы по fileExtension
 *
 * @param {Express.Application} app - Экземпляр приложения Express
 * @param {string} currentPath - Путь к модулю
 * @param {string} routePrefix - Префикс URL для маршрутов
 * @param {object} options - Настройки загрузчика
 * @param {Array} registeredRoutes - Массив для сохранения информации о зарегистрированных маршрутах
 */
async function processModuleWithFilter(
  app,
  currentPath,
  routePrefix,
  options,
  registeredRoutes
) {
  const { routesDirName, fileExtension, silent, logger } = options;

  try {
    // Проверяем, есть ли директория с роутами
    const moduleRoutesPath = path.join(currentPath, routesDirName);

    if (await isDirectory(moduleRoutesPath)) {
      // Загружаем файлы маршрутов
      const routeFiles = await getFilesWithExtension(
        moduleRoutesPath,
        fileExtension
      );

      for (const file of routeFiles) {
        const routerPath = path.join(moduleRoutesPath, file);

        try {
          const beforeRouteCount = countRoutes(app);

          // Импортируем роутер
          const routerModule = require(routerPath);

          // Поддержка default-экспорта
          const router = routerModule.default || routerModule;

          // Проверяем, действительно ли это роутер Express
          if (router && typeof router === "function" && router.stack) {
            // Нормализуем URL
            const routePath = normalizeUrlPath(routePrefix);

            // Регистрируем
            app.use(routePath, router);
            const afterRouteCount = countRoutes(app);

            // Сбор информации о зарегистрированных путях
            const routerInfo = getRouterInfo(
              router,
              routePath,
              options.identifyMiddleware
            );

            // Добавляем сведения в общий список
            registeredRoutes.push({
              prefix: routePath,
              file: routerPath,
              mountedAt: new Date().toISOString(),
              routesCount: afterRouteCount - beforeRouteCount,
              routes: routerInfo,
            });

            if (!silent) {
              logger(
                `Зарегистрирован маршрут: ${routePath} -> ${routerPath} (${routerInfo.length} endpoint(s))`
              );
            }
          } else {
            if (!silent) {
              logger(
                `Предупреждение: ${routerPath} не является валидным роутером Express`
              );
            }
          }
        } catch (error) {
          const errorMessage = `Ошибка при подключении роутера по пути ${routerPath}: ${error.message}`;
          if (!silent) {
            logger(`ОШИБКА: ${errorMessage}`);
          }
        }
      }
    }
  } catch (error) {
    const errorMessage = `Ошибка при обработке модуля по пути ${currentPath}: ${error.message}`;
    if (!silent) {
      logger(`ОШИБКА: ${errorMessage}`);
    }
    throw new Error(errorMessage);
  }
}

/**
 * Загружает и регистрирует модули маршрутов из заданной директории в приложение Express
 *
 * @param {Express.Application} app - Экземпляр приложения Express
 * @param {string} modulesPath - Путь к директории модулей (файловая система)
 * @param {object} [options] - Опциональные настройки
 * @returns {Promise<object>} - Объект с информацией о новодобавленных маршрутах
 */
async function loadModules(app, modulesPath, options = {}) {
  const constants = require("./constants");

  const config = {
    routesDirName: constants.DEFAULT_ROUTES_DIRNAME,
    fileExtension: constants.DEFAULT_FILE_EXTENSION,
    silent: constants.DEFAULT_SILENT,
    logger: constants.DEFAULT_LOGGER,
    include: constants.DEFAULT_INCLUDE,
    exclude: constants.DEFAULT_EXCLUDE,
    loadOrder: constants.LOAD_ORDER_FILESYSTEM,
    priorityModules: constants.DEFAULT_PRIORITY_MODULES,
    identifyMiddleware: constants.DEFAULT_IDENTIFY_MIDDLEWARE,
    ...options,
  };

  // Сохраняем начальное количество маршрутов
  const initialRouteCount = countRoutes(app);

  // Массив для хранения сведений о загруженных (новых) маршрутах
  const registeredRoutes = [];

  try {
    // Проверяем, существует ли modulesPath и доступен ли
    if (!(await isPathAccessible(modulesPath))) {
      throw new Error(`Директория ${modulesPath} не существует или недоступна`);
    }

    // Собираем и сортируем список модулей
    const modulesList = await getModulesList(modulesPath, config);

    // Обрабатываем каждый модуль в порядке, заданном config.loadOrder
    for (const moduleInfo of modulesList) {
      await processModuleWithFilter(
        app,
        moduleInfo.path,
        moduleInfo.urlSegment,
        config,
        registeredRoutes
      );
    }

    // Подсчитываем финальное количество маршрутов
    const finalRouteCount = countRoutes(app);

    // Формируем итоговый результат
    const result = {
      summary: {
        initialRouteCount,
        finalRouteCount,
        addedRoutes: finalRouteCount - initialRouteCount,
        modulesProcessed: registeredRoutes.length,
      },
      // В этом поле указываем только то, что было подключено
      registeredRoutes,
    };

    if (!config.silent) {
      config.logger(
        `Успешно зарегистрировано ${result.summary.addedRoutes} маршрутов из ${result.summary.modulesProcessed} модулей`
      );
    }

    return result;
  } catch (error) {
    const errorMessage = `Нет доступа к директории модулей по пути ${modulesPath}: ${error.message}`;
    if (!config.silent) {
      config.logger(`ОШИБКА: ${errorMessage}`);
    }
    throw new Error(errorMessage);
  }
}

module.exports = loadModules;
