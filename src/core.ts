/**
 * Основная логика загрузки модулей для Express
 */

import path from "path";
import { createRequire } from "module";
import * as constants from "./constants";
import { normalizeUrlPath, isPathAccessible, getFilesWithExtension, isDirectory } from "./utils/file-utils";
import { getModulesList } from "./utils/module-utils";
import { countRoutes, getRouterInfo } from "./utils/router-utils";
import type { LoadModulesResult, LoadedRoute, Options, RouteMeta } from "./types";

const requireModule = createRequire(import.meta.url);

async function processModuleWithFilter(
  app: any,
  currentPath: string,
  routePrefix: string,
  options: Required<Options>,
  registeredRoutes: LoadedRoute[]
): Promise<void> {
  const { routesDirName, fileExtension, silent, logger, beforeMount, afterMount, onError } = options;

  try {
    const moduleRoutesPath = path.join(currentPath, routesDirName);

    if (await isDirectory(moduleRoutesPath)) {
      const routeFiles = await getFilesWithExtension(moduleRoutesPath, fileExtension);

      for (const file of routeFiles) {
        const routerPath = path.join(moduleRoutesPath, file);
        const routeMeta: RouteMeta = {
          modulePath: currentPath,
          routerPath,
          routePrefix,
        };

        let router: unknown;

        try {
          await Promise.resolve(beforeMount(routeMeta));

          const beforeRouteCount = countRoutes(app);

          const routerModule = requireModule(routerPath);
          router = routerModule.default || routerModule;

          if (router && typeof router === "function" && (router as any).stack) {
            const routePath = normalizeUrlPath(routePrefix);

            app.use(routePath, router);
            const afterRouteCount = countRoutes(app);

            const routerInfo = getRouterInfo(router, routePath, options.identifyMiddleware);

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
              logger(`Предупреждение: ${routerPath} не является валидным роутером Express`);
            }
          }
        } catch (error) {
          const errorMessage = `Ошибка при подключении роутера по пути ${routerPath}: ${(error as Error).message}`;
          if (!silent) {
            logger(`ОШИБКА: ${errorMessage}`);
          }
          await Promise.resolve(onError(error as Error, routeMeta));
        } finally {
          try {
            await Promise.resolve(afterMount(routeMeta, router));
          } catch (hookError) {
            if (!silent) {
              logger(
                `ОШИБКА: Ошибка в afterMount для роутера по пути ${routerPath}: ${(hookError as Error).message}`
              );
            }
            await Promise.resolve(onError(hookError as Error, routeMeta));
          }
        }
      }
    }
  } catch (error) {
    const errorMessage = `Ошибка при обработке модуля по пути ${currentPath}: ${(error as Error).message}`;
    if (!silent) {
      logger(`ОШИБКА: ${errorMessage}`);
    }
    throw new Error(errorMessage);
  }
}

/**
 * Загружает и регистрирует модули маршрутов из заданной директории в приложение Express
 */
export default async function loadModules(app: any, modulesPath: string, options: Options = {}): Promise<LoadModulesResult> {
  const config: Required<Options> = {
    routesDirName: options.routesDirName ?? constants.DEFAULT_ROUTES_DIRNAME,
    fileExtension: options.fileExtension ?? constants.DEFAULT_FILE_EXTENSION,
    silent: options.silent ?? constants.DEFAULT_SILENT,
    logger: options.logger ?? constants.DEFAULT_LOGGER,
    include: options.include ?? constants.DEFAULT_INCLUDE,
    exclude: options.exclude ?? constants.DEFAULT_EXCLUDE,
    loadOrder: options.loadOrder ?? constants.LOAD_ORDER_FILESYSTEM,
    priorityModules: options.priorityModules ?? constants.DEFAULT_PRIORITY_MODULES,
    identifyMiddleware: options.identifyMiddleware ?? constants.DEFAULT_IDENTIFY_MIDDLEWARE,
    beforeMount: options.beforeMount ?? constants.DEFAULT_BEFORE_MOUNT,
    afterMount: options.afterMount ?? constants.DEFAULT_AFTER_MOUNT,
    onError: options.onError ?? constants.DEFAULT_ON_ERROR,
  };

  const initialRouteCount = countRoutes(app);
  const registeredRoutes: LoadedRoute[] = [];

  try {
    if (!(await isPathAccessible(modulesPath))) {
      throw new Error(`Директория ${modulesPath} не существует или недоступна`);
    }

    const modulesList = await getModulesList(modulesPath, {
      ...config,
      priorityModules: config.priorityModules,
      silent: config.silent,
      logger: config.logger,
    });

    for (const moduleInfo of modulesList) {
      await processModuleWithFilter(app, moduleInfo.path, moduleInfo.urlSegment, config, registeredRoutes);
    }

    const finalRouteCount = countRoutes(app);

    const result: LoadModulesResult = {
      summary: {
        initialRouteCount,
        finalRouteCount,
        addedRoutes: finalRouteCount - initialRouteCount,
        modulesProcessed: registeredRoutes.length,
      },
      registeredRoutes,
    };

    if (!config.silent) {
      config.logger(
        `Успешно зарегистрировано ${result.summary.addedRoutes} маршрутов из ${result.summary.modulesProcessed} модулей`
      );
    }

    return result;
  } catch (error) {
    const errorMessage = `Нет доступа к директории модулей по пути ${modulesPath}: ${(error as Error).message}`;
    if (!config.silent) {
      config.logger(`ОШИБКА: ${errorMessage}`);
    }
    throw new Error(errorMessage);
  }
}
