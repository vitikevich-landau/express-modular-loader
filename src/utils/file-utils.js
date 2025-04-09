/**
 * Утилиты для работы с файловой системой
 */

const path = require("path");
const fs = require("fs").promises;

/**
 * Проверяет доступность указанного пути
 *
 * @param {string} dirPath - Путь для проверки
 * @returns {Promise<boolean>} - true если путь доступен, иначе - false
 */
async function isPathAccessible(dirPath) {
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
 * @param {string} dirPath - Путь к директории
 * @param {string} extension - Расширение файлов для фильтрации
 * @returns {Promise<string[]>} - Список имен файлов
 */
async function getFilesWithExtension(dirPath, extension) {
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
 * @param {string} itemPath - Проверяемый путь
 * @returns {Promise<boolean>} - true если директория, иначе false
 */
async function isDirectory(itemPath) {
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
 * @param {string} urlPath - Исходный URL путь
 * @returns {string} - Нормализованный URL путь
 */
function normalizeUrlPath(urlPath) {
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

module.exports = {
  isPathAccessible,
  getFilesWithExtension,
  isDirectory,
  normalizeUrlPath,
};
