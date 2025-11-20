/**
 * Express Modular Loader
 * Загрузчик модульной структуры для приложений Express
 *
 * @module express-modular-loader
 */

const loadModules = require("./core");
const constants = require("./constants");

// Экспортируем основную функцию
module.exports = loadModules;

// Экспортируем константы для использования в пользовательском коде
module.exports.constants = constants;
module.exports.loadRoutes = loadModules;
module.exports.loadModules = loadModules;
