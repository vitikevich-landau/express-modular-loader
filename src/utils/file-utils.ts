/**
 * Утилиты для работы с файловой системой
 */

import fs from "fs/promises";
import path from "path";

/**
 * Проверяет доступность указанного пути
 *
 * @param dirPath - Путь для проверки
 * @returns true если путь доступен, иначе - false
 */
export async function isPathAccessible(dirPath: string): Promise<boolean> {
  try {
    await fs.access(dirPath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Получает список файлов в директории с указанным расширением
 *
 * @param dirPath - Путь к директории
 * @param extension - Расширение файлов для фильтрации
 * @returns Список имен файлов
 */
export async function getFilesWithExtension(
  dirPath: string,
  extension: string
): Promise<string[]> {
  try {
    const files = await fs.readdir(dirPath);
    return files.filter((file) => file.endsWith(extension));
  } catch (error) {
    return [];
  }
}

/**
 * Проверяет, является ли путь директорией
 *
 * @param itemPath - Проверяемый путь
 * @returns true если директория, иначе false
 */
export async function isDirectory(itemPath: string): Promise<boolean> {
  try {
    const stats = await fs.stat(itemPath);
    return stats.isDirectory();
  } catch {
    return false;
  }
}

/**
 * Нормализует URL путь
 *
 * @param urlPath - Исходный URL путь
 * @returns Нормализованный URL путь
 */
export function normalizeUrlPath(urlPath: string): string {
  // Добавляем ведущий слеш
  let normalized = "/" + (urlPath || "");
  // Заменяем множественные слеши на один
  normalized = normalized.replace(/\/+/g, "/");
  // Убираем завершающий слеш, если путь не просто "/"
  if (normalized !== "/" && normalized.endsWith("/")) {
    normalized = normalized.slice(0, -1);
  }
  return normalized;
}

/**
 * Формирует путь с POSIX-разделителями для URL.
 *
 * @param segments - Сегменты пути
 */
export function joinPosix(...segments: string[]): string {
  return segments.reduce(
    (acc, segment) => (acc === "" ? segment : path.posix.join(acc, segment)),
    ""
  );
}
