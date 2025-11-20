/**
 * Утилиты для работы с роутерами Express
 */

import { ANONYMOUS_MIDDLEWARE, EXPRESS_ROUTER_NAME } from "../constants";
import type { MiddlewareName, RouteInfo } from "../types";
import type { Router } from "express";

/**
 * Подсчитывает общее количество маршрутов в приложении Express
 */
export function countRoutes(app: { _router?: { stack?: Array<{ route?: unknown; name?: string; handle?: { stack?: unknown[] } }> } }): number {
  let count = 0;

  function processLayer(layer: any): void {
    if (layer.route) {
      count++;
    } else if (layer.name === EXPRESS_ROUTER_NAME && layer.handle?.stack) {
      layer.handle.stack.forEach(processLayer);
    } else if (layer.name !== EXPRESS_ROUTER_NAME && layer.handle?.stack) {
      layer.handle.stack.forEach(processLayer);
    }
  }

  if (app._router?.stack) {
    app._router.stack.forEach(processLayer);
  }

  return count;
}

/**
 * Возвращает имя middleware-обработчика (без "улучшенной" идентификации)
 */
export function getHandlerName(handler: { name?: string }): MiddlewareName {
  return handler.name || ANONYMOUS_MIDDLEWARE;
}

/**
 * "Улучшенная" функция идентификации middleware.
 * Пытается угадать название, анализируя исходный код функции.
 */
export function identifyMiddlewareName(handler: any): MiddlewareName {
  if (handler.name && handler.name !== ANONYMOUS_MIDDLEWARE) {
    return handler.name;
  }

  const fnStr = handler.handle ? handler.handle.toString() : handler.toString();

  const fnNameMatch = fnStr.match(/function\s+([^\s(]+)/);
  if (fnNameMatch?.[1]) {
    return fnNameMatch[1];
  }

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

  return ANONYMOUS_MIDDLEWARE;
}

/**
 * Получает детальную информацию о маршрутах, определённых в переданном роутере
 */
export function getRouterInfo(
  router: Router,
  basePath: string,
  identifyMiddleware = false
): RouteInfo[] {
  const routes: RouteInfo[] = [];

  function processLayer(layer: any, path: string): void {
    if (layer.route) {
      const route = layer.route;
      const methods = Object.keys(route.methods)
        .filter((method) => route.methods[method])
        .map((method) => method.toUpperCase());

      const middlewareNames = route.stack.map((handler: any) =>
        identifyMiddleware ? identifyMiddlewareName(handler) : getHandlerName(handler)
      );

      routes.push({
        path: path + (route.path === "/" ? "" : route.path),
        methods,
        middleware: middlewareNames,
      });
    }
  }

  if ((router as any).stack) {
    (router as any).stack.forEach((layer: any) => processLayer(layer, basePath));
  }

  return routes;
}
