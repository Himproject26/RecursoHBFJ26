/**
 * errors.js — Manejo de errores de FE360
 * Centraliza el registro y presentación de errores.
 */

class AppError extends Error {
  constructor(message, code, isUserFacing = true) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.isUserFacing = isUserFacing;
  }
}

class ErrorHandler {
  constructor() {
    this.listeners = [];
  }

  /**
   * Registra un listener para errores
   */
  onError(callback) {
    this.listeners.push(callback);
  }

  /**
   * Maneja un error
   */
  handle(error, context = {}) {
    console.error(`[FE360 Error] ${error.message}`, { code: error.code, context });

    if (error instanceof AppError && error.isUserFacing) {
      this._notifyListeners(error, context);
      return error;
    }

    // Errores inesperados: convertir a AppError amigable
    const appError = new AppError(
      'Ocurrió un error inesperado. Intente de nuevo.',
      'UNEXPECTED_ERROR',
      true
    );
    this._notifyListeners(appError, context);
    return appError;
  }

  _notifyListeners(error, context) {
    this.listeners.forEach((cb) => {
      try {
        cb(error, context);
      } catch (e) {
        console.error('Error en listener de errores:', e);
      }
    });
  }

  /**
   * Crea un error de validación
   */
  validationError(message) {
    return new AppError(message, 'VALIDATION_ERROR', true);
  }

  /**
   * Crea un error de red
   */
  networkError(message) {
    return new AppError(message, 'NETWORK_ERROR', true);
  }

  /**
   * Crea un error de almacenamiento
   */
  storageError(message) {
    return new AppError(message, 'STORAGE_ERROR', true);
  }
}

export const errors = new ErrorHandler();
export { AppError };