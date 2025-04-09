/**
 * Утилиты для работы с роутерами Express
 */

const { EXPRESS_ROUTER_NAME, ANONYMOUS_MIDDLEWARE } = require("../constants");

/**
 * Подсчитывает общее количество маршрутов в приложении Express
 *
 * @param {Express.Application} app - Экземпляр приложения Express
 * @returns {number} - Количество маршрутов
 */
function countRoutes(app) {
  let count = 0;

  /**
   * Обрабатывает слой маршрутизации Express
   * @param {object} layer - Слой маршрутизации
   */
  function processLayer(layer) {
    // layer.route существует, если это конкретный конечный маршрут (например, GET /some)
    if (layer.route) {
      count++;
    }
    // Если это "router" (подроутер), рекурсивно обходим его stack
    else if (layer.name === EXPRESS_ROUTER_NAME && layer.handle.stack) {
      layer.handle.stack.forEach(processLayer);
    }
    // Бывает, что по названию "router" не бьется, но всё же у него есть stack
    else if (layer.name !== EXPRESS_ROUTER_NAME && layer.handle.stack) {
      layer.handle.stack.forEach(processLayer);
    }
  }

  if (app._router && app._router.stack) {
    app._router.stack.forEach(processLayer);
  }

  return count;
}

/**
 * Возвращает имя middleware-обработчика (без "улучшенной" идентификации)
 *
 * @param {object} handler - Обработчик middleware
 * @returns {string} - Имя обработчика
 */
function getHandlerName(handler) {
  return handler.name || ANONYMOUS_MIDDLEWARE;
}

/**
 * "Улучшенная" функция идентификации middleware.
 * Пытается угадать название, анализируя исходный код функции.
 *
 * @param {object} handler - Обработчик middleware
 * @returns {string} - Предполагаемое имя middleware
 */
function identifyMiddlewareName(handler) {
  // Если у обработчика есть имя, используем его
  if (handler.name && handler.name !== ANONYMOUS_MIDDLEWARE) {
    return handler.name;
  }

  // Пытаемся извлечь имя из функции
  const fnStr = handler.handle ? handler.handle.toString() : handler.toString();

  // Проверка наличия имени function myMiddleware(...)
  const fnNameMatch = fnStr.match(/function\s+([^\s(]+)/);
  if (fnNameMatch && fnNameMatch[1]) {
    return fnNameMatch[1];
  }

  // Некоторые стандартные проверки
  if (fnStr.includes("req.body") && fnStr.includes("urlencoded")) {
    return "express.urlencoded";
  }
  if (fnStr.includes("req.body") && fnStr.includes("json")) {
    return "express.json";
  }
  if (fnStr.includes("req.cookies")) {
    return "cookieParser";
  }
  if (fnStr.includes("req.session")) {
    return "session";
  }
  if (fnStr.includes("req.flash")) {
    return "flash";
  }
  if (fnStr.includes("req.user") && fnStr.includes("passport")) {
    return "passport.authenticate";
  }

  // Если ничего не нашли
  return ANONYMOUS_MIDDLEWARE;
}

/**
 * Получает детальную информацию о маршрутах, определённых в переданном роутере
 *
 * @param {Express.Router} router - Экземпляр роутера Express
 * @param {string} basePath - Базовый путь, на котором монтирован роутер
 * @param {boolean} identifyMiddleware - Стараться "угадывать" названия middleware
 * @returns {Array} - Массив с информацией о маршрутах
 */
function getRouterInfo(router, basePath, identifyMiddleware = false) {
  const routes = [];

  /**
   * Обрабатывает слой маршрутизации
   * @param {object} layer - Слой маршрутизации
   * @param {string} path - Текущий базовый путь
   */
  function processLayer(layer, path) {
    if (layer.route) {
      const route = layer.route;
      const methods = Object.keys(route.methods)
        .filter((method) => route.methods[method])
        .map((method) => method.toUpperCase());

      // Список middleware в рамках конкретного route
      const middlewareNames = route.stack.map((handler) =>
        identifyMiddleware
          ? identifyMiddlewareName(handler)
          : getHandlerName(handler)
      );

      routes.push({
        path: path + (route.path === "/" ? "" : route.path),
        methods,
        middleware: middlewareNames,
      });
    }
  }

  if (router.stack) {
    router.stack.forEach((layer) => processLayer(layer, basePath));
  }

  return routes;
}

module.exports = {
  countRoutes,
  getHandlerName,
  identifyMiddlewareName,
  getRouterInfo,
};
