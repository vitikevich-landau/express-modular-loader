import type { ANONYMOUS_MIDDLEWARE, LOAD_ORDER_ALPHABETICAL, LOAD_ORDER_FILESYSTEM, LOAD_ORDER_PRIORITY } from "./constants";

export type LoggerHook = (message: string) => void;

export type LoadOrderType =
  | typeof LOAD_ORDER_FILESYSTEM
  | typeof LOAD_ORDER_ALPHABETICAL
  | typeof LOAD_ORDER_PRIORITY;

export type LoadOrderHook = (a: ModuleInfo, b: ModuleInfo) => number;

export interface RouteMeta {
  modulePath: string;
  routerPath: string;
  routePrefix: string;
}

export interface Options {
  routesDirName?: string;
  fileExtension?: string;
  silent?: boolean;
  logger?: LoggerHook;
  include?: string[];
  exclude?: string[];
  loadOrder?: LoadOrderType | LoadOrderHook;
  priorityModules?: string[];
  identifyMiddleware?: boolean;
  beforeMount?: (routeMeta: RouteMeta) => void | Promise<void>;
  afterMount?: (routeMeta: RouteMeta, router?: unknown) => void | Promise<void>;
  onError?: (error: Error, routeMeta: RouteMeta) => void | Promise<void>;
}

export interface ModuleInfo {
  name: string;
  path: string;
  urlSegment: string;
  isPriority: boolean;
}

export interface RouteInfo {
  path: string;
  methods: string[];
  middleware: string[];
}

export interface LoadedRoute {
  prefix: string;
  file: string;
  mountedAt: string;
  routesCount: number;
  routes: RouteInfo[];
}

export interface LoadModulesResult {
  summary: {
    initialRouteCount: number;
    finalRouteCount: number;
    addedRoutes: number;
    modulesProcessed: number;
  };
  registeredRoutes: LoadedRoute[];
}

export type MiddlewareName = typeof ANONYMOUS_MIDDLEWARE | string;
