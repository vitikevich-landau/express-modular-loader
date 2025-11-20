/**
 * Express Modular Loader
 * Загрузчик модульной структуры для приложений Express
 */

import loadModules from "./core";
import * as constants from "./constants";

export type {
  Options,
  LoadModulesResult,
  LoadedRoute,
  RouteInfo,
  LoadOrderHook,
  LoadOrderType,
  LoggerHook,
  ModuleInfo,
  MiddlewareName,
} from "./types";

export { constants, loadModules, loadModules as loadRoutes };

export default loadModules;
