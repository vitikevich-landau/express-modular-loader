/**
 * Утилиты для работы с модулями
 */

import fs from "fs/promises";
import path from "path";
import { LOAD_ORDER_ALPHABETICAL, LOAD_ORDER_PRIORITY } from "../constants";
import { joinPosix, isDirectory } from "./file-utils";
import type { ModuleInfo, Options } from "../types";

/**
 * Проверяет, должен ли модуль быть обработан на основе фильтров include/exclude
 */
export function shouldProcessModule(moduleName: string, config: Options): boolean {
  const include = config.include ?? [];
  const exclude = config.exclude ?? [];

  if (include.length > 0 && !include.includes(moduleName)) {
    return false;
  }

  if (exclude.length > 0 && exclude.includes(moduleName)) {
    return false;
  }

  return true;
}

/**
 * Сортирует модули в соответствии с заданным порядком загрузки
 */
export function sortModules(modulesList: ModuleInfo[], config: Options): void {
  const loadOrder = config.loadOrder;

  if (typeof loadOrder === "function") {
    modulesList.sort(loadOrder);
  } else if (loadOrder === LOAD_ORDER_ALPHABETICAL) {
    modulesList.sort((a, b) => a.name.localeCompare(b.name));
  } else if (loadOrder === LOAD_ORDER_PRIORITY) {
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
 */
export async function getModulesList(
  rootPath: string,
  config: Options & { priorityModules: string[]; silent: boolean; logger: (message: string) => void }
): Promise<ModuleInfo[]> {
  const modulesList: ModuleInfo[] = [];

  async function collectModules(currentPath: string, urlPrefix = ""): Promise<void> {
    try {
      const items = await fs.readdir(currentPath);

      for (const itemName of items) {
        const itemPath = path.join(currentPath, itemName);

        if (await isDirectory(itemPath)) {
          const urlSegment = joinPosix(urlPrefix, itemName);

          if (shouldProcessModule(itemName, config)) {
            modulesList.push({
              name: itemName,
              path: itemPath,
              urlSegment,
              isPriority: config.priorityModules.includes(itemName),
            });
          }

          await collectModules(itemPath, urlSegment);
        }
      }
    } catch (error) {
      if (!config.silent) {
        config.logger(
          `Предуреждение: Не удалось прочитать директорию ${currentPath}: ${(error as Error).message}`
        );
      }
    }
  }

  await collectModules(rootPath);
  sortModules(modulesList, config);

  return modulesList;
}
